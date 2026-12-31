## For the custom column that the plugin registers
# citationcounts-column-title = Citations

## For the "Item" contextmenu, where citation counts can be manually retrieved for the selected items.
citationcounts-itemmenu-retrieve-title =
    .label = Get citation count
citationcounts-itemmenu-retrieve-api =
    .label = Get { $api } citation count

## For the ProgressWindow, showing citation counts retrieval operation status
citationcounts-progresswindow-headline = Getting { $api } citation counts.
citationcounts-progresswindow-finished-headline = Finished getting { $api } citation counts.
citationcounts-progresswindow-error-no-doi = No DOI field exists on the item.
citationcounts-progresswindow-error-no-arxiv = No arXiv id found on the item.
citationcounts-progresswindow-error-no-doi-or-arxiv = No DOI / arXiv ID found on the item.
citationcounts-progresswindow-error-bad-api-response = Problem accesing the { $api } API.
citationcounts-progresswindow-error-no-citation-count = { $api } doesn't have a citation count for this item.

## For the "Tools" menu, where the "autoretrieve" preference can be set.
citationcounts-menutools-autoretrieve-title =
    .label = Get citation counts for new items?
citationcounts-menutools-autoretrieve-api =
    .label = { $api }
citationcounts-menutools-autoretrieve-api-none =
    .label = No

## For the plugins "Preferences" pane.
citationcounts-preference-pane-label = Citation Counts
citationcounts-preferences-pane-autoretrieve-title = Get citation counts for new items?
citationcounts-preferences-pane-autoretrieve-api =
    .label = { $api }
citationcounts-preferences-pane-autoretrieve-api-none =
    .label = No
citationcounts-preferences-pane-missing-doi-title = Missing DOI search strategy (Crossref / OpenAlex):
citationcounts-preferences-pane-missing-doi-strategy =
    .label = Try title-based search (results may be inaccurate)
citationcounts-preferences-pane-extra-title = When updating citation counts:
citationcounts-preferences-pane-keep-citation-history =
    .label = Keep citation history instead of replacing

## API keys
citationcounts-preferences-pane-api-keys-title = API keys (optional):
citationcounts-preferences-pane-api-keys-description = API keys provide higher rate limits and better stability
citationcounts-preferences-semanticscholar-api-key = Semantic Scholar
citationcounts-preferences-openalex-api-key = OpenAlex

## Misc
citationcounts-internal-error = Internal error


## Manual CNKI journal lookup
citationcounts-cnki-start =
    .label = Get CNKI citation counts
citationcounts-cnki-resume =
    .label = Resume CNKI lookup
citationcounts-cnki-stop =
    .label = Stop CNKI lookup
citationcounts-cnki-empty = Select journal articles with titles, authors and a year or journal.
citationcounts-cnki-progress = CNKI · { $done } / { $total } · Updated { $updated }
citationcounts-cnki-verify = Complete verification on CNKI. Results resume automatically.
citationcounts-cnki-pending = CNKI · Updated { $updated } · { $remaining } left. Choose Resume CNKI lookup.
citationcounts-cnki-finished = CNKI · Processed { $total } · Updated { $updated }
