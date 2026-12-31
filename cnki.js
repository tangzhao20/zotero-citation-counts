// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0.
// CNKI returns an HTML search table. Use the same Zotero session for the
// whole selection, including any interactive verification.
ZoteroCitationCounts.updateCNKI = async function (items) {
  if (this._cnkiTask) return;
  const origin = "https://kns.cnki.net";
  const search = origin + "/kns8s/defaultresult/index";
  const databases = "YSTT4HG0,LSTPFY1C,JUP3MUPD,MPMFIG1A,WQ0UVIAA,BLZOG7CK,PWFIRAGL,EMRPGLPA,NLBO1Z6R,NN3FJMUV";
  const normalize = s => (s || "").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const literal = s => s.replace(/['\\\s]+/g, " ").trim();
  const describe = item => {
    const { lastName = "", firstName = "" } = item.getCreators()[0] || {};
    return {
      item, title: item.getField("title"), journal: item.getField("publicationTitle"),
      year: Number(item.getField("year")),
      author: lastName + (/\p{Script=Han}/u.test(firstName) ? firstName : ""),
    };
  };

  // Resume by library and item key, independent of the current selection.
  if (!items) {
    const pending = JSON.parse(this.getPref("cnkiPending") || "[]");
    items = await Promise.all(pending.filter(([id]) => Zotero.Libraries.exists(id))
      .map(([id, key]) => Zotero.Items.getByLibraryAndKeyAsync(id, key)));
    if (this._cnkiTask) return;
  }
  const queue = items.filter(item => item && item.itemType === "journalArticle" &&
    !item.deleted && !item.isFeedItem && item.isEditable()).map(describe)
    .filter(w => normalize(w.title) && normalize(w.author) && (w.year || w.journal));
  const total = queue.length;
  const progress = new Zotero.ProgressWindow();
  const task = this._cnkiTask = { cancelled: false };
  const label = (key, args) => this.l10n.formatValue("citationcounts-cnki-" + key, args);
  let updated = 0, prompted = false, next = 0;
  const retry = [];
  const checkpoint = () => {
    const keys = retry.concat(queue).map(({ item }) => [item.libraryID, item.key]);
    this.setPref("cnkiPending", keys.length ? JSON.stringify(keys) : "");
  };

  async function verify(title) {
    if (prompted) return false;
    prompted = true;
    const url = search + "?crossids=" + databases + "&korder=TI&kw=" + encodeURIComponent(title);
    const viewer = Zotero.openInViewer(url);
    progress.changeHeadline(await label("verify"));
    for (let i = 0; i < 120 && !task.cancelled; i++) {
      await Zotero.Promise.delay(1000);
      if (viewer.closed) return true;
      try {
        const browser = viewer.document.querySelector("browser");
        if (!browser.currentURI.spec.startsWith(origin + "/kns8s/")) continue;
        const actor = browser.browsingContext.currentWindowGlobal.getActor("PageData");
        const ready = actor.sendQuery("querySelectorMatches", {
          selector: "table.result-table-list tbody td.name, .no-result, .no-data, .no-result-box"
        });
        if (await Promise.race([ready, Zotero.Promise.delay(1000).then(() => false)])) return true;
      } catch (_) {
        // Navigation replaces the content actor.
      }
    }
    return false;
  }

  async function lookup(works) {
    const expression = works.map(w =>
      `(TI %= '${literal(w.title)}' AND AU='${literal(w.author)}')`
    ).join(" OR ");
    const group = (Key, Items) => ({ Key, Logic: 0, Title: "", Items, ChildItems: [] });
    const term = { Key: "Expert", Title: "", Field: "EXPERT", Value: expression,
      Value2: "", Logic: 0, Operator: 0 };
    const query = {
      Resource: "CROSSDB", Classid: "WD0FTY92", Products: "", Platform: "",
      SearchType: 4, SearchFrom: 1, ExScope: "1", Rlang: "CHINESE", KuaKuCode: databases,
      QNode: { QGroup: [group("Subject", [term]), group("ControlGroup", [])] },
    };
    const body = new URLSearchParams({
      QueryJson: JSON.stringify(query), boolSearch: "true", pageNum: "1", pageSize: "20",
      dstyle: "listmode", CurPage: "1", sortField: "", sortType: "", productStr: databases + ",",
      aside: "(" + expression.replaceAll("'", "&#39;") + ")",
    }).toString();

    let retried = false;
    while (!task.cancelled) {
      while (next > Date.now() && !task.cancelled) {
        await Zotero.Promise.delay(Math.min(500, next - Date.now()));
      }
      if (task.cancelled) return;
      progress.changeHeadline(await label("progress", { done: total - queue.length, total, updated }));
      next = Date.now() + 2500;
      let response;
      try {
        response = await Zotero.HTTP.request("POST", origin + "/kns8s/brief/grid", {
          body, timeout: 16000, successCodes: false, noRetryOnThrottle: true, errorDelayMax: 0,
          headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
            "X-Requested-With": "XMLHttpRequest", Origin: origin, Referer: search },
        });
      } catch (_) {
        if (retried) return null;
        retried = true;
        next = Date.now() + 5000;
        continue;
      }
      if (task.cancelled) return;
      const { status, responseText, responseURL } = response;
      if (status === 429) {
        const header = response.getResponseHeader("Retry-After") || "30";
        const ms = /^\d+$/.test(header) ? Number(header) * 1000 : Date.parse(header) - Date.now();
        if (retried || !Number.isFinite(ms) || ms > 90000) return;
        next = Date.now() + Math.max(ms, 15000);
        retried = true;
        continue;
      }
      if (status >= 500 || !status) return null;
      const doc = new DOMParser().parseFromString(responseText, "text/html");
      if (status === 200 && doc.querySelector("td.name, td.title")) {
        return Array.from(doc.querySelectorAll("table tbody tr"));
      }
      if ([401, 403].includes(status) || /\/verify\/|\/login\//.test(responseURL) ||
          /安全验证|登录|验证码|访问异常/.test(doc.title) ||
          (/^\s*\{/.test(responseText) && /verify|安全验证|请登录/.test(responseText))) {
        if (await verify(works[0].title)) continue;
        return;
      }
      if (status === 200 && doc.querySelector(".no-result, .no-data, .no-result-box, table.result-table-list")) return [];
      return null;
    }
  }

  function match(work, rows) {
    const matches = rows.filter(row => {
      const text = selector => row.querySelector(selector)?.textContent.trim() || "";
      if (normalize(text("td.name a, td.title a")) !== normalize(work.title)) return false;
      const author = text("td.author a") || text("td.author").split(/[;,，；、]/)[0];
      if (normalize(author) !== normalize(work.author)) return false;
      const journal = text("td.source a") || text("td.source");
      const sameJournal = journal && normalize(journal) === normalize(work.journal);
      if (journal && work.journal && !sameJournal) return false;
      const year = Number(text("td.date, td.year").match(/(?:19|20)\d{2}/)?.[0]);
      if (work.year && year && year !== work.year) {
        return sameJournal && Math.abs(year - work.year) === 1 && /首发|录用定稿/.test(text("td.name"));
      }
      return sameJournal || (year && year === work.year);
    });
    if (matches.length !== 1) return;
    const value = matches[0].querySelector("td.quote, td.cited")?.textContent.trim().normalize("NFKC");
    if (/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value)) return Number(value.replaceAll(",", ""));
  }

  try {
    progress.show();
    if (!total) {
      if (!items.length) checkpoint();
      progress.changeHeadline(await label("empty"));
      return;
    }
    checkpoint();
    while (queue.length && !task.cancelled) {
      const group = queue.slice(0, 4);
      const rows = await lookup(group);
      if (rows === undefined || task.cancelled) break;
      for (const work of group) {
        if (task.cancelled) break;
        const { item } = work;
        const count = rows && match(work, rows);
        if (rows === null) retry.push(work);
        else if (Number.isSafeInteger(count) && !item.deleted && item.isEditable()) {
          const current = describe(item);
          if (current.title !== work.title || current.author !== work.author ||
              current.year !== work.year || current.journal !== work.journal) {
            queue.shift();
            continue;
          }
          try {
            await this._setCitationCount(item, "CNKI", count);
            updated++;
          } catch (error) {
            Zotero.logError(error);
            retry.push(work);
          }
        }
        queue.shift();
      }
      checkpoint();
    }
    const remaining = queue.length + retry.length;
    progress.changeHeadline(await label(remaining ? "pending" : "finished", { total, updated, remaining }));
  } finally {
    this._cnkiTask = null;
    progress.startCloseTimer(8000);
  }
};
