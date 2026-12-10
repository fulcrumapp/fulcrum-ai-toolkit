// Source: https://docs.fulcrumapp.com/docs/data-events-reference
// Source: https://docs.fulcrumapp.com/docs/intelligently-updating-record-locations
// Source: https://docs.fulcrumapp.com/docs/calculations-ref-latitude
// Source: https://docs.fulcrumapp.com/docs/calculations-ref-longitude
// Purpose: guard initial and later record point coordinates.
// Geometry may already be present at new-record, or may be unavailable.
// Creation-path/device timing is unverified; a later event is not guaranteed.

// AVOID: requesting weather only on new-record without checking coordinates.
// Register only the guarded example below, not an unsafe comparison handler.

function inspectRecordPoint() {
  inspectPointCoordinates(LATITUDE(), LONGITUDE());
}

function inspectPointCoordinates(latitude, longitude) {
  // LATITUDE()/LONGITUDE() apply to Point geometry, not lines or polygons.
  if (typeof latitude !== 'number' || !isFinite(latitude) ||
      typeof longitude !== 'number' || !isFinite(longitude) ||
      latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    INSPECT('No usable record point coordinates; capture a location or retry explicitly.');
    return;
  }

  // Diagnostic only: zero is valid, and repeated events can repeat this output.
  INSPECT({ latitude: latitude, longitude: longitude });
}

ON('new-record', inspectRecordPoint);
// This diagnostic example also inspects the existing location when reopening.
// Remove this registration if the workflow should not process reopened records.
ON('edit-record', inspectRecordPoint);
ON('change-geometry', inspectRecordPoint);

// SETLOCATION()/SETGEOMETRY() do not fire change-geometry. After a setter,
// explicitly call inspectPointCoordinates(newLatitude, newLongitude) for a
// known Point update; do not assume an immediate reread reflects the update.
// Task LocationField values are separate; their specific triggers are unverified.
// Before replacing INSPECT with a request or other side effect, define missing-
// location prompts/retries and deduplicate/coalesce repeated work as appropriate.
// Requests also need offline/error handling and protection from stale responses.
