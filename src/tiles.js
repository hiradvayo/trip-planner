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

// The closest view that still shows every point.
export function fit(points, width, height, pad = 48) {
  for (let zoom = 16; zoom >= MIN_ZOOM; zoom--) {
    const at = points.map((p) => project(p, zoom));
    const xs = at.map((p) => p.x);
    const ys = at.map((p) => p.y);
    if (zoom === MIN_ZOOM || (Math.max(...xs) - Math.min(...xs) <= width - pad * 2 && Math.max(...ys) - Math.min(...ys) <= height - pad * 2)) {
      return { zoom, x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2 };
    }
  }
}

export function zoomBy(view, step) {
  const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, view.zoom + step));
  const scale = 2 ** (zoom - view.zoom);
  return { zoom, x: view.x * scale, y: view.y * scale };
}

// The tiles needed to cover the screen, and where each one goes.
export function tilesFor({ zoom, x, y }, width, height) {
  const left = x - width / 2;
  const top = y - height / 2;
  const count = 2 ** zoom;
  const tiles = [];
  for (let col = Math.floor(left / TILE); col * TILE < left + width; col++) {
    for (let row = Math.floor(top / TILE); row * TILE < top + height; row++) {
      if (row < 0 || row >= count) continue;
      tiles.push({ key: `${zoom}/${col}/${row}`, url: `https://tile.openstreetmap.org/${zoom}/${((col % count) + count) % count}/${row}.png`, left: col * TILE - left, top: row * TILE - top });
    }
  }
  return tiles;
}
