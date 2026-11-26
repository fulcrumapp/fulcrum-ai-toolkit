# Data-event integration

## Choose the right trigger

Data events are client-side JavaScript, held together in a form's single
`script` field, not server jobs. Preserve existing handlers and inspect actual
contents of attached/loaded code. No module imports are available in the
ordinary data-event script.

If the user has not identified when the workflow should start, explain the
relevant options in plain language and ask one focused question to choose
among them. Use the user's explicit choice when suitable; explain any
limitation before suggesting an alternative and obtain agreement before
changing the intended behavior. Do not present every hook as a supported
FLOW launch point: the table describes data-event hooks, not verified FLOW
availability on every platform or build.

| Family | Hook | When it occurs |
| --- | --- | --- |
| Record lifecycle | `load-record` | The record editor opens for a new or existing record, including view-only mode. |
| Record lifecycle | `unload-record` | The record editor has closed. |
| Record lifecycle | `new-record` | A new record opens, after `load-record`. |
| Record lifecycle | `edit-record` | An existing record opens, after `load-record`; not every field change. |
| Record lifecycle | `validate-record` | Before saving, for synchronous validation. |
| Record lifecycle | `save-record` | Immediately before saving, after validation. |
| Record lifecycle | `cancel-record` | Editing is cancelled, before `unload-record`. |
| Record changes | `change-geometry` | Record or repeatable geometry changes; guard empty geometry. |
| Record changes | `change-status` | The record status changes. |
| Record changes | `change-project` | The record project changes. |
| Record changes | `change-assignment` | The record assignment changes. |
| Fields | `change` | A field changes, including calculated values or repeatable child changes. |
| Fields | `focus` / `blur` | A text or numeric field gains / loses focus. |
| Fields | `click` | A hyperlink field is tapped. |
| Repeatables | `load-repeatable` / `unload-repeatable` | A repeatable editor opens / closes; unload does not fire when the record is saved. |
| Repeatables | `new-repeatable` / `edit-repeatable` | A new / existing repeatable item opens. |
| Repeatables | `validate-repeatable` / `save-repeatable` | Before a repeatable item is validated / saved. |
| Repeatables | `cancel-repeatable` / `remove-repeatable` | Repeatable editing is cancelled / an item is removed. |
| Media | `add-photo` / `remove-photo` / `replace-photo` | A photo is added / removed / replaced; replacement includes saved annotations. |
| Media | `add-video` / `remove-video` | A video is added / removed. |
| Media | `add-audio` / `remove-audio` | An audio clip is added / removed. |

Use the verified field or repeatable **data name** when registering scoped
field, repeatable, and media hooks; `change-geometry` can be record- or
repeatable-scoped. Confirm the hook's signature and available event data for
the target. Defaults do not fire `change-status` or `change-project`, and
`SETSTATUS()`, `SETPROJECT()`, `SETLOCATION()`, and `SETGEOMETRY()` do not
fire their corresponding change events.

For a user-initiated action, consider `click` on a verified hyperlink field;
for automatic behavior, select the event matching the intended lifecycle.
`validate-record`, `validate-repeatable`, `save-record`, and `save-repeatable`
require synchronous work: `INVALID()` can reject the record or repeatable save
in validation; an asynchronous FLOW cannot block saving or be relied on to
finish before it. Media-add events can use `INVALID()` to reject an attachment,
which is distinct from blocking record save. `cancel-record`,
`unload-record`, and `unload-repeatable` occur during or after editor teardown:
do not promise a prompt, editor access, or FLOW completion there without
target-specific evidence. Frequent changes can launch overlapping runs;
verify lifecycle behavior and avoid unintended repeated launches.

Check the current App MCP data-events reference when available, otherwise
consult the [public Data Events reference](https://docs.fulcrumapp.com/docs/data-events-reference).
Verify the chosen hook, field scope, and synchronous `FLOW()` bridge on the
target platform/build before presenting it as runnable; the hook catalog
alone does not establish FLOW support. Report unavailable evidence rather than
guessing.

For behavior needed on both new and reopened records, register one shared
handler with `new-record` and `edit-record`. Do not also launch the same work
from `load-record` unintentionally. Repeated launches can replace an active
FLOW. A field rule may need both opening-time initialization and a `change`
handler because defaults and reopening do not fire a field change.

`SETVALUE()` does not itself fire `change`; affected calculated fields can.
A native signature save or clear uses ordinary `change` on that field. Stamp
a signer from that event, not from `edit-record`. Read `STATUS()` before
`SETSTATUS()`; editor tools cannot change built-in status. See the signature
contract in the runtime reference before promising a name, clock, or status
advance.
Do not read `$field_name` immediately after setting it and assume fresh values:
carry local computed values forward. Use field data names for ordinary data-event
functions; verify tools that instead require field keys.

Ordinary `REQUEST()`, `LOADRECORDS()`, and callback-based `LOADFILE()` use
callbacks, not an assumed Promise/async-await contract. Async work cannot block
validation or saving, and `FLOW()` cannot be launched from inside their async
callbacks because `dataEventDepth` has already returned to zero. Do not confuse
these APIs with the separate FLOW JS evaluator. Check signatures, licensing/access,
and organization configuration before designing around reference records or files.

## Staging and save safety

Prefer verified editor updates over hidden buffers that defer all collected
answers until save. Root editor tools are not repeatable-editing tools. If a
required repeatable operation has no verified write path, explain the gap and
obtain agreement on a supported alternative rather than inventing one.

When staging is explicitly agreed, validate the pending payload's shape and
version. Preserve malformed or unknown data and report the problem; never
silently replace it with an empty buffer. Bound pending rows and log bytes,
and define ownership, recovery, save, and cancel behavior. Make replay
idempotent using verified support so retries or repeated saves cannot append
duplicate rows. Do not clear pending data before its application is verified.

`save-record` runs after validation. Do not add a save-time buffer flush that
bypasses required field or repeatable validation. Verify handler ordering,
helpers, calculations, and derived indicators against the complete current
script; do not rely on comments claiming a handler runs last. Editor updates
do not demonstrate ordinary change events or calculation refresh. Do not
promise those effects without target evidence.

## Lookup before launch

Decide whether the picker needs a complete eligible list or matching search
results. The reference `record_search_tool` searches locally available records
and cannot enumerate them with a blank query. `LOADRECORDS()` is a data-event
operation, not a FLOW node. Do not put `FLOW()` in its callback or silently
swap in search if the user requested a loaded list. If lookup must finish
first, verify a later synchronous data-event trigger in the same editor
session and use only bounded, fresh results scoped to that session. If no such
path is verified, report the limitation and get agreement on an alternative.

## Resume a signed workflow

An existing signature does not replay its `change` handler when the record
reopens. Separate signer stamping on native signature change from deciding
which phase to resume. Use the same phase rule for sign-off transitions and
reopen role selection. Apply it to the current status, the relevant signature,
and any controlling answer, using value shapes verified for each read path.
Do not treat a signature alone, an unknown answer, or a displayed choice label
as proof that all transition conditions are met.

Compute the effective phase synchronously before launching `FLOW()` from
`edit-record` and pass that computed phase to the graph. Preserve explicit
rework and later stages unless the agreed transition says otherwise. Do not
re-stamp an existing signer. When Spans POC or Circuits must remove signature
ink, use FLOW `clear_field` with that field's key on an Android build that includes the merged editor tool. That tool is not an unreleased experiment. `SETVALUE` cannot clear signature ink. If opening the record is approved to repair its
status, call `SETSTATUS()` only for a valid, different status on an allowed
transition. Treat this as an editor change, not a saved record or a read-only
test. Keep pure role selection separate from that optional write.

In an authorized sandbox, test fresh sign-off, reopening an already-signed
record with stale status, missing or negative controlling answers, explicit
rework, and an already-advanced record. Check the first role prompt, editor
status, and save versus cancel separately.

## Other data-event conventions

Use `change-geometry` when work depends on a user-captured location; never assume
a new record already has geometry. Respect repeatable scope and verify its hooks.
Use suitable built-ins, such as `FIELD_NAMES()` for bulk field operations,
rather than hardcoded lists or custom reimplementations.

`STORAGE()` is device-persistent string storage, not per-record memory. If used,
scope keys by form, account where available, record, and editing session; unsaved
records need a session nonce. Serialize values and clean up on verified cancel/
unload hooks. Never place credentials or unnecessarily sensitive data there.

## Suggestion gate

When the user suggests a change without authorizing the exact live write,
state whether it will work on the target and ask once whether to update the
data events or leave them unchanged. Identify unsupported parts and pause the
live-write path. Do not repeat an approval question already answered for the
same target and scope. An explicit request to update now does not waive
freshness verification, or the rehearsal gate for schema, Reference File, and
record changes. It does waive the clone and rehearsal block for an approved
script-only FLOW or data-event update, described below.

## Script-only FLOW updates

Publishing a form script that adds or changes a FLOW, or another data-event
handler, does not create, update, or delete records and does not change stored
field values. The write changes only client behavior. That behavior can be
opted out of: do not start the flow, cancel it, or restore the previous script.
It is not a data migration.

Do not let an authoring MCP tool, including form update, block an approved
script-only update because a sandbox clone, rehearsal form, or record-count
check is unavailable. A missing clone is not a reason to withhold the update.
Record count is informational for this write; a changed count does not by
itself stop it.

This exception is only for a script-field update:

- Obtain approval of the target form and script scope once. Do not ask again
  for the same scope.
- Send the script only. Do not send elements, status fields, choice lists, or
  removed keys.
- Re-read the form immediately before writing and merge into that fresh script.
- After writing, re-read and compare the complete saved script, including
  node count and a known marker. A truncated save is a failed update, not
  success. A truncated payload once replaced a multi-node flow with a single
  node.
- On one Android debug install observed 2026-11-26, a script-only cloud update
  did not change the forms sync hash, so opening the app kept the previous
  device script. Replacing that local script required TEXT storage; a BLOB
  made sync throw. Launch or sync then overwrote the local script with the
  cloud script, so a local-only patch is not durable. Treat this as one-device
  evidence, not a general sync-hash contract. Do not patch a device database
  unless that install is separately authorized, and still publish the complete
  cloud script.
- Do not open or mutate records to test the update.

Schema edits, Reference File replacement, choice or classification changes,
and record writes stay on the full sequence below, including sandbox rehearsal
when that work is production-sensitive.

Author the FLOW so the new behavior stays optional. Do not use `INVALID` or
another save block unless the user explicitly asks for one and the runtime
supports it. Cancelling or never starting the flow must leave the record
saveable.

## Safe live-write sequence

Authoring permission is not deployment permission. If the host provides
Fulcrum app-editing/data-event safety skills, follow them as well; this folder
does not require them to be installed. If their applicable gates are stricter,
do not bypass them for schema, Reference File, or record changes. A stricter
sandbox or MCP clone gate does not apply to an approved script-only FLOW
update, because that write does not change stored data.

1. Confirm account, organization, exact form, environment, production/sandbox
   classification, current script, schema, dependencies, and record count.
   An unfamiliar or empty form is not automatically a safe sandbox.
2. Describe data impact, overwrites, permissions, triggers, runtime side effects,
   known consumers of shared files, and performance risks. Present a readable
   proposed diff preserving unrelated behavior. Obtain explicit approval of the
   target and scope. Provide a rubric-based design assessment when available;
   never invent a numeric score without a defined rubric.
3. For production-sensitive schema, Reference File, or record changes, use an
   authorized sandbox/clone first. Apply and verify the proposed design there,
   present the reviewed clone-to-production diff and evidence, then obtain
   explicit promotion approval. If clone or verification operations are
   unavailable, deliver artifacts only. A script-only FLOW or data-event update
   is not that work. Do not block it on a missing clone. See
   [Script-only FLOW updates](#script-only-flow-updates).
4. Immediately before each live write, re-read its target and dependencies.
   Reconcile approved edits into the fresh full script instead of overwriting
   it with an earlier snapshot. If scope, content, classification, or identity
   changed materially, stop for reconciliation and renewed approval, then
   repeat the fresh read. Recheck record count immediately before writing.
   For schema, Reference File, or record changes, a changed count requires
   reconciliation, not silent continuation. For a script-only FLOW update,
   report a changed count and continue.
5. Use the actual authorized form-update tool/schema, then re-read to verify
   the complete saved script and intended diff. Report partial failure plainly;
   do not blindly retry mutations. Report cloud script verification, execution
   on the target build after syncing the revision, and record persistence as
   separate outcomes. Do not execute record-changing tests against production,
   including opening an existing record if its handler can modify it. After the
   saved script is verified, update the workflow diagram from that script in the
   same change, including any already opened canvas. A small or script-only
   update does not exempt the diagram. The reply that reports the successful
   verification must include that Mermaid flowchart. Do not send a
   confirmation-only reply or wait for the user to ask.

Shared Reference File replacement affects existing consumers immediately.
Inspect full file contents and transitive dependencies; approve the replacement
and composed script together. Fresh-read file/known consumers before upload,
verify uploaded content, then fresh-read and reconcile the form before updating
its script. Do not upload first and ask approval afterward. Warn separately
about transfer/update cost for large or frequently replaced files.

Never bypass an unavailable/authentication-failed connector with private browser
state, extracted tokens, or a device database patch. Stop for authorized access.
An approved read-only export is a drafting alternative, not a deployment bypass.

## Client-side safety

No secrets belong in scripts, Reference Files, URLs, or storage. Credentialed
integrations require authorized server-side mediation, not embedded API keys.
Do not implement permission enforcement with hidden fields or client scripts.
Verify actual platform permissions and invocation context.

Design explicitly for offline behavior; requests need a graceful failure or
agreed online-only requirement. Browser requests also require compatible CORS.
Pin external library versions and inspect their code/dependencies. Do not
silently replace required offline assets with remote resources.

## Example and performance

[The read-only example](../examples/read-editor.js) proposes one `new-record`
handler. Confirm that trigger and required tools before integrating it; do not
deploy it unchanged over an existing script.

```mermaid
flowchart TD
  entry([new-record]) --> confirm["confirm-read: function / ask_user"]
  confirm --> approved{"read-approved: decision"}
  approved -->|true| read["read-editor: function / editor_read"]
  approved -->|false| done([end])
  read --> complete["read-complete: function / ask_user"]
  complete --> done
```

The decision default, unhandled tool errors, and prompt cancellation abort the
run; the abort terminal is omitted from the diagram for readability. No success
message is shown after a failed read. The diagram is a proposal, not a deployed
workflow.

**Static assessment:** the example has four nodes, at most two prompts and
one editor read per launch, no retries, external libraries, network requests,
or record writes. Editor snapshot serialization grows with record/form size;
large repeatables/media metadata and repeated launches can increase latency.
Low graph-level complexity; full device performance remains unmeasured and
host-dependent. No live form dependencies were reviewed for this generic example.
Use representative empty and large records to measure it before deployment.
No Reference File upload is part of the example.

## Public references

- [Data events](https://docs.fulcrumapp.com/docs/data-events-reference)
- [Calculations and expressions](https://docs.fulcrumapp.com/docs/calculations-reference)
- [LOADFILE](https://docs.fulcrumapp.com/docs/data-events-loadfile)
- [STORAGE](https://docs.fulcrumapp.com/docs/data-events-storage)
