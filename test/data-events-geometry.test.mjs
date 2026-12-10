import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const root = new URL('../plugins/fulcrum-ai-toolkit/skills/fulcrum-data-events/', import.meta.url);
const read = (file) => fs.readFileSync(new URL(file, root), 'utf8');
const example = read('examples/geometry-trigger-guard.js');

function setup() {
  const handlers = new Map();
  const output = [];
  let coordinates = [];
  const context = vm.createContext({
    ON: (event, handler) => {
      assert.equal(handlers.has(event), false, `duplicate handler: ${event}`);
      handlers.set(event, handler);
    },
    LATITUDE: () => coordinates[0],
    LONGITUDE: () => coordinates[1],
    INSPECT: (value) => output.push(value)
  });
  vm.runInContext(example, context);
  return {
    output,
    setCoordinates: (latitude, longitude) => { coordinates = [latitude, longitude]; },
    fire: (event) => {
      assert.ok(handlers.has(event), `missing handler: ${event}`);
      handlers.get(event)();
    },
    context
  };
}

test('geometry guidance covers initial, missing, repeated and programmatic updates', () => {
  for (const file of ['SKILL.md', 'resources/data-events-runtime-api.md']) {
    const text = read(file).replace(/\s+/g, ' ');
    for (const pattern of [
      /may (?:be unavailable|already be present)/,
      /may already be present/,
      /unverified/,
      /later event (?:is not guaranteed|will occur)/,
      /repeated side effects/,
      /`SETLOCATION\(\)` and `SETGEOMETRY\(\)` do not fire `change-geometry`/,
      /explicitly.*programmatic updates/,
      /Task LocationField-specific triggers remain unverified/
    ]) {
      assert.match(text, pattern, `${file} must cover ${pattern}`);
    }
    assert.doesNotMatch(text, /A new record has no location until|Events that have geometry available/);
  }
});

test('point guard reports missing or invalid coordinates and accepts zero and boundaries', () => {
  const app = setup();
  for (const [latitude, longitude] of [
    [null, null], [undefined, undefined], ['', ''], ['0', '0'],
    [NaN, 0], [0, Infinity], [-Infinity, 0],
    [91, 0], [-91, 0], [0, 181], [0, -181], [0, null], [null, 0]
  ]) {
    app.setCoordinates(latitude, longitude);
    app.fire('new-record');
    assert.match(app.output.at(-1), /No usable record point coordinates/);
  }
  for (const [latitude, longitude] of [[0, 0], [0, 12], [12, 0], [-90, -180], [90, 180]]) {
    app.setCoordinates(latitude, longitude);
    app.fire('new-record');
    assert.equal(app.output.at(-1).latitude, latitude);
    assert.equal(app.output.at(-1).longitude, longitude);
  }
});

test('example handles existing and later locations without requiring a future event', () => {
  const app = setup();
  app.setCoordinates(10, 20);
  app.fire('new-record');
  assert.equal(app.output.length, 1);
  assert.equal(app.output[0].latitude, 10);
  app.fire('edit-record');
  app.setCoordinates(30, 40);
  app.fire('change-geometry');
  app.fire('change-geometry');
  assert.equal(app.output.length, 4);
  assert.equal(app.output.at(-1).latitude, 30);
  app.setCoordinates(null, null);
  app.fire('change-geometry');
  assert.match(app.output.at(-1), /No usable record point coordinates/);

  // A programmatic caller can supply known coordinates without a geometry event.
  app.context.inspectPointCoordinates(0, 50);
  assert.equal(app.output.at(-1).latitude, 0);
  assert.equal(app.output.at(-1).longitude, 50);
});
