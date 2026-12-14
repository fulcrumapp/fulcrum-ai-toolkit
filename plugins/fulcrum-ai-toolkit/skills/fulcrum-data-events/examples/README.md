# Data Event Examples Index

Runnable reference snippets for the single `script` value on a Fulcrum form.
Every file carries a `// Source:` comment naming its public documentation.

Compose these with the form's existing script rather than replacing it.
Follow the [script persistence workflow](../SKILL.md#app-mcp-control-plane):
review and approve the complete script and dependencies, then always fresh-read,
reconcile, and re-review immediately before writing. If Reference Files change,
use the [shared-code workflow](../SKILL.md#share-code-across-apps-with-loadfile),
which owns both writes and requires approval before upload.

## Event handlers

| File | What it does |
| --- | --- |
| [`set-field-values-on-status-change.js`](set-field-values-on-status-change.js) | Stamps status date and user on `change-status`. |
| [`capture-timestamp-toggle.js`](capture-timestamp-toggle.js) | Writes a formatted time from a choice toggle. |
| [`comment-summary-audit-trail.js`](comment-summary-audit-trail.js) | Appends a timestamped comment trail on `save-record`. |

## Field and repeatable listeners

| File | What it does |
| --- | --- |
| [`cascading-choices.js`](cascading-choices.js) | Narrows one choice field from another with `SETCHOICES()`, applied on `new-record`, `edit-record`, and change. |
| [`sort-repeatable-children.js`](sort-repeatable-children.js) | Orders repeatable child entries by a numeric child field. |
| [`create-repeatable-entries.js`](create-repeatable-entries.js) | Appends a repeatable child entry from a hyperlink `click`. |

## Validation

| File | What it does |
| --- | --- |
| [`validate-record-photo-required.js`](validate-record-photo-required.js) | Blocks save until a photo exists. |
| [`validate-record-completeness.js`](validate-record-completeness.js) | Enforces signature and photo-count rules with `INVALID()`. |

## Visibility

| File | What it does |
| --- | --- |
| [`conditional-visibility-sethidden.js`](conditional-visibility-sethidden.js) | Shows a dependent field with `SETHIDDEN()`, applied on `new-record`, `edit-record`, and change. |

## Calculation

Calculation fields use standard JavaScript plus Fulcrum calculation functions
and `$data_name` references, but have a different runtime context from Data
Events. See [`calculation-field-expressions.txt`](../../fulcrum-app-design/assets/calculation-field-expressions.txt)
in `fulcrum-app-design`. For lifecycle side effects such as setting another
field in response to an event, use a Data Event handler plus `SETVALUE()`, as
in [`set-field-values-on-status-change.js`](set-field-values-on-status-change.js).
A helper function or complex expression alone is not a reason to move
calculation logic to a Data Event.

## Data loading and shared code

| File | What it does |
| --- | --- |
| [`load-reference-records.js`](load-reference-records.js) | Reads reference records with the `LOADRECORDS()` callback API. |
| [`loadfile-shared-helpers.js`](loadfile-shared-helpers.js) | Loads a shared helper Reference File with `LOADFILE()`. |
| [`storage-session-state.js`](storage-session-state.js) | Caches a derived value with `STORAGE()` under a key scoped to the app and to the record — or, for an unsaved record, to the editing session — cleared on the record lifecycle exits. |

## Anti-pattern contrasts

| File | What it shows |
| --- | --- |
| [`geometry-trigger-guard.js`](geometry-trigger-guard.js) | Guard existing and later point coordinates without assuming event timing or exactly-once side effects. |
| [`field-names-bulk-readonly.js`](field-names-bulk-readonly.js) | `FIELD_NAMES()` instead of a hardcoded field list. |
| [`avoid-hardcoded-ids.js`](avoid-hardcoded-ids.js) | Runtime discovery instead of literal identifiers. |
| [`no-secrets-in-scripts.js`](no-secrets-in-scripts.js) | Why a credential must not live in a client-side script. |
| [`pin-cdn-library-versions.js`](pin-cdn-library-versions.js) | Exact semver pinning for external script references. |

## Assets

| File | What it holds |
| --- | --- |
| [`data-events-reference-categories.txt`](../assets/data-events-reference-categories.txt) | Knowledge categories to request before authoring a script. |
