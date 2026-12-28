// One hand-drawn glyph per power, on a 24 grid.
const P = {
  undertow: 'M12 3v9m-3-3 3 3 3-3M3 14c3-3 5 3 9 0s6 3 9 0M5 19c2-2 4 2 7 0s5 2 7 0', slipstream: 'M3 8h11c4 0 4-5 1-5M3 12h16M3 16h9c4 0 4 5 1 5', maelstrom: 'M12 12c1-2 4-1 4 2s-5 5-8 2-2-9 4-10 10 4 9 9M3 6l3 2',
  comet: 'M14 10a5 5 0 1 0 0 .1M13 7l8-5M17 10l4-3M10 5l5-3', leap: 'M12 21V6m-5 5 5-6 5 6M5 21h14', furnace: 'M6 3v6m0 0-2-2m2 2 2-2M13 2v9m0 0-2-2m2 2 2-2M19 4v5m0 0-2-2m2 2 2-2M3 20c2-5 4 0 6-4 2 5 4-1 6 1s4-2 6 3z',
  swarm: 'M7 7C3 3 2 9 7 9c5 0 4-6 0-2zM17 9c-4-4-5 2 0 2s4-6 0-2zM11 18c-4-4-5 2 0 2s4-6 0-2z', wings: 'M12 6v13M12 9C8 2 2 4 3 9s5 6 9 5M12 9c4-7 10-5 9 0s-5 6-9 5', whitenight: 'M12 8a4 4 0 1 0 .1 0M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2',
  faultline: 'M2 20 6 9l3 11 4-15 4 15 2-7 3 7z', bulwark: 'M12 2 4 5v7c0 5 4 8 8 10 4-2 8-5 8-10V5zM12 7v9M8 11h8', upheaval: 'M12 2 8 14h8zM5 9l-3 9h6zM19 9l3 9h-6zM2 22h20',
  afterimage: 'M4 20 20 4M20 4l-5 1M20 4l-1 5M3 14l7-7M14 21l7-7', rewind: 'M4 12a8 8 0 1 0 3-6M7 2v5h5M12 8v4l3 2', stasis: 'M6 2h12M6 22h12M7 2c0 6 10 8 10 10s-10 4-10 10M17 2c0 6-10 8-10 10s10 4 10 10',
  lantern: 'M8 9h8v9H8zM9 9a3 3 0 0 1 6 0M12 6V3M7 21h10M13 11l-2 3h2l-1 3', updraft: 'M12 22c-5 0-6-3-2-4s9-1 7-4-10 0-10-4 9-2 8-5-6-2-7-1', landfall: 'M6 11a4 4 0 0 1 1-7 5 5 0 0 1 9 1 3 3 0 0 1 2 6zM11 11l-3 6h4l-2 6M17 13l-2 4h3l-1 4',
  foldbear: 'M4 5l4 2h8l4-2-1 7-3 7H8l-3-7zM9 11h.1M15 11h.1M10 15l2 1.6 2-1.6z', foldheron: 'M2 6l9 7 3-9 1 8 7 2-8 2-5 6-1-8zM11 13l3 3', leviathan: 'M2 12 12 4l10 8-5-1-1 3-2-3-2 3-2-3-2 3-1-3zM4 17l3-1 1 2 2-2 2 2 2-2 2 2 1-2 3 1-8 5z',
};
export function icon(k) { const n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'ic'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', P[k]); s.append(p); return s; }
