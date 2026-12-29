import test from 'node:test';
import assert from 'node:assert/strict';
import { fit, project, tilesFor, zoomBy } from '../src/tiles.js';

test('the map shows every pin and asks only for the tiles on screen', () => {
  assert.deepEqual(project({ lat: 0, lon: 0 }, 0), { x: 128, y: 128 });
  const points = [{ lat: 51.5, lon: -0.14 }, { lat: 51.52, lon: -0.08 }];
  const view = fit(points, 375, 600);
  for (const p of points.map((point) => project(point, view.zoom))) {
    assert.ok(Math.abs(p.x - view.x) <= 375 / 2 && Math.abs(p.y - view.y) <= 600 / 2);
  }
  assert.equal(fit([points[0]], 375, 600).zoom, 16);
  const widest = Math.abs(project(points[0], view.zoom).x - project(points[1], view.zoom).x);
  assert.ok(Math.abs(widest - (375 - 60)) < 1, 'the points should use the whole width');
  const tiles = tilesFor(view, 375, 600);
  assert.ok(tiles.length >= 4 && tiles.length <= 24, String(tiles.length));
  assert.ok(tiles.every((tile) => tile.size >= 256 && tile.size < 512));
  assert.ok(tiles.every((tile) => /^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/.test(tile.url)));
  assert.equal(zoomBy(view, 1).x, view.x * 2);
  assert.equal(zoomBy({ zoom: 18, x: 1, y: 1 }, 1).zoom, 18);
});
