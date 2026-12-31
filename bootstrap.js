let ZoteroCitationCounts, itemObserver;

var chromeHandle;

async function startup({ id, version, rootURI }) {

  var aomStartup = Cc["@mozilla.org/addons/addon-manager-startup;1"]
                   .getService(Ci.amIAddonManagerStartup);
  var manifestURI = Services.io.newURI(rootURI + "manifest.json");

  chromeHandle = aomStartup.registerChrome(manifestURI, [
      ["content", "citationcounts", "./"],
  ]);

  Services.scriptloader.loadSubScript(rootURI + "zoterocitationcounts.js");
  Services.scriptloader.loadSubScript(rootURI + "cnki.js");
  ZoteroCitationCounts.init({ id, version, rootURI });
  ZoteroCitationCounts.addToAllWindows();

  const isZh = Zotero.locale.startsWith("zh");
  const columnLabel = isZh ? "引用数" : "Citations";

  Zotero.ItemTreeManager.registerColumn({
    dataKey: "citationcounts",
    label: columnLabel,
    pluginID: id,
    sortReverse: true,
    flex: 0,
    // Reserve the chosen width while keeping the native divider draggable.
    width: "88",
    minWidth: 32,
    staticWidth: true,
    fixedWidth: false,
    dataProvider: (item) => {
      const count = ZoteroCitationCounts.getCitationCount(item);
      return count === "-" ? "" : String(count).padStart(16, "0");
    },
    renderCell: (index, data, column, first, doc) => {
      const cell = doc.createElementNS("http://www.w3.org/1999/xhtml", "span");
      cell.className = "cell " + column.className;
      cell.textContent = data ? String(Number(data)) : "-";
      return cell;
    },
    zoteroPersist: ['width', 'hidden', 'sortDirection'],
  });

  Zotero.PreferencePanes.register({
    pluginID: id,
    label: await ZoteroCitationCounts.l10n.formatValue(
      "citationcounts-preference-pane-label"
    ),
    image: rootURI + 'icons/icon.png',
    src: "preferences.xhtml"
  });

  itemObserver = Zotero.Notifier.registerObserver(
    {
      notify: function (event, type, ids, extraData) {
        if (event == "add") {
          const pref = ZoteroCitationCounts.getPref("autoretrieve");
          if (pref === "none") return;

          const api = ZoteroCitationCounts.APIs.find((api) => api.key === pref);
          if (!api) return;

          const items = Zotero.Items.get(ids).filter(
            (item) => item && item.isRegularItem() && !item.isFeedItem
          );
          if (!items.length) return;

          ZoteroCitationCounts.updateItems(items, api);
        }
      },
    },
    ["item"]
  );
}

function onMainWindowLoad({ window }) {
  ZoteroCitationCounts.addToWindow(window);
}

function onMainWindowUnload({ window }) {
  ZoteroCitationCounts.removeFromWindow(window);
}

function shutdown() {
  if (ZoteroCitationCounts._cnkiTask) ZoteroCitationCounts._cnkiTask.cancelled = true;
  ZoteroCitationCounts.removeFromAllWindows();
  Zotero.Notifier.unregisterObserver(itemObserver);
  ZoteroCitationCounts = undefined;

  if (chromeHandle) {
    chromeHandle.destruct();
    chromeHandle = null;
  }
}

function uninstall() {

}

function install() {

}

