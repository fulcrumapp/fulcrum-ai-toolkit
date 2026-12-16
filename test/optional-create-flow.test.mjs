import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillDir = path.join(root, 'optional-skills/create-flow');
const require = createRequire(new URL('../tools/format-validator/package.json', import.meta.url));
const YAML = require('yaml');

test('optional create-flow requires explicit invocation and retains its companion files', () => {
  const text = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  assert.ok(frontmatter);
  const metadata = YAML.parse(frontmatter[1]);
  assert.equal(metadata.name, 'create-flow');
  assert.match(metadata.metadata.version, /^\d+\.\d+\.\d+$/);
  assert.equal(metadata['disable-model-invocation'], true);
  assert.equal(
    YAML.parse(fs.readFileSync(path.join(skillDir, 'agents/openai.yaml'), 'utf8'))
      .policy.allow_implicit_invocation,
    false
  );
  assert.match(text, /This is experimental, do not use unless you are completely sure what you doing/);
  assert.match(text, /only when the user explicitly requests `create-flow`/);

  for (const relativePath of [
    'README.md',
    'resources/runtime-contract.md',
    'resources/data-events.md',
    'examples/read-editor.js'
  ]) {
    assert.ok(fs.existsSync(path.join(skillDir, relativePath)), relativePath);
  }
  assert.equal(fs.existsSync(path.join(skillDir, 'examples/signature-stamp.js')), false);
  assert.equal(fs.existsSync(path.join(root, 'plugins/fulcrum-ai-toolkit/skills/create-flow')), false);
});

test('optional skill relative file links remain within the skill and resolve', () => {
  for (const relativePath of ['SKILL.md', 'README.md', 'resources/runtime-contract.md', 'resources/data-events.md']) {
    const file = path.join(skillDir, relativePath);
    const text = fs.readFileSync(file, 'utf8');
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const target = match[1].split('#')[0];
      if (!target || /^[a-z]+:\/\//i.test(target)) continue;
      const resolved = path.resolve(path.dirname(file), target);
      assert.ok(resolved.startsWith(`${skillDir}${path.sep}`), `${relativePath}: ${target}`);
      assert.ok(fs.existsSync(resolved), `${relativePath}: ${target}`);
    }
  }
});

test('hook selection guidance covers event families without promising unsupported FLOW launches', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const guide = fs.readFileSync(path.join(skillDir, 'resources/data-events.md'), 'utf8');
  assert.match(skill, /If the start event is unclear[\s\S]*hook selection guide/);
  assert.match(guide, /explain the\s+relevant options in plain language and ask one focused question/);
  assert.match(guide, /Do not present every hook as a supported\s+FLOW launch point/);
  assert.match(guide, /an asynchronous FLOW cannot block saving or be relied on to\s+finish before it/);
  assert.match(guide, /do not promise a prompt, editor access, or FLOW completion/);
  assert.match(guide, /Verify the chosen hook, field scope, and synchronous `FLOW\(\)` bridge/);
  for (const hook of [
    'load-record', 'unload-record', 'new-record', 'edit-record', 'validate-record',
    'save-record', 'cancel-record', 'change-geometry', 'change-status', 'change-project',
    'change-assignment', 'change', 'focus', 'blur', 'click', 'load-repeatable',
    'unload-repeatable', 'new-repeatable', 'edit-repeatable', 'validate-repeatable',
    'save-repeatable', 'cancel-repeatable', 'remove-repeatable', 'add-photo',
    'remove-photo', 'replace-photo', 'add-video', 'remove-video', 'add-audio',
    'remove-audio'
  ]) {
    assert.ok(guide.includes(`\`${hook}\``), `Missing hook: ${hook}`);
  }
});

test('FLOW guidance favors early updates without promising durability and enforces the node limit', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  assert.match(skill, /updating each\s+verified field as soon as its answer is validated/);
  assert.match(skill, /not a saved record and may not survive an app crash/);
  assert.match(skill, /Never add a save, saved-record write, or persistent storage/);
  assert.match(skill, /Count all nodes in the actual serialized graph, including every branch/);
  assert.match(skill, /at or below 50 nodes/);
  assert.match(skill, /do not omit required behavior or split into separate FLOWs while assuming they\s+share state or run sequentially/);
  assert.match(skill, /After a successful verification, the user-facing reply must always include that\s+Mermaid flowchart/);
  assert.match(skill, /do not wait for the user to ask/);
});

test('FLOW authoring rejects hidden complexity and lossy answer interpretation', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  for (const requirement of [
    /Do not hide a second\s+workflow engine inside large JS nodes/,
    /one source of truth for question definitions and validation rules/,
    /missing keys are errors/,
    /including\s+launch-time state/,
    /confirm ambiguous or consequential interpretations/,
    /Make corrections local to the answer/,
    /keep typed\s+fallback for the run unless the user chooses/,
    /Parse the complete answer, not the first matching token/,
    /Preserve signs,\s+decimals, and units/,
    /conflicting choice matches, negated answers, multiple\s+numbers/,
    /`-5` must not become\s+`5`/,
    /"sand or clay" must not silently select the first choice/,
    /Force the closest\s+legal value only when the user explicitly asks/,
    /still keep the\s+raw transcript/,
    /Do not put an example code, a sample pair, or a format phrase/,
    /value slash chroma/,
    /Prefer a deterministic parse of the heard remainder/,
    /Do not take the first letter of every word/,
    /do not split a phrase on "or"/,
    /why are" is a mishearing/,
    /Do not add\s+mishearings or a phonetic alphabet/,
    /Cap the spoken list at three/,
    /say the heard\s+letters and ask again/,
    /Bound interview\/retry loops, pending\s+payloads, and logs/
  ]) {
    assert.match(skill, requirement);
  }
  assert.doesNotMatch(skill, /Bravo Delta to BD/);
});

test('FLOW voice hints and script publish keep legal phrases and the complete script', () => {
  const contract = fs.readFileSync(path.join(skillDir, 'resources/runtime-contract.md'), 'utf8');
  const guide = fs.readFileSync(path.join(skillDir, 'resources/data-events.md'), 'utf8');
  assert.match(contract, /recognition_hints":\["yellowish red","10YR","four over two"\]/);
  assert.doesNotMatch(contract, /yankee romeo/);
  assert.match(contract, /Do not add mishearings or a phonetic alphabet/);
  assert.match(guide, /A truncated payload once replaced a multi-node flow with a single\s+node/);
  assert.match(guide, /Replacing that local script required TEXT storage/);
  assert.match(guide, /a BLOB\s+made sync throw/);
  assert.match(guide, /not a general sync-hash contract/);
});

test('FLOW mutation guidance preserves values and reports uncertain writes honestly', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  for (const requirement of [
    /Skipped, unanswered, and inapplicable questions\s+leave existing values unchanged/,
    /compare a fresh editor read with the\s+expected value/,
    /A read followed by a write is not atomic conflict protection/,
    /smallest necessary batch and\s+its interruption trade-off/,
    /confirmed, failed, and unknown changes separately/,
    /Never claim "nothing was\s+written" without evidence/,
    /Do not clear pending\s+recovery data or automatically replay an uncertain append/,
    /Walk representative answers through parsing, routing, and the exact field\s+patch/
  ]) {
    assert.match(skill, requirement);
  }
});

test('FLOW staging guidance preserves recovery data and validation on save', () => {
  const guide = fs.readFileSync(path.join(skillDir, 'resources/data-events.md'), 'utf8');
  for (const requirement of [
    /Root editor tools are not repeatable-editing tools/,
    /validate the pending payload's shape and\s+version/,
    /Preserve malformed or unknown data and report the problem/,
    /repeated saves cannot append\s+duplicate rows/,
    /Do not clear pending data before its application is verified/,
    /save-time buffer flush that\s+bypasses required field or repeatable validation/,
    /Verify handler ordering,\s+helpers, calculations, and derived indicators/,
    /Editor updates\s+do not demonstrate ordinary change events or calculation refresh/
  ]) {
    assert.match(guide, requirement);
  }
});

test('FLOW guidance rejects an on_error-only incoming edge as unreachable', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(skillDir, 'resources/runtime-contract.md'), 'utf8');
  for (const text of [skill, contract]) {
    assert.match(text, /Do not\s+count `on_error` in that walk/);
    assert.match(text, /entered only through `on_error`[\s\S]{0,40}unreachable/);
    assert.match(text, /Add a normal edge from an already reachable node/);
    assert.match(text, /do not\s+pretend that case runs/);
  }
  assert.match(skill, /Every declared node must be visited/);
  assert.match(contract, /`end` and\s+`abort` are reserved targets, not nodes/);
});

test('FLOW guidance distinguishes graph size from cumulative execution and timeout limits', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  for (const requirement of [
    /a graph under 50 nodes can\s+still exceed a run's node-visit\/step limit by looping/,
    /total execution, JS evaluation, and elapsed-time limits separately/,
    /Estimate cumulative node visits for a complete expected\s+run/,
    /including answers, confirmations, corrections, retries, and additional\s+items/,
    /Bound repeat counts to fit verified budgets/,
    /mark\s+the cause unverified without them/,
    /Do not silently drop questions, bypass\s+limits, or assume a second FLOW can resume the first/,
    /`max_calls` is a per-node budget for the whole run/,
    /The verified engine allows 1–50; omitting it uses 10/,
    /each later model round and each tool call also consumes the same\s+counter/,
    /fails the run with\s+`max_calls_exceeded` and does not follow `on_error`/,
    /estimate = entries for a function or decision node/,
    /estimate plus small headroom,\s+never above 50/,
    /A node on a cycle\s+is entered on every trip, so its `max_calls` must be larger than a one-entry\s+node's budget/,
    /Do not copy the cycle node's number onto nodes outside the\s+cycle/,
    /Raising the budget does not fix an unbounded loop/,
    /offer to\s+raise that node's `max_calls`/,
    /Do not raise it until the offer is accepted/
  ]) {
    assert.match(skill, requirement);
  }
});

test('merged Android FLOW tools are source-verified and not described as experimental', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(skillDir, 'resources/runtime-contract.md'), 'utf8');
  assert.match(skill, /When the target supports `voice_assistant` recognition hints/);
  assert.match(skill, /That tool is not\s+unreleased or experimental/);
  for (const requirement of [
    /merged on the Android\s+default branch `development`/,
    /52613f3042030e1de401eff95d5283cf8a8a2968/,
    /not device-verified evidence/,
    /Do not describe these tools as\s+unreleased or experimental/,
    /`flow-data-event` flag, which defaults off/,
    /`clear_field` takes `\{field_key: "\.\.\."\}`/,
    /rejects attachment\s+clears within a repeatable editor/,
    /`exposeToAgent` is false/,
    /`exit_editor` takes `\{\}`/,
    /without first showing the unsaved-changes dialog/,
    /not proof that the editor closed/,
    /optional `continue_phrase` string/,
    /Omit\s+`input` or pass `\{\}` to use `continue`/,
    /case-insensitively after trimming whitespace/,
    /Other utterances and silence do not resume/,
    /button remains available/,
    /cancellation stops the wait and does not\s+produce a success result/,
    /tool does\s+not issue a spoken prompt/,
    /runtime timeout guarantee/,
    /Device\s+recognition and permission-denial behavior remain unverified/,
    /no node-level empty-tool allowlist has been verified/,
    /nor a read-only instruction proves\s+that tools cannot be called/,
    /A node on a cycle\s+needs a larger `max_calls` than a node entered once/,
    /`recognition_hints` array of nonblank\s+strings/,
    /Omission means no hints; they do not carry over/,
    /Android 13 and later/,
    /recognizer may\s+ignore hints/,
    /typed fallback does not use them/,
    /merged on Android `development` and is distinct/,
    /For Spans POC and Circuits, remove signature ink with the FLOW `clear_field`/,
    /Do not call\s+it on a view-only or disabled signature/
  ]) {
    assert.match(contract, requirement);
  }
});

test('documents Android knowledge search, alert text, and cancelled runs', () => {
  const skill = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8');
  const contract = fs.readFileSync(path.join(skillDir, 'resources/runtime-contract.md'), 'utf8');
  const readme = fs.readFileSync(path.join(skillDir, 'README.md'), 'utf8');
  assert.match(skill, /version: "3\.7\.0"/);
  assert.match(readme, /Version \*\*3\.7\.0\*\*/);
  assert.match(skill, /register `search_form_knowledge`/);
  assert.match(skill, /long `ask_user`\s+alert is not title-truncated/);
  for (const requirement of [
    /`search_form_knowledge` is registered in the record-editor FLOW tool registry\s+only while local retrieval is enabled/,
    /does not accept a form or document\s+selector/,
    /`query` is required/,
    /`limit` is 1 to 20 and defaults to 5/,
    /`min_score` is 0 to\s+1 and defaults to 0\.70/,
    /`timeout_ms` is 2000 to 10000 and defaults to 2000/,
    /bd9945d1fd77091dbe008761f68c6b39056cea5b/,
    /not device-verified evidence/,
    /kind\s+`alert` places `question` in the dialog message, not the title/,
    /96369ac3f0b493ee84c13418c1fe06a1588570a8/,
    /Older builds still put the alert question in the title/,
    /8bd832a1ae3320af4133dd9baad8992a38406428/,
    /cancelled run does\s+not invoke the data-event success or failure handler/
  ]) {
    assert.match(contract, requirement);
  }
});
