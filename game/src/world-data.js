// Saltmarsh Atlas — the island itself: biomes, landmarks, roads and every
// scattered prop, all placed from one fixed seed so the map the player reads
// is always the world the player walks.

export const WORLD = { w: 3600, h: 2600 };

export function mulberry(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The west shore curves like a held breath; everything left of it is sea.
export function shoreX(y) {
  return 430 + Math.sin(y / 420) * 150 + Math.sin(y / 137) * 42;
}
export function isSea(x, y) { return x < shoreX(y); }

// A river runs from the northern snowfield down to the harbour mouth.
export const RIVER = [
  [2050, -40], [1980, 420], [1780, 860], [1560, 1240],
  [1280, 1560], [980, 1830], [700, 2050], [430, 2240],
];
export function riverDist(x, y) {
  let best = 1e9;
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [ax, ay] = RIVER[i], [bx, by] = RIVER[i + 1];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
  }
  return best;
}

export const LANDMARKS = [
  { id: 'harbour',  name: 'Lantern Harbour', x: 760,  y: 1980, icon: '⚓', blurb: 'Fishing boats, gulls, and Mara waiting by the dock.' },
  { id: 'village',  name: 'Bramblewick',     x: 1180, y: 1650, icon: '⌂', blurb: 'A market village of crooked roofs and warm windows.' },
  { id: 'pinewood', name: 'The Pinewood',    x: 1450, y: 950,  icon: '♣', blurb: 'Tall pines where fallen lantern-shards still glow.' },
  { id: 'bridge',   name: 'Heron Bridge',    x: 1620, y: 1330, icon: '≋', blurb: 'A stone bridge where herons fish at dawn.' },
  { id: 'windmill', name: 'Gale Windmill',   x: 2150, y: 1180, icon: '✳', blurb: 'Its sails turn even when the air is still.' },
  { id: 'stones',   name: 'Nine Standing Stones', x: 2500, y: 1750, icon: '♜', blurb: 'Older than the road, older than the harbour.' },
  { id: 'keep',     name: 'Sunspire Keep',   x: 2980, y: 620,  icon: '♞', blurb: 'A hilltop keep watching the eastern dunes.' },
  { id: 'lighthouse', name: 'Beacon Point',  x: 520,  y: 760,  icon: '✦', blurb: 'The great lighthouse. Its lamp has gone dark.' },
  { id: 'dunes',    name: 'The Amber Dunes', x: 3050, y: 1900, icon: '≈', blurb: 'Wind-combed sand and half-buried arches.' },
  { id: 'snow',     name: 'Frostcap Rise',   x: 1900, y: 330,  icon: '❄', blurb: 'Snow in every season; the river is born here.' },
];
export const landmark = (id) => LANDMARKS.find((l) => l.id === id);

// Roads join the landmarks in the order a traveller would actually walk them.
export const ROADS = [
  ['harbour', 'village'], ['village', 'bridge'], ['bridge', 'windmill'],
  ['windmill', 'keep'], ['village', 'pinewood'], ['pinewood', 'bridge'],
  ['bridge', 'stones'], ['stones', 'dunes'], ['village', 'lighthouse'],
  ['pinewood', 'snow'], ['windmill', 'stones'],
];
export function roadPoints(a, b) {
  const A = landmark(a), B = landmark(b);
  const mx = (A.x + B.x) / 2 + Math.sin(A.y / 300) * 90;
  const my = (A.y + B.y) / 2 + Math.cos(B.x / 340) * 80;
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24, u = 1 - t;
    pts.push([u * u * A.x + 2 * u * t * mx + t * t * B.x,
              u * u * A.y + 2 * u * t * my + t * t * B.y]);
  }
  return pts;
}

// Soft biome washes painted under everything else.
export const BIOMES = [
  { x: 1500, y: 1500, r: 1250, c: '#79a95c' },  // heartland meadow
  { x: 1450, y: 900,  r: 640,  c: '#4d7d4a' },  // pinewood floor
  { x: 1950, y: 300,  r: 720,  c: '#dfe9ec' },  // frostcap snow
  { x: 3100, y: 1850, r: 820,  c: '#dfb96f' },  // amber dunes
  { x: 3050, y: 650,  r: 620,  c: '#a8a06b' },  // dry keep hills
  { x: 850,  y: 1900, r: 560,  c: '#8fb573' },  // harbour green
  { x: 2400, y: 1500, r: 700,  c: '#8cae62' },  // eastern pasture
  { x: 650,  y: 800,  r: 520,  c: '#93b06a' },  // beacon headland
];

function scatter(rng, count, accept) {
  const out = [];
  let guard = count * 40;
  while (out.length < count && guard-- > 0) {
    const x = 80 + rng() * (WORLD.w - 160);
    const y = 80 + rng() * (WORLD.h - 160);
    const made = accept(x, y, rng);
    if (made) out.push(made);
  }
  return out;
}
const clearOfWater = (x, y) => !isSea(x, y) && riverDist(x, y) > 70;
const clearOfPlaces = (x, y, pad = 150) =>
  LANDMARKS.every((l) => Math.hypot(x - l.x, y - l.y) > pad);

export function buildProps() {
  const rng = mulberry(20261224);
  const pines = scatter(rng, 430, (x, y, r) => {
    const inWood = Math.hypot(x - 1450, y - 950) < 620;
    const inSnow = y < 620 && x > 1300 && x < 2600;
    if (!inWood && !inSnow && r() > 0.16) return null;
    if (!clearOfWater(x, y) || !clearOfPlaces(x, y, 110)) return null;
    return { x, y, s: 0.8 + r() * 0.9, snow: inSnow, hue: r() };
  });
  const oaks = scatter(rng, 240, (x, y, r) => {
    if (x > 2600 && y > 1200) return null;               // not in the dunes
    if (y < 560 && x > 1300) return null;                // not on the snow
    if (!clearOfWater(x, y) || !clearOfPlaces(x, y, 120)) return null;
    return { x, y, s: 0.75 + r() * 0.85, hue: r() };
  });
  const rocks = scatter(rng, 170, (x, y, r) =>
    clearOfWater(x, y) && clearOfPlaces(x, y, 90)
      ? { x, y, s: 0.5 + r() * 1.3, a: r() * Math.PI } : null);
  const flowers = scatter(rng, 520, (x, y, r) =>
    clearOfWater(x, y) && y > 620 && !(x > 2650 && y > 1250)
      ? { x, y, c: ['#f6d365', '#f2a7c3', '#ffffff', '#c3a6e8'][Math.floor(r() * 4)] } : null);
  const grass = scatter(rng, 700, (x, y, r) =>
    clearOfWater(x, y) && y > 560 && !(x > 2650 && y > 1250)
      ? { x, y, a: r() * Math.PI } : null);
  const cacti = scatter(rng, 60, (x, y, r) =>
    x > 2620 && y > 1250 && clearOfPlaces(x, y, 130)
      ? { x, y, s: 0.7 + r() * 0.7 } : null);
  const shells = scatter(rng, 90, (x, y, r) =>
    Math.abs(x - shoreX(y)) < 60 ? { x, y, a: r() * Math.PI } : null);

  // Village and harbour houses ring their squares; roofs cycle warm colours.
  const houses = [];
  const roofTones = ['#b5523c', '#c96f3f', '#8a5a44', '#a8433a', '#7d6a8a'];
  const ring = (cx, cy, n, rad) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + rng() * 0.35;
      const x = cx + Math.cos(a) * rad * (0.8 + rng() * 0.45);
      const y = cy + Math.sin(a) * rad * (0.62 + rng() * 0.4);
      if (isSea(x, y) || riverDist(x, y) < 90) continue;
      houses.push({ x, y, w: 64 + rng() * 30, h: 48 + rng() * 22,
                    roof: roofTones[i % roofTones.length], lit: rng() > 0.35 });
    }
  };
  ring(1180, 1650, 15, 215);
  ring(760, 1980, 9, 185);

  const fields = [];
  for (let i = 0; i < 7; i++) {
    fields.push({ x: 880 + rng() * 760, y: 1330 + rng() * 620,
                  w: 170 + rng() * 150, h: 110 + rng() * 90,
                  a: (rng() - 0.5) * 0.5,
                  c: ['#c9b458', '#9dbb63', '#b5a04e', '#7fae5f'][i % 4] });
  }
  return { pines, oaks, rocks, flowers, grass, cacti, shells, houses, fields };
}

// Lantern-shards the quest sends you hunting for, tucked into the pinewood.
export const SHARDS = [
  { x: 1240, y: 820 }, { x: 1520, y: 1060 }, { x: 1680, y: 780 },
  { x: 1330, y: 1120 }, { x: 1620, y: 940 },
];

export const NPCS = [
  { name: 'Mara',   home: 'harbour', x: 800,  y: 1930, cloak: '#c96f3f', line: 'The Beacon went dark three nights ago. Take my lantern, find its shards in the Pinewood, and light it again.' },
  { name: 'Tobin',  home: 'village', x: 1140, y: 1600, cloak: '#5b7fa6', line: 'Cart by the well is yours if you need speed. Mind the bridge herons.' },
  { name: 'Wren',   home: 'village', x: 1245, y: 1715, cloak: '#a65b8a', line: 'Press M for the atlas. Every road on it is a road you can walk.' },
  { name: 'Old Fen', home: 'windmill', x: 2100, y: 1230, cloak: '#6a8a5b', line: 'Sails turn themselves these days. The island is holding its breath.' },
  { name: 'Sable',  home: 'stones',  x: 2460, y: 1700, cloak: '#4a4a72', line: 'Nine stones, nine old kings. Count them if you like; they count you back.' },
];
