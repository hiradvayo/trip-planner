// The arithmetic for a small map made of OpenStreetMap's square images ("tiles").
export const TILE = 256;
export const MIN_ZOOM = 2;
export const MAX_ZOOM = 18;

// Position in pixels on the whole world map at a zoom level.
export function project({ lat, lon }, zoom) {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((Math.max(-85, Math.min(85, lat)) * Math.PI) / 180);
  return { x: ((lon + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

// The closest view that still shows every point. The zoom can be between whole levels.
export function fit(points, width, height, pad = 30) {
  const at = points.map((p) => project(p, 0));
  const xs = at.map((p) => p.x);
  const ys = at.map((p) => p.y);
  const spanX = Math.max(...xs) - Math.min(...xs);
  const spanY = Math.max(...ys) - Math.min(...ys);
  const room = Math.min((width - pad * 2) / (spanX || 1e-9), (height - pad * 2) / (spanY || 1e-9));
  const zoom = Math.max(MIN_ZOOM, Math.min(16, Math.log2(Math.max(room, 1e-9))));
  const scale = 2 ** zoom;
  return { zoom, x: ((Math.max(...xs) + Math.min(...xs)) / 2) * scale, y: ((Math.max(...ys) + Math.min(...ys)) / 2) * scale };
}

export function zoomBy(view, step) {
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, view.zoom + step));
  const scale = 2 ** (zoom - view.zoom);
  return { zoom, x: view.x * scale, y: view.y * scale };
}

// The tiles needed to cover the screen, where each one goes and how big to draw it.
export function tilesFor({ zoom, x, y }, width, height) {
  const level = Math.floor(zoom);
  const size = TILE * 2 ** (zoom - level);
  const left = x - width / 2;
  const top = y - height / 2;
  const count = 2 ** level;
  const tiles = [];
  for (let col = Math.floor(left / size); col * size < left + width; col++) {
    for (let row = Math.floor(top / size); row * size < top + height; row++) {
      if (row < 0 || row >= count) continue;
      tiles.push({
        key: `${level}/${col}/${row}`, url: `https://tile.openstreetmap.org/${level}/${((col % count) + count) % count}/${row}.png`,
        left: col * size - left, top: row * size - top, size,
      });
    }
  }
  return tiles;
}
