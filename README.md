# Zotero Citation Counts Manager

- [GitHub](https://github.com/tangzhao20/zotero-citation-counts): Source code repository

This is a plugin for [Zotero](https://www.zotero.org), a research source management tool. This plugin can auto-fetch citation counts for journal articles using various APIs, including [Crossref](https://www.crossref.org), [INSPIRE-HEP](https://inspirehep.net), [Semantic Scholar](https://www.semanticscholar.org), and [OpenAlex](https://openalex.org).

[Google Scholar](https://scholar.google.com) is not supported because automated access is against its terms of service.

If you have any bugs, questions, or feature requests, please [open an issue](https://github.com/tangzhao20/zotero-citation-counts/issues) in the GitHub repository.

## Compatibility

The plugin is compatible with **Zotero 8+**. Tested up to **Zotero 10**.

Please [open an issue](https://github.com/tangzhao20/zotero-citation-counts/issues) if it breaks on newer versions.

## Features

- Autoretrieve citation counts when a new item is added to your Zotero library.
- Retrieve citation counts manually by right-clicking on one or more items in your Zotero library.
- Works with the following APIs: [Crossref](https://www.crossref.org), [INSPIRE-HEP](https://inspirehep.net), [Semantic Scholar](https://www.semanticscholar.org), and [OpenAlex](https://openalex.org).
- The plugin registers a custom column ("Citations") in your Zotero library so that items can be ordered by citation count.
- Progress window status reporting with a progress counter for batch updates and detailed error messages for single items.
- Built-in per-API rate limiting and exponential backoff retries.
- Localized with Fluent for English and Chinese.
- For a book or book section without a DOI, Crossref can look up the first valid ISBN. A unique title and type match is required. For a chapter, the parent title must match too. Ambiguous or incomplete ISBN results leave the count unchanged.
- Optionally search Crossref or OpenAlex by title if an item lacks a DOI.
- Optionally configure API keys for Semantic Scholar and OpenAlex for higher rate limits and better stability.
- Save the latest result as `Citation Count: 12`, `Citation Source: Crossref` and `Citation Updated: 2026-01-01` on separate lines in Extra. Existing counts remain readable. A successful lookup replaces the previous result. Failed lookups leave it intact.
- Enable **Keep citation history** to continue prepending dated records in the original format.

## Acknowledgements

This plugin is a refactored and enhanced version of [FrLars21's Zotero Citation Counts Manager](https://github.com/FrLars21/ZoteroCitationCountsManager), which in turn was based on [Erik Schnetter's Zotero Citations Counts Manager](https://github.com/eschnett/zotero-citationcounts). Code for that extension was based on [Zotero DOI Manager](https://github.com/bwiernik/zotero-shortdoi), which is based in part on [Zotero Google Scholar Citations](https://github.com/beloglazov/zotero-scholar-citations) by Anton Beloglazov.  
Boilerplate for this plugin was based on Zotero's sample plugin for v7 [Make-It-Red](https://github.com/zotero/make-it-red).  

## Installation

- Download the `zotero-citation-counts-v<version>.xpi` file from [the latest release](https://github.com/tangzhao20/zotero-citation-counts/releases/latest)
- Run **Zotero**
- Go to **Tools** -> **Plugins**
- Click the **gear icon** ⚙️ in the top right corner
- Select **Install Plugin From File...**
- Locate and select the downloaded `.xpi` file

## License

Distributed under the Mozilla Public License (MPL) Version 2.0.
