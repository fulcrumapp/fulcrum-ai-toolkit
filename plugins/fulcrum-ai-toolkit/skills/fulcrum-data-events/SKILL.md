---
name: fulcrum-data-events
metadata:
  version: "1.1.2"
description: Use when writing, reviewing, persisting, or debugging Fulcrum Data Event JavaScript. Defers current hooks and signatures to App MCP knowledge, stores the single script through form get/update operations, and covers patterns, constraints, lifecycle, offline behavior, and security.
---

## Reasoning-effort preamble

When the host supports configurable reasoning effort, prefer **high** while
running this skill, unless an explicit user setting takes precedence. Use
**medium** for clearly bounded lookups or formatting-only work. Do not assume
**max** or other effort names are supported. This is a recommendation, not a
runtime setting: if the host cannot apply it, keep its configured effort and
follow the same verification steps. Verify unfamiliar Fulcrum terms against
the skill's authoritative sources rather than guessing their meaning.

A **data event** is JavaScript that runs inside a Fulcrum app in response to record lifecycle events. It executes on-device (mobile) and in-browser (web) — there is no server. Every data event shares a single `script` field on the form.

## Performance Evaluation

Whenever authoring, modifying, or reviewing code, complete
[`fulcrum-performance-review`](../fulcrum-performance-review/SKILL.md) before
delivery or persistence, including small snippets and generated handlers.
Inspect the composed script, trigger frequency, repeated lookups/requests,
calculation-trigger chains, and synchronous validation/save work. Excessive
complexity can slow editing and saving even when a script is syntactically
valid. Line count alone neither proves nor rules out a bottleneck.
Return constructive advice with a static/measured evidence label; users may
accept performance trade-offs without waiving runtime or safety requirements.

Follow the performance skill's code-discovery workflow into attached source,
`LOADFILE()` Reference Files, cross-form helpers, and any further code they
load. Reviewing the loader alone is insufficient. Keep unavailable code
explicitly unreviewed rather than claiming the whole script is low risk.

> **Guidance boundary:** Event names and function signatures in this skill follow Fulcrum's documented data-events API. Offline recommendations, security cautions, and workflow conventions are toolkit guidance unless explicitly sourced.

## App MCP Control Plane

When Fulcrum App MCP is registered, call `fulcrum_expressions_data_events_reference` for the current hook and function contract before authoring a script. The knowledge categories worth requesting are listed in
[`assets/data-events-reference-categories.txt`](assets/data-events-reference-categories.txt).
Treat the local runtime resources as an offline fallback, not as a replacement for the registered knowledge tool.
The compact fallback is
[`resources/data-events-runtime-api.md`](resources/data-events-runtime-api.md).

There are no standalone Data Event CRUD tools. If Reference Files change,
use the gated shared-code sequence below instead; it owns both the file and
script writes. For script-only changes:

1. Read the form and its current `script` with `fulcrum_forms_get`.
2. Complete the [`fulcrum-app-editing`](../fulcrum-app-editing/SKILL.md)
   entry gate and required record detection before proposing the script change.
   It owns the production/sandbox classification, data-impact analysis, and
   clone/approval flow for any production-sensitive form update.
3. Compose the handler with the complete existing script and inspect all
   attached/loaded dependencies. Do not overwrite unrelated handlers.
4. Complete the performance review and present the score, advice, and relevant
   sync warnings using
   [the builder's confirmation contract](../fulcrum-app-builder/SKILL.md#score-and-advice-at-every-design-confirmation).
   Obtain explicit approval before any live write.
5. For a production-sensitive update, complete the
   [`fulcrum-app-editing`](../fulcrum-app-editing/SKILL.md) clone modification,
   human-readable diff, explicit promotion approval, and reconciliation steps
   after the composed script is reviewed and before the final production write.
   The entry gate alone is not sufficient.
6. Always re-read the current form and relevant dependencies immediately before
   the write, even if no change is known. Reconcile the approved edits into the
   freshly read script, preserving intervening handlers, and re-review the
   final composition. If material changes need updated approval, return to
   step 4 and repeat this fresh read after approval.
7. Complete the final record-count recheck required by
   `fulcrum-app-editing` immediately before writing. If the count, form
   identity, or production/sandbox classification differs from the approved
   baseline, stop and reconcile through that skill.
8. Write the reviewed, approved final script with `fulcrum_forms_update`;
   never write the earlier script snapshot.

> Connector authority: Live installed App MCP schemas define the registered
> knowledge tool and form-script persistence contract.

## Event Lifecycle

Fulcrum has several event families. The event family matters: `edit-record` is not a field-change event.

**Record events** — record lifecycle moments:

| Event | When it fires |
|-------|--------------|
| `load-record` | Record editor opens, for new and existing records |
| `new-record` | A new record is created, after `load-record` |
| `edit-record` | An existing record is opened, after `load-record`; it does not fire for every field change |
| `validate-record` | Right before save; use `INVALID('message')` for synchronous validation |
| `save-record` | Immediately before save, after validation; asynchronous work is not supported |
| `change-status` | Status changes; not for defaults or `SETSTATUS()` |
| `change-geometry` | Location changes; not for `SETLOCATION()` or `SETGEOMETRY()` |

**Field events** — pass the field data name as the second argument:

| Event | When it fires |
|-------|--------------|
| `change` | A field value changes, including calculated fields |
| `click` | A hyperlink field is tapped |
| `focus` / `blur` | A text or numeric field gains or loses focus |

**Repeatable events** — pass the repeatable field data name as the second argument: `load-repeatable`, `new-repeatable`, `edit-repeatable`, `validate-repeatable`, `save-repeatable`, `remove-repeatable`, and `change-geometry`.

`change` does not fire after `SETVALUE()`. It can fire for calculated fields that change as a result of `SETVALUE()` or other programmatic updates.

## Core Patterns

Runnable snippets for every pattern below live in
[`examples/`](examples/README.md). Each file names its public source in a
`// Source:` comment. Merge a snippet into the form's existing script; never
replace unrelated handlers.

### Set field values
Stamp derived values on a lifecycle event with `SETVALUE()`:
[`examples/set-field-values-on-status-change.js`](examples/set-field-values-on-status-change.js).

### Conditional visibility
Use the documented `SETHIDDEN()` pattern for field and section visibility:
[`examples/conditional-visibility-sethidden.js`](examples/conditional-visibility-sethidden.js).
Neither is a security control. Register the rule on `new-record` and
`edit-record` as well as on `change`: default values fire no change event on a
new record, and reopening a saved record fires none either, so a change handler
alone leaves the dependent field at its designed visibility.

### Cascading choices
Narrow one choice field from another with `SETCHOICES()`:
[`examples/cascading-choices.js`](examples/cascading-choices.js). Apply the
filter on `new-record` and `edit-record` too, for the same reason: without it
the dependent field shows its full designed option list until the controlling
field is touched.

### Load reference data
`LOADRECORDS()` takes an options object and an asynchronous callback; it does not return records directly. See
[`examples/load-reference-records.js`](examples/load-reference-records.js).

> **Verify availability:** For `LOADRECORDS()` and `LOADFILE()`, follow the sibling [Plan And Licensing Check](../fulcrum-product-knowledge/resources/plan-and-licensing-reference.md). Check [current pricing](https://www.fulcrumapp.com/pricing/), the function's public documentation, and the organization's permissions/configuration. Do not infer access or failure behavior from a plan name. If access is unresolved, flag the dependency and offer a fallback that does not depend on it.

### Share code across apps with LOADFILE
Store shared JavaScript in a Reference File, then load it into multiple apps at runtime. This is the standard code reuse pattern for builders maintaining several apps. See
[`examples/loadfile-shared-helpers.js`](examples/loadfile-shared-helpers.js).

> Source: [Fulcrum `LOADFILE()` reference](https://docs.fulcrumapp.com/docs/data-events-loadfile)

`LOADFILE()` takes an options object with required `name`, optional `form_name` or `form_id`, and optional `variable`, followed by an optional callback — `LOADFILE({ name, form_name | form_id, variable }, callback)`.

For App MCP-managed shared code, use this order:

1. Inspect the current Reference File with `fulcrum_reference_files_list` or
   `fulcrum_reference_files_get`, and read the current script with
   `fulcrum_forms_get`. Inspect actual contents, not just file metadata.
2. Complete the [`fulcrum-app-editing`](../fulcrum-app-editing/SKILL.md)
   entry gate and required record detection before proposing either artifact.
   Its production-safe clone, approval, and promotion flow applies to the
   eventual form-script update.
3. Compose the proposed shared-file contents and full form script, preserving
   unrelated handlers. Inventory attached/loaded dependencies and known
   consumers affected by replacing shared code.
4. Complete the no-write performance review of the proposed Reference File,
   its dependencies, and the composed script. Present the app score, advice,
   unknowns, and sync warnings and obtain explicit approval covering the file
   upload/replacement and script update. Do not upload before this gate:
   existing consumers can load a replacement without a script change.
5. For a production-sensitive form-script update, complete the
   [`fulcrum-app-editing`](../fulcrum-app-editing/SKILL.md) clone modification,
   human-readable diff, explicit promotion approval, and reconciliation steps
   after the composed script is reviewed and before the final production write.
   The entry gate alone is not sufficient.
6. Immediately re-read the current Reference File, dependencies, and known
   consumers before upload. Apply
   [the pre-write freshness safeguard](../fulcrum-app-builder/resources/pre-write-freshness.md):
   compare content/hash/revision with the approved baseline, reconcile changes,
   and obtain updated approval for material differences. Repeat this fresh read
   after approval; a later form read cannot protect an already overwritten file.
7. Upload the reviewed, approved file with `fulcrum_reference_files_upload`
   and verify the live content matches the approved artifact.
8. Re-read the form and re-review the final composed script with its loaded
   dependencies immediately before the write, even if no change is known.
   Preserve intervening changes; refresh the score/advice and obtain updated
   approval if the design or assessment changed materially. Repeat this fresh
   read after reapproval before continuing to step 9. If reapproval changes the
   approved file content, repeat steps 6-7 and verify that replacement before
   writing the script. Do not repeat the upload when approved content is unchanged.
9. Complete the final record-count recheck required by
   `fulcrum-app-editing` immediately before writing. If the count, form
   identity, or production/sandbox classification differs from the approved
   baseline, stop and reconcile through that skill.
10. Write only the reviewed, approved complete script with `fulcrum_forms_update`.

> Verify `LOADFILE()` eligibility as described above before designing around shared Reference Files.

Large shared Reference Files may slow sync when they change, even when the
loaded code itself runs efficiently. Include an advisory sync warning for
size/update-frequency trade-offs, not an automatic app-score deduction or cap;
follow [the shared guidance](../fulcrum-performance-review/SKILL.md#reference-file-sync-warning).

### Session state with STORAGE
`STORAGE()` returns a local-storage-like object with `getItem`, `setItem`, `removeItem`, and `clear` methods. Values must be strings, so serialize objects with `JSON.stringify()`. The store is device-wide and persistent, so a bare key such as `baseline` is still there when the next record opens. Scope every key with `FORM().id` and the record it belongs to, and remove it on `cancel-record` and `unload-record`. `RECORDID()` is null until a new record has been saved, so it cannot separate one unsaved record from the next on its own: give an unsaved record a nonce generated once per editing session, so a session that crashed before its cleanup ran leaves a key the next session never computes. See
[`examples/storage-session-state.js`](examples/storage-session-state.js).

### Validate before save
`validate-record` is synchronous; call `INVALID('message')` to stop the save. See
[`examples/validate-record-photo-required.js`](examples/validate-record-photo-required.js)
for a single rule and
[`examples/validate-record-completeness.js`](examples/validate-record-completeness.js)
for several rules in one handler.

### Repeatable child entries
Sort child entries with
[`examples/sort-repeatable-children.js`](examples/sort-repeatable-children.js)
and append them with
[`examples/create-repeatable-entries.js`](examples/create-repeatable-entries.js).

### Timestamps and comment trails
See [`examples/capture-timestamp-toggle.js`](examples/capture-timestamp-toggle.js)
and [`examples/comment-summary-audit-trail.js`](examples/comment-summary-audit-trail.js).

## Anti-patterns

### Wrong data names
`SETVALUE('nonexistent_field', value)` can fail silently. Verify every data name against the live form before writing handlers.

### Reading a value immediately after setting it
Do not rely on a `SETVALUE()` call to trigger another `change` handler or on the field value being immediately readable through `$data_name` in the same handler. Pass computed values forward in local variables instead.

### Geometry-dependent triggers without a location check

Record geometry may be unavailable at `new-record`, or it may already be
present. Availability and event ordering across creation paths and devices
remain unverified; do not assume either state. Every location-dependent
handler must check for usable coordinates, including when invoked from
`change-geometry`, `edit-record`, or `validate-record`. For point geometry,
use `LATITUDE()` and `LONGITUDE()`; accept valid zero coordinates rather than
testing coordinate truthiness. These functions do not supply point coordinates
for lines or polygons. See the guarded handlers and integration notes in
[`examples/geometry-trigger-guard.js`](examples/geometry-trigger-guard.js).

When the workflow should process an existing location, run the guarded logic
on `new-record` (and `edit-record` when reopening should refresh it), then use
`change-geometry` for later geometry changes. A later event is not guaranteed,
and changes may occur more than once. Define the workflow's missing-location
behavior, such as a capture prompt or explicit retry, and make repeated side
effects idempotent or deduplicated. For requests, also handle offline/failure
paths and stale responses after a newer location or editing session replaces
the original.

`SETLOCATION()` and `SETGEOMETRY()` do not fire `change-geometry`; explicitly
invoke the relevant logic after programmatic updates using the known new
coordinates rather than waiting for that event. Record/repeatable geometry is
separate from a Task `LocationField` value; Task LocationField-specific triggers
remain unverified.

> **Before writing location-dependent logic, establish:** where the coordinates
> come from, when they can be available, whether an existing location should be
> processed, and what happens if later events are absent or repeated.

### Hardcoded field lists

Do not hardcode field name arrays when the platform provides dynamic alternatives. See
[`examples/field-names-bulk-readonly.js`](examples/field-names-bulk-readonly.js).

`FIELD_NAMES()` returns the data names of all fields in the current form scope. Inside a repeatable event, it returns fields within that repeatable. This is the correct approach for bulk read-only, bulk hide, or bulk clear operations.

### Hardcoded IDs
Compare a literal identifier with runtime discovery in
[`examples/avoid-hardcoded-ids.js`](examples/avoid-hardcoded-ids.js).
Hardcoded form IDs, report template IDs, or record IDs make apps non-portable. **Always discover resources at runtime** by querying by name, type, or relationship.

### Secrets in code
Data events execute where the user is, so anyone who can open the app configuration can read the script. See
[`examples/no-secrets-in-scripts.js`](examples/no-secrets-in-scripts.js).
Never embed credentials in client-side scripts, Reference Files, request URLs,
or local storage, including read-only or least-privileged API keys. Use an
authorized server-side service that holds the credential, authenticates callers,
and enforces access to the requested data and operations. Scope and rotate
credentials on that server; those measures do not make embedding them in a
client safe. If authorized server-side mediation is unavailable, do not add
the credential-dependent integration.

### Permission bypasses
Data events execute with the **record creator's context**, not the viewing user's context. This means:

- **Export bypass:** Data events can render data client-side and convert to CSV — bypassing platform export permissions
- **Bulk update bypass:** Data events can fire rapid API calls that bypass rate-limiting assumptions
- **Visibility vs data events conflict:** A field hidden by visibility rules is still accessible to data events

Design data events assuming they run in a **least-privilege context**. Do not use data events to implement security controls — use platform permissions.

### Unversioned CDN libraries
Compare unversioned and pinned script references in
[`examples/pin-cdn-library-versions.js`](examples/pin-cdn-library-versions.js).
AI coding assistants love pulling in CDN libraries for charts, dashboards, and widgets. They often use `latest` or unversioned URLs. When the library pushes a breaking update, your tool stops working with no code change on your side. **Always lock CDN references to a specific semver version.** This applies to any external script or stylesheet loaded via CDN in data events, report templates, or app extensions.

### Monolithic scripts
A single `script` field holds ALL data events for a form. As complexity grows:
- Use clear function naming and section comments
- Group handlers by concern (validation, cascading, computation)
- Extract pure functions for testable logic
- If the script exceeds ~500 lines, the app likely needs decomposition (see `fulcrum-workflow-decomposition`)

## Built-in Expression Functions

Before writing custom JavaScript logic, call `fulcrum_expressions_list_functions` or `fulcrum_expressions_explain` when App MCP is available to check whether a Fulcrum built-in function already does it. The platform ships a large expression library covering geometry, strings, math, dates, and record operations.

**Commonly overlooked built-ins:**

| Task | Built-in | Instead of |
|------|----------|-----------|
| Get all field names | `FIELD_NAMES()` | Hardcoded array |
| Find nearest record by geometry | `GEOMETRY_NEAREST(records, point)` | Custom distance loop |
| Format a date | `FORMAT(date, 'YYYY-MM-DD')` | Manual string construction |
| User's full name | `USERFULLNAME()` | Custom user lookup |
| Record point coordinates | `LATITUDE()`, `LONGITUDE()` | Assuming coordinates exist from event timing alone |
| Field value by data name | `VALUE('field_name')` | Direct `$field_name` in dynamic contexts |
| Choice value (not label) | `CHOICEVALUE($field)` | String comparison on label |

> **Guidance:** If you find yourself writing more than 5–10 lines of JavaScript to solve a problem, check the registered App MCP expression knowledge first, then the public Fulcrum expressions reference if the tool is unavailable. A built-in function is more reliable, offline-safe, and maintainable than custom logic that reimplements it.

For a compact offline runtime fallback, use
[`resources/data-events-runtime-api.md`](resources/data-events-runtime-api.md);
it is not a complete expression catalog. Consult the public
[Calculations Reference](https://docs.fulcrumapp.com/docs/calculations-reference)
for expression functions and the
[Data Events Reference](https://docs.fulcrumapp.com/docs/data-events-reference)
for event-specific APIs.

## Platform Constraints

- **No server execution** — Data events run on-device. Ordinary script state is
  ephemeral; `STORAGE()` is the explicit device-persistent exception and must
  use scoped keys with lifecycle cleanup.
- **No module imports** — No `require()`, no `import`. All code is a single script.
- **Callback-based async, no async/await** — `REQUEST()`, `LOADRECORDS()`, and callback-based `LOADFILE()` work asynchronously. `validate-record`, `validate-repeatable`, and `save-record` cannot perform asynchronous work.
- **Single script per form** — All event handlers share one script. Naming collisions are possible.
- **Mobile offline** — Data events must work offline. `REQUEST()` calls require connectivity and should have a graceful fallback or be limited to workflows that are explicitly online-only.
- **No debugging tools** — No console, no breakpoints in production. Test in the web builder's preview mode.
- **CORS applies to REQUEST()** — When using `REQUEST()` from the web browser, the target API must support CORS or the request will fail. Mobile is not affected (no browser CORS restrictions on-device). If the target API doesn't support CORS, you need a middleware proxy (n8n, AWS Lambda, Google Apps Script, etc.) between Fulcrum and the API.

## Completion Criteria

- [ ] Every authored, modified, or reviewed script has a performance evaluation with workload assumptions, advice, and explicit unmeasured risks
- [ ] Field-change logic listens on `ON('change', 'field', ...)` rather than treating `edit-record` as a change event, and any rule that must also hold when a record opens is applied from `new-record` and `edit-record` as well
- [ ] All field data names are verified against the live form — wrong names can fail silently
- [ ] `LOADRECORDS()` and `REQUEST()` are treated as asynchronous callback APIs
- [ ] No hardcoded IDs — all resources discovered at runtime
- [ ] No credentials in client code, Reference Files, URLs, or local storage; credential-dependent integrations use authorized server-side mediation
- [ ] Data events do not implement security controls (use platform permissions)
- [ ] Offline behavior is considered — `REQUEST()` calls have a fallback or an explicit online-only workflow
- [ ] Script is organized and readable — functions are named, concerns are grouped
- [ ] Any CDN library references use locked version numbers — no `latest` or unversioned URLs
- [ ] If using `LOADRECORDS()` or `LOADFILE()` — eligibility and organization access verified against current sources; unresolved dependencies are not presented as available
- [ ] If using REQUEST() on web — confirmed target API supports CORS or middleware proxy is in place
- [ ] Location-dependent logic checks usable coordinates, handles an existing location when appropriate, and considers absent/repeated later events and explicit programmatic updates
- [ ] Bulk field operations use `FIELD_NAMES()` rather than hardcoded field name arrays
- [ ] Built-in expression functions checked before writing custom logic that might duplicate them
- [ ] When App MCP is available, current functions were checked with `fulcrum_expressions_data_events_reference` or the relevant expression knowledge tool
- [ ] The form's existing `script` was fetched and preserved before `fulcrum_forms_update`

## References

- [Fulcrum data events reference](https://docs.fulcrumapp.com/docs/data-events-reference)
- [Fulcrum `LOADFILE()` reference](https://docs.fulcrumapp.com/docs/data-events-loadfile)
- [Fulcrum `REQUEST()` reference](https://docs.fulcrumapp.com/docs/data-events-request)
- [Fulcrum `STORAGE()` reference](https://docs.fulcrumapp.com/docs/data-events-storage)
- [Runnable example index](examples/README.md)
- [Example catalog by pattern](resources/data-event-examples.md)
- [Offline runtime fallback](resources/data-events-runtime-api.md)
- [Agent Skills specification](https://agentskills.io/specification)
