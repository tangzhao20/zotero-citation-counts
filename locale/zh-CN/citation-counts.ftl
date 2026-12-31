## For the custom column that the plugin registers
# citationcounts-column-title = 引用数

## For the "Item" contextmenu, where citation counts can be manually retrieved for the selected items.
citationcounts-itemmenu-retrieve-title =
    .label = 获取被引用量
citationcounts-itemmenu-retrieve-api =
    .label = 从 { $api } 获取被引用量

## For the ProgressWindow, showing citation counts retrieval operation status
citationcounts-progresswindow-headline = 从 { $api } 获取被引用量
citationcounts-progresswindow-finished-headline = 已完成从 { $api } 获取被引用量
citationcounts-progresswindow-error-no-doi = 文章信息中不存在Doi条目
citationcounts-progresswindow-error-no-arxiv = 文章信息中不存在arXiv id
citationcounts-progresswindow-error-no-doi-or-arxiv = 文章信息中不存在Doi条目和arXiv id
citationcounts-progresswindow-error-bad-api-response = 访问 { $api } API出现问题
citationcounts-progresswindow-error-no-citation-count = { $api } 中不存在该文章的被引用量数据

## For the "Tools" menu, where the "autoretrieve" preference can be set.
citationcounts-menutools-autoretrieve-title =
    .label = 从新的文章条目中获取被引用量？
citationcounts-menutools-autoretrieve-api =
    .label = { $api }
citationcounts-menutools-autoretrieve-api-none =
    .label = 不获取

## For the plugins "Preferences" pane.
citationcounts-preference-pane-label = Citation count
citationcounts-preferences-pane-autoretrieve-title = 请选择获取被引用量的数据库来源
citationcounts-preferences-pane-autoretrieve-api =
    .label = { $api }
citationcounts-preferences-pane-autoretrieve-api-none =
    .label = 不获取
citationcounts-preferences-pane-missing-doi-title = 缺失 DOI 时的搜索策略 (Crossref / OpenAlex)
citationcounts-preferences-pane-missing-doi-strategy =
    .label = 按标题搜索（结果可能不准确）
citationcounts-preferences-pane-extra-title = 更新引用数时的处理方式
citationcounts-preferences-pane-keep-citation-history =
    .label = 保留历史记录而非覆盖

## API keys
citationcounts-preferences-pane-api-keys-title = API key（可选）
citationcounts-preferences-pane-api-keys-description = 填写 API key 可获得更高的限额和更好的稳定性
citationcounts-preferences-semanticscholar-api-key = Semantic Scholar
citationcounts-preferences-openalex-api-key = OpenAlex

## Misc
citationcounts-internal-error = 内部错误


## 知网期刊论文手动查询
citationcounts-cnki-start =
    .label = 从中国知网获取被引用量
citationcounts-cnki-resume =
    .label = 继续知网查询
citationcounts-cnki-stop =
    .label = 停止知网查询
citationcounts-cnki-empty = 请选择有题名、作者及年份或刊名的期刊论文。
citationcounts-cnki-progress = 知网 · { $done } / { $total } · 已更新 { $updated } 条
citationcounts-cnki-verify = 请在知网窗口完成验证，出现检索结果后自动继续。
citationcounts-cnki-pending = 知网 · 已更新 { $updated } 条，剩余 { $remaining } 条。请使用「继续知网查询」。
citationcounts-cnki-finished = 知网 · 已处理 { $total } 条，已更新 { $updated } 条
