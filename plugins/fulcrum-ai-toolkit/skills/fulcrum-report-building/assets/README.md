# Report Asset Index

| File | What it holds | Public source |
| --- | --- | --- |
| [`ejs-tag-types.ejs`](ejs-tag-types.ejs) | The two supplied forms: escaped output (`<%= expression %>`) and code-only (`<% code %>`); raw output is intentionally omitted. | [Reports introduction](https://docs.fulcrumapp.com/docs/reports-introduction) |
| [`report-print-layout.css`](report-print-layout.css) | A starting print stylesheet with page-break and table-layout control. | [Reports introduction](https://docs.fulcrumapp.com/docs/reports-introduction) |

Keep styles inline or in the template. An external stylesheet is an offline and
supply-chain dependency, and a credential never belongs in a template. Template
fragments are indexed in [`examples/README.md`](../examples/README.md).
