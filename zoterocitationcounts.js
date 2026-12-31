ZoteroCitationCounts = {
  _initialized: false,
  _requestTimestamps: [],
  // Match the plugin's legacy records, not arbitrary notes starting with "Citations".
  _citationPattern: /^(\d+) citations \((Crossref|INSPIRE-HEP|Semantic Scholar|OpenAlex|CNKI)(?:\/(?:DOI|arXiv|title|ISBN))?\) \[\d{4}-\d{1,2}-\d{1,2}\](?:<>)?\s*$/i,
  _countField: /^(?:Citation Count|Citations):[ \t]*(\d+)\s*$/i,

  pluginID: null,
  pluginVersion: null,
  rootURI: null,

  l10n: null,
  APIs: [],

  /**
   * Track injected XULelements for removal upon mainWindowUnload.
   */
  _addedElementIDs: [],

  _log(msg) {
    Zotero.debug("Zotero Citation Counts: " + msg);
  },

  init: function ({ id, version, rootURI }) {
    if (this._initialized) return;

    this.pluginID = id;
    this.pluginVersion = version;
    this.rootURI = rootURI;

    this.l10n = new Localization(["citation-counts.ftl"]);

    /**
     * To add a new API:
     * -----------------
     * (1) Create a urlBuilder method on the ZoteroCitationCounts object. Args: urlencoded *id* and *idtype* ("doi" or "arxiv"). Return: URL for API request.
     *
     * (2) Create a responseCallback method on the ZoteroCitationCounts object. Args: *response* from api call. Return: citation count number.
     *
     * (3) Register the API here, and specify whether it works with doi, arxiv id or both.
     *
     * (4) for now, you also need to register the APIs key and name in "preferences.js" (important that they match the keys and names from below).
     */
    this.APIs = [
      {
        key: "crossref",
        name: "Crossref",
        useDoi: true,
        useArxiv: false,
        methods: {
          urlBuilder: this._crossrefUrl,
          responseCallback: this._crossrefCallback,
        },
      },
      {
        key: "inspire",
        name: "INSPIRE-HEP",
        useDoi: true,
        useArxiv: true,
        methods: {
          urlBuilder: this._inspireUrl,
          responseCallback: this._inspireCallback,
        },
      },
      {
        key: "semanticscholar",
        name: "Semantic Scholar",
        useDoi: true,
        useArxiv: true,
        methods: {
          urlBuilder: this._semanticScholarUrl,
          responseCallback: this._semanticScholarCallback,
        },
      },
      {
        key: "openalex",
        name: "OpenAlex",
        useDoi: true,
        useArxiv: false,
        methods: {
          urlBuilder: this._openAlexUrl,
          responseCallback: this._openAlexCallback,
        },
      },
    ];

    this._initialized = true;
  },

  getCitationCount: function (item) {
    for (const line of (item.getField("extra") || "").split(/\r?\n/)) {
      const match = line.match(this._countField) || line.match(this._citationPattern);
      if (match) return match[1];
    }
    return "-";
  },

  getPref: function (pref) {
    return Zotero.Prefs.get("extensions.citationcounts." + pref, true);
  },

  setPref: function (pref, value) {
    return Zotero.Prefs.set("extensions.citationcounts." + pref, value, true);
  },

  icon: function (iconName, hiDPI) {
    return `chrome://zotero/skin/${iconName}${hiDPI ? (Zotero.hiDPI ? "@2x" : "") : ""
      }.png`;
  },

  /////////////////////////////////////////////
  //            UI related stuff             //
  ////////////////////////////////////////////

  /**
   * Create XULElement, set it's attributes, inject accordingly to the DOM & save a reference for later removal.
   *
   * @param {Document} document - "Document"-interface to be operated on.
   * @param {String} elementType - XULElement type (e.g. "menu", "popupmenu" etc.)
   * @param {String} elementID - The elements *unique* ID attribute.
   * @param {Object} elementAttributes - An object of key-value pairs that represent the DOM element attributes.
   * @param {String} parentID - The *unique* ID attribute of the element's parent element.
   * @param {Object} eventListeners - An object where keys are event types (e.g., 'command') and values are corresponding event handler functions.
   *
   * @returns {MozXULElement} - A reference to the injected XULElement.
   */
  _injectXULElement: function (
    document,
    elementType,
    elementID,
    elementAttributes,
    parentID,
    eventListeners
  ) {
    const element = document.createXULElement(elementType);
    element.id = elementID;

    Object.entries(elementAttributes || {})
      .filter(([_, value]) => value !== null && value !== undefined)
      .forEach(([key, value]) => element.setAttribute(key, value));

    Object.entries(eventListeners || {}).forEach(([eventType, listener]) => {
      element.addEventListener(eventType, listener);
    });

    document.getElementById(parentID).appendChild(element);
    this._storeAddedElement(element);

    return element;
  },

  _storeAddedElement: function (elem) {
    if (!elem.id) {
      throw new Error("Element must have an id.");
    }

    this._addedElementIDs.push(elem.id);
  },

  /**
   * Create a submenu to Zotero's "Tools"-menu, from which the plugin specific "autoretrieve" preference can be set.
   */
  _createToolsMenu: function (document) {
    const menu = this._injectXULElement(
      document,
      "menu",
      "menu_Tools-citationcounts-menu",
      { "data-l10n-id": "citationcounts-menutools-autoretrieve-title" },
      "menu_ToolsPopup"
    );

    const menupopup = this._injectXULElement(
      document,
      "menupopup",
      "menu_Tools-citationcounts-menu-popup",
      {},
      menu.id,
      {
        popupshowing: () => {
          this.APIs.concat({ key: "none" }).forEach((api) => {
            document
              .getElementById(`menu_Tools-citationcounts-menu-popup-${api.key}`)
              .setAttribute(
                "checked",
                Boolean(this.getPref("autoretrieve") === api.key)
              );
          });
        },
      }
    );

    this.APIs.concat({ key: "none" }).forEach((api) => {
      const label =
        api.key === "none"
          ? { "data-l10n-id": "citationcounts-menutools-autoretrieve-api-none" }
          : {
            "data-l10n-id": "citationcounts-menutools-autoretrieve-api",
            "data-l10n-args": `{"api": "${api.name}"}`,
          };

      this._injectXULElement(
        document,
        "menuitem",
        `menu_Tools-citationcounts-menu-popup-${api.key}`,
        {
          ...label,
          type: "checkbox",
        },
        menupopup.id,
        { command: () => this.setPref("autoretrieve", api.key) }
      );
    });
  },

  /**
   * Create a submenu to Zotero's "Item"-context menu, from which citation counts for selected items can be manually retrieved.
   */
  _createItemMenu: function (document) {
    this._injectXULElement(
      document,
      "menuseparator",
      "zotero-itemmenu-citationcounts-separator",
      {},
      "zotero-itemmenu"
    );

    const menu = this._injectXULElement(
      document,
      "menu",
      "zotero-itemmenu-citationcounts-menu",
      {
        "data-l10n-id": "citationcounts-itemmenu-retrieve-title",
        class: "menu-iconic",
        image: this.rootURI + "icons/icon.png",
      },
      "zotero-itemmenu"
    );

    const menupopup = this._injectXULElement(
      document,
      "menupopup",
      "zotero-itemmenu-citationcounts-menupopup",
      {},
      menu.id
    );

    this.APIs.forEach((api) => {
      this._injectXULElement(
        document,
        "menuitem",
        `zotero-itemmenu-citationcounts-${api.key}`,
        {
          "data-l10n-id": "citationcounts-itemmenu-retrieve-api",
          "data-l10n-args": `{"api": "${api.name}"}`,
        },
        menupopup.id,
        {
          command: () =>
            this.updateItems(
              Zotero.getActiveZoteroPane().getSelectedItems(),
              api
            ),
        }
      );
    });

    // Only an explicit menu command sends titles and authors to CNKI.
    const addCommand = (key, command) => this._injectXULElement(
      document, "menuitem", "zotero-itemmenu-citationcounts-cnki-" + key,
      { "data-l10n-id": "citationcounts-cnki-" + key }, menupopup.id, { command }
    );
    const start = addCommand("start", () =>
      this.updateCNKI(Zotero.getActiveZoteroPane().getSelectedItems()).catch(Zotero.logError)
    );
    const resume = addCommand("resume", () => this.updateCNKI().catch(Zotero.logError));
    const stop = addCommand("stop", () => {
      if (this._cnkiTask) this._cnkiTask.cancelled = true;
    });
    menupopup.addEventListener("popupshowing", () => {
      start.hidden = !!this._cnkiTask;
      stop.hidden = !this._cnkiTask;
      resume.hidden = !!this._cnkiTask || !this.getPref("cnkiPending");
    });
  },

  /**
   * Inject plugin specific DOM elements in a DOM window.
   */
  addToWindow: function (window) {
    window.MozXULElement.insertFTLIfNeeded("citation-counts.ftl");

    this._createToolsMenu(window.document);
    this._createItemMenu(window.document);
  },

  /**
   * Inject plugin specific DOM elements into all Zotero windows.
   */
  addToAllWindows: function () {
    const windows = Zotero.getMainWindows();

    for (let window of windows) {
      if (!window.ZoteroPane) continue;
      this.addToWindow(window);
    }
  },

  /**
   * Remove plugin specific DOM elements from a DOM window.
   */
  removeFromWindow: function (window) {
    const document = window.document;

    for (let id of this._addedElementIDs) {
      document.getElementById(id)?.remove();
    }

    document.querySelector('[href="citation-counts.ftl"]').remove();
  },

  /**
   * Remove plugin specific DOM elements from all Zotero windows.
   */
  removeFromAllWindows: function () {
    const windows = Zotero.getMainWindows();

    for (let window of windows) {
      if (!window.ZoteroPane) continue;
      this.removeFromWindow(window);
    }
  },

  //////////////////////////////////////////////////////////
  //      Update citation count operation stuff          //
  /////////////////////////////////////////////////////////

  /**
   * Start citation count retrieval operation
   */
  updateItems: async function (itemsRaw, api) {
    const items = itemsRaw.filter((item) => !item.isFeedItem);
    if (!items.length) return;

    const progressWindow = new Zotero.ProgressWindow();
    const isMultiple = items.length > 1;

    const baseHeadline = await this.l10n.formatValue("citationcounts-progresswindow-headline", {
      api: api.name,
    });

    // append the progress counter
    const headline = isMultiple
      ? `${baseHeadline} (0/${items.length})`
      : baseHeadline;

    progressWindow.changeHeadline(headline);
    progressWindow.show();

    this._updateItem(0, items, api, progressWindow);
  },

  _updateItem: async function (
    currentItemIndex,
    items,
    api,
    progressWindow
  ) {
    const isMultiple = items.length > 1;

    // Check if operation is done
    if (currentItemIndex >= items.length) {
      if (!isMultiple) {
        const headlineFinished = await this.l10n.formatValue(
          "citationcounts-progresswindow-finished-headline",
          { api: api.name }
        );
        progressWindow.changeHeadline(headlineFinished);
      }
      progressWindow.startCloseTimer(5000);
      return;
    }

    const item = items[currentItemIndex];
    const title = item.getField("title");

    // Update headline progress
    if (isMultiple) {
      const baseHeadline = await this.l10n.formatValue("citationcounts-progresswindow-headline", {
        api: api.name,
      });
      progressWindow.changeHeadline(
        `${baseHeadline} (${currentItemIndex + 1}/${items.length})`
      );
    }

    // Create progress rows in single mode
    let pwItem = null;
    if (!isMultiple) {
      pwItem = new progressWindow.ItemProgress(item.itemType, title);
      pwItem.setProgress(50);
    }

    try {
      const [count, source] = await this._retrieveCitationCount(
        item,
        api.name,
        api.useDoi,
        api.useArxiv,
        api.methods.urlBuilder,
        api.methods.responseCallback
      );

      await this._setCitationCount(item, source, count);

      if (pwItem) {
        pwItem.setProgress(100);
      }
    } catch (error) {
      if (pwItem) {
        pwItem.setError();
        pwItem.setProgress(100);
        new progressWindow.ItemProgress(
          "",
          await this.l10n.formatValue(error.message, { api: api.name }),
          pwItem
        );
      }
    }

    this._updateItem(
      currentItemIndex + 1,
      items,
      api,
      progressWindow
    );
  },

  _setCitationCount: async function (item, source, count) {
    const extra = item.getField("extra") || "";
    const newline = extra.includes("\r\n") ? "\r\n" : "\n";
    const lines = extra ? extra.split(newline) : [];
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const today = `${year}-${month}-${day}`;

    let updated;
    if (this.getPref("keepCitationHistory")) {
      // Keep the existing format and lookup method for history users.
      updated = [`${count} citations (${source}) [${today}]`, ...lines];
    } else {
      const other = lines.filter(line =>
        !this._citationPattern.test(line) && !this._countField.test(line) &&
        !/^Citation Source:\s*(?:Crossref|INSPIRE-HEP|Semantic Scholar|OpenAlex|CNKI)\s*$/i.test(line) &&
        !/^Citation Updated:\s*\d{4}-\d\d-\d\d\s*$/i.test(line)
      );
      updated = [
        `Citation Count: ${count}`,
        `Citation Source: ${source.split("/")[0]}`,
        `Citation Updated: ${today}`,
        ...other,
      ];
    }
    const text = updated.join(newline);
    if (text === extra) return;
    item.setField("extra", text);
    try {
      await item.saveTx();
    } catch (error) {
      if (item.getField("extra") === text) item.setField("extra", extra);
      throw error;
    }
  },

  /**
   * Get the value of an items DOI field.
   * @TODO make more robust, e.g. try to extract DOI from url/extra field as well.
   */
  _getDoi: function (item) {
    const doi = (item.getField("DOI") || "").trim()
      .replace(/^(?:https?:\/\/(?:dx\.)?doi\.org\/|doi:\s*)/i, "");
    if (!doi) {
      throw new Error("citationcounts-progresswindow-error-no-doi");
    }

    return encodeURIComponent(doi);
  },

  /**
   * Get the value of an items arXiv field.
   * @TODO make more robust, e.g. try to extract arxiv id from extra field as well.
   */
  _getArxiv: function (item) {
    const itemURL = item.getField("url");
    const arxivMatch =
      /(?:arxiv.org[/]abs[/]|arXiv:)([a-z.-]+[/]\d+|\d+[.]\d+)/i.exec(itemURL);

    if (!arxivMatch) {
      throw new Error("citationcounts-progresswindow-error-no-arxiv");
    }

    return encodeURIComponent(arxivMatch[1]);
  },

  /**
   * Send a request to a specified url, handle response with specified callback, and return a validated integer.
   */
  _sendRequest: async function (url, callback, { headers, rateLimit = 5 } = {}) {
    const rateWindowMs = 1100;

    // Exponential retry delays
    const maxRetries = 4;
    const baseDelay = 1100; // ms
    const factor = 1.5;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        // No more than `rateLimit` requests in 1.1 seconds (1.1x safety buffer).
        let now = Date.now();
        this._requestTimestamps = this._requestTimestamps.filter((t) => now - t < rateWindowMs);

        if (this._requestTimestamps.length >= rateLimit) {
          const oldest = this._requestTimestamps[this._requestTimestamps.length - rateLimit];
          const waitTime = rateWindowMs - (now - oldest);
          if (waitTime > 0) {
            await new Promise((resolve) => setTimeout(resolve, waitTime));
          }
          // Re-filter after waiting
          now = Date.now();
          this._requestTimestamps = this._requestTimestamps.filter((t) => now - t < rateWindowMs);
        }
        this._requestTimestamps.push(Date.now());

        const response = await fetch(url, headers ? { headers } : undefined);

        if (!response.ok) {
          // Client/auth errors (e.g. DOI not found, invalid request, or bad API key) won't change on retry.
          if ([400, 401, 403, 404].includes(response.status)) {
            throw new Error("citationcounts-progresswindow-error-bad-api-response");
          }
          throw new Error("Temporary error " + response.status);
        }

        const data = await response.json();
        const count = parseInt(await callback(data));

        if (!(Number.isInteger(count) && count >= 0)) {
          throw new Error("citationcounts-progresswindow-error-no-citation-count");
        }

        return count;
      } catch (error) {
        const isLastAttempt = attempt === maxRetries;
        const isNonRetryable = error.message === "citationcounts-progresswindow-error-bad-api-response" ||
          error.message === "citationcounts-progresswindow-error-no-citation-count";

        if (isLastAttempt || isNonRetryable) {
          if (error.message.startsWith("citationcounts-progresswindow-error-")) {
            throw error;
          }
          throw new Error("citationcounts-progresswindow-error-bad-api-response");
        }

        const delayMs = baseDelay * Math.pow(factor, attempt);
        this._log(`Request failed (attempt ${attempt + 1}/${maxRetries + 1}): ${error.message}. Retrying in ${delayMs} ms...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    }
  },

  _retrieveCitationCount: async function (
    item,
    apiName,
    useDoi,
    useArxiv,
    urlFunction,
    requestCallback
  ) {
    let errorMessage = "";
    let doiField,
      arxivField = false;

    const useTitleFallback = this.getPref("useTitleFallback");
    let headers;
    let rateLimit;
    if (apiName === "Crossref") {
      rateLimit = 5;
    } else if (apiName === "INSPIRE-HEP") {
      rateLimit = 3;
    } else if (apiName === "Semantic Scholar") {
      const key = (this.getPref("semanticScholarApiKey") || "").trim();
      if (key) headers = { "x-api-key": key };
      rateLimit = 1;
    } else if (apiName === "OpenAlex") {
      const key = (this.getPref("openalexApiKey") || "").trim();
      if (key) headers = { Authorization: `Bearer ${key}` };
      rateLimit = key ? 30 : 10;
    }

    if (apiName === "Crossref" && ["book", "bookSection"].includes(item.itemType)
        && !(item.getField("DOI") || "").trim()) {
      const isbn = Zotero.Utilities.cleanISBN(item.getField("ISBN") || "");
      if (isbn) {
        const id = Zotero.Utilities.toISBN13(isbn);
        const fields = "title,DOI,is-referenced-by-count,type,ISBN,container-title,published,author";
        const url = `https://api.crossref.org/works?filter=isbn:${id}&rows=100&select=${fields}`;
        const count = await this._sendRequest(
          url, data => this._crossrefBookCount(item, id, data.message), { rateLimit }
        );
        return [count, "Crossref/ISBN"];
      }
    }

    if (useDoi) {
      try {
        doiField = this._getDoi(item);

        const count = await this._sendRequest(
          urlFunction(doiField, "doi"),
          requestCallback,
          { headers, rateLimit }
        );

        return [count, `${apiName}/DOI`];
      } catch (error) {
        errorMessage = error.message;
        if (apiName === "Crossref" || apiName === "OpenAlex") {
          if (useTitleFallback) {
            try {
              const title = item.getField('title');
              const count = await this._sendRequest(
                apiName === "OpenAlex" ? this._openAlexUrlByTitle(title) : this._crossrefUrlByTitle(title),
                apiName === "OpenAlex" ? this._openAlexCallbackByTitle : this._crossrefCallbackByTitle,
                { headers, rateLimit }
              );

              return [count, `${apiName}/title`];
            } catch (error) {
              errorMessage = error.message;
            }
          }
        }
      }

      // if arxiv is not used, throw errors picked up along the way now.
      if (!useArxiv) {
        throw new Error(errorMessage);
      }
    }

    // If doi is not used for this api or if it is, but was unsuccessfull, and arxiv is used.
    if (useArxiv) {
      // save the error message from the doi operation.
      const doiErrorMessage = errorMessage;

      try {
        arxivField = this._getArxiv(item);

        const count = await this._sendRequest(
          urlFunction(arxivField, "arxiv"),
          requestCallback,
          { headers, rateLimit }
        );

        return [count, `${apiName}/arXiv`];
      } catch (error) {
        errorMessage = error.message;
      }

      // if both no doi and no arxiv id on item
      if (useDoi && !doiField && !arxivField) {
        throw new Error("citationcounts-progresswindow-error-no-doi-or-arxiv");
      }

      // show proper error from unsuccessfull doi operation
      if (useDoi && !arxivField && doiErrorMessage) {
        throw new Error(doiErrorMessage);
      }

      // throw the last error incurred.
      throw new Error(errorMessage);
    }

    //if none is used, it is an internal error.
    throw new Error("citationcounts-internal-error");
  },

  /////////////////////////////////////////////
  //            API specific stuff           //
  ////////////////////////////////////////////

  _openAlexUrl: function (id) {
    return `https://api.openalex.org/works/doi:${id}?select=cited_by_count`;
  },

  _openAlexUrlByTitle: function (title) {
    return `https://api.openalex.org/works?search.title=${encodeURIComponent(title)}&per_page=1&select=cited_by_count`;
  },

  _openAlexCallback: function (response) {
    return response["cited_by_count"];
  },

  _openAlexCallbackByTitle: function (response) {
    return response?.results?.[0]?.cited_by_count;
  },

  _crossrefBookCount: function (item, isbn, message) {
    // An ISBN can return the parent book, its chapters and even an entire series.
    // A partial result set cannot establish a unique match.
    if (!message?.items || message["total-results"] > message.items.length) return;
    const chapter = item.itemType === "bookSection";
    const types = chapter
      ? ["book-chapter", "book-part", "book-section"]
      : ["book", "monograph", "edited-book", "reference-book"];
    const normalize = s => (s || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
    const title = normalize(item.getField("title"));
    const book = chapter && normalize(item.getField("bookTitle"));
    const author = normalize(item.getCreators()[0]?.lastName);
    const year = Number(item.getField("year"));
    const matches = message.items.filter(row => {
      if (!title || !types.includes(row.type) || normalize(row.title?.[0]) !== title) return false;
      if (!row.ISBN?.some(id => Zotero.Utilities.cleanISBN(id) &&
          Zotero.Utilities.toISBN13(id) === isbn)) return false;
      if (chapter && (!book || !row["container-title"]?.some(t => normalize(t) === book))) return false;
      const family = normalize(row.author?.[0]?.family);
      if (author && family && author !== family) return false;
      const published = row.published?.["date-parts"]?.[0]?.[0];
      if (!year || !published || year === published) return true;
      // Chapters can appear online in the year before the printed book.
      return chapter && year === published + 1 && author && author === family;
    });
    if (matches.length === 1) return matches[0]["is-referenced-by-count"];
  },

  _crossrefUrl: function (id, type) {
    return `https://api.crossref.org/works/${id}/transform/application/vnd.citationstyles.csl+json`;
  },

  _crossrefUrlByTitle: function (title) {
    return `https://api.crossref.org/works?query.title=${encodeURIComponent(title)}`;
  },

  _crossrefCallbackByTitle: function (response) {
    return response?.message?.items?.[0]?.["is-referenced-by-count"];
  },

  _crossrefCallback: function (response) {
    return response["is-referenced-by-count"];
  },

  _inspireUrl: function (id, type) {
    return `https://inspirehep.net/api/${type}/${id}`;
  },

  _inspireCallback: function (response) {
    return response["metadata"]["citation_count"];
  },

  _semanticScholarUrl: function (id, type) {
    const prefix = type === "doi" ? "" : "arXiv:";
    return `https://api.semanticscholar.org/graph/v1/paper/${prefix}${id}?fields=citationCount`;
  },

  _semanticScholarCallback: function (response) {
    return response["citationCount"];
  },
};
