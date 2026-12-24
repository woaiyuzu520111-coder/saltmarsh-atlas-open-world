// Saltmarsh Atlas — The Lantern Road.
// An open-world crossing in one island: walk or ride from Lantern Harbour
// to the dark lighthouse, gathering the Beacon's fallen shards on the way.
// WASD/arrows or click-to-travel, Shift to sprint, E to talk and ride,
// M for the parchment atlas, wheel to zoom, T to call the next weather
// front, N to hush the island. No network, no assets — every tree, boat
// and banner is drawn by the code in src/, and the wind, rain, surf,
// birdsong and crickets are synthesised live in atmosphere.js.

import { WORLD, LANDMARKS, NPCS, SHARDS, buildProps, isSea, riverDist, landmark, shoreX } from './world-data.js';
import { Weather, Ambience, drawSky, drawWeatherFx, drawLanternGlow } from './atmosphere.js';
import { drawSea, drawLand, drawProps, drawLandmarks, drawRoute } from './render-world.js';
import { drawTraveller, drawCart, drawShard, drawAmbient, drawClouds } from './render-actors.js';
import {
  drawQuestCard, drawCompass, drawMinimap, drawAtlas, drawStatus,
  drawControls, drawBanner, drawDialogue, drawVictory, bearing,
} from './hud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const props = buildProps();
const colliders = [
  ...props.houses.map((h) => ({ x: h.x, y: h.y, r: Math.max(h.w, h.h) * 0.52 })),
  ...props.pines.map((p) => ({ x: p.x, y: p.y, r: 13 * p.s })),
  ...props.oaks.map((o) => ({ x: o.x, y: o.y, r: 15 * o.s })),
  ...props.rocks.map((r) => ({ x: r.x, y: r.y, r: 15 * r.s })),
];

const QUESTS = [
  { title: '1 · Speak with Mara', detail: () => 'Mara waits by the harbour dock, west of you. Press E to talk.' },
  { title: '2 · Gather 3 lantern-shards', detail: (s) => `Fallen shards glow in the Pinewood, north past Bramblewick. You carry ${s.shards} of 3.` },
  { title: '3 · Cross Heron Bridge', detail: () => 'Follow the Lantern Road east over the river to Gale Windmill.' },
  { title: '4 · Ride to Sunspire Keep', detail: (s) => s.riding
      ? 'The cart eats the miles. Sunspire Keep crowns the eastern hills.'
      : 'Tobin\'s road-cart waits by the Bramblewick well — press E to ride, or walk the long road east.' },
  { title: '5 · Light Beacon Point', detail: () => 'Carry the shards west to the great lighthouse and press E to relight it.' },
  { title: '✦ The Lantern Road is lit', detail: () => 'Free roam: dunes, snowfield, standing stones — the whole island is yours.' },
];

function freshState() {
  return {
    player: { x: 880, y: 1890, face: 1, heading: Math.PI / 4, walk: 0, moving: false,
              cloak: '#1f7a7d', scarf: '#e8b13a', lantern: true },
    cart: { x: 1272, y: 1572, face: 1, wheel: 0, moving: false },
    npcs: NPCS.map((n) => ({ ...n, face: 1, walk: Math.random() * 6, moving: false,
                             tx: n.x, ty: n.y, wait: Math.random() * 3 })),
    shardsLeft: SHARDS.map((s) => ({ ...s, taken: false })),
    shards: 0, stage: 0, riding: false, stamina: 1,
    discovered: new Set(['harbour']), banner: null, talk: null,
    objective: null, travel: null, zoom: 1, elapsed: 0,
    beaconLit: false, victory: false, atlas: false, prompt: null,
    camX: 880, camY: 1890, duskOverride: null, dust: [],
  };
}
let S = freshState();
const keys = new Set();
let audio = null;
const weather = new Weather();
const ambience = new Ambience();
let ambienceClock = 0;

function chime(notes) {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    notes.forEach((freq, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.12, audio.currentTime + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + i * 0.11 + 0.5);
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + i * 0.11);
      osc.stop(audio.currentTime + i * 0.11 + 0.55);
    });
  } catch { /* sound is a garnish, never a gate */ }
}

function objectiveFor() {
  const p = S.player;
  switch (S.stage) {
    case 0: { const m = S.npcs[0]; return { x: m.x, y: m.y - 10 }; }
    case 1: {
      const left = S.shardsLeft.filter((s) => !s.taken);
      if (!left.length) return null;
      return left.sort((a, b) =>
        Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    }
    case 2: return landmark('windmill');
    case 3: return S.riding ? landmark('keep') : { x: S.cart.x, y: S.cart.y };
    case 4: return landmark('lighthouse');
    default: return null;
  }
}

function blocked(x, y) {
  if (x < 46 || y < 46 || x > WORLD.w - 46 || y > WORLD.h - 46) return true;
  const bridge = landmark('bridge');
  const onBridge = Math.hypot(x - bridge.x, y - bridge.y) < 190;
  if (isSea(x, y)) return true;
  if (!onBridge && riverDist(x, y) < 36) return true;
  for (const c of colliders) {
    const dx = x - c.x, dy = y - c.y;
    if (dx * dx + dy * dy < (c.r + 14) * (c.r + 14)) return true;
  }
  return false;
}

function moveActor(who, dx, dy, dt, speed) {
  const len = Math.hypot(dx, dy);
  who.moving = len > 0.01;
  if (!who.moving) return;
  dx /= len; dy /= len;
  who.face = dx < -0.05 ? -1 : dx > 0.05 ? 1 : who.face;
  who.heading = bearing({ x: 0, y: 0 }, { x: dx, y: dy });
  const nx = who.x + dx * speed * dt;
  const ny = who.y + dy * speed * dt;
  if (!blocked(nx, who.y)) who.x = nx;
  if (!blocked(who.x, ny)) who.y = ny;
  who.walk += dt * speed * 0.055;
}

function nearestNpc() {
  return S.npcs.find((n) => Math.hypot(n.x - S.player.x, n.y - S.player.y) < 96) || null;
}

function interact() {
  if (S.talk) { S.talk = null; return; }
  if (S.victory) { S.victory = false; return; }
  const p = S.player;
  const beacon = landmark('lighthouse');
  if (S.stage === 4 && Math.hypot(beacon.x - p.x, beacon.y - p.y) < 170) {
    S.beaconLit = true;
    S.stage = 5;
    S.victory = true;
    chime([523, 659, 784, 1047]);
    return;
  }
  if (S.riding) {
    S.riding = false;
    p.x = S.cart.x - S.cart.face * 70;
    p.y = S.cart.y + 46;
    if (blocked(p.x, p.y)) { p.x = S.cart.x; p.y = S.cart.y + 80; }
    return;
  }
  const npc = nearestNpc();
  if (npc) {
    S.talk = npc;
    if (S.stage === 0 && npc.name === 'Mara') {
      S.stage = 1;
      chime([659, 784]);
    }
    return;
  }
  if (Math.hypot(S.cart.x - p.x, S.cart.y - p.y) < 130) {
    S.riding = true;
    S.travel = null;
    chime([392, 523]);
  }
}

function update(dt, t) {
  S.elapsed += dt;
  const p = S.player;
  weather.update(dt);
  // The soundscape follows the sky and the shoreline: surf swells as you
  // near the coast, rain hisses with the front, crickets take the night.
  ambienceClock -= dt;
  if (ambienceClock <= 0) {
    ambienceClock = 0.25;
    const coast = Math.max(0, Math.min(1, 1 - (p.x - shoreX(p.y)) / 950));
    ambience.update(0.25, {
      rain: weather.blend.rain, wind: weather.blend.wind,
      night: dayCycle().night, sea: coast,
    });
  }
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  if (dx || dy) S.travel = null;
  else if (S.travel) {
    dx = S.travel.x - p.x; dy = S.travel.y - p.y;
    if (Math.hypot(dx, dy) < 26) { S.travel = null; dx = dy = 0; }
  }
  const sprinting = (keys.has('shift')) && S.stamina > 0.02 && (dx || dy);
  S.stamina = Math.max(0, Math.min(1, S.stamina + (sprinting ? -dt * 0.32 : dt * 0.16)));
  const speed = S.riding ? 470 : sprinting ? 335 : 218;
  if (S.riding) {
    const cart = S.cart;
    const before = { x: cart.x, y: cart.y };
    moveActor(cart, dx, dy, dt, speed);
    cart.wheel += Math.hypot(cart.x - before.x, cart.y - before.y) / 25;
    p.x = cart.x; p.y = cart.y;
    p.face = cart.face; p.heading = cart.heading || p.heading;
    p.moving = cart.moving;
    if (cart.moving && Math.random() < 0.5) {
      S.dust.push({ x: cart.x - cart.face * 56, y: cart.y + 8, r: 6, life: 0.7 });
    }
  } else {
    moveActor(p, dx, dy, dt, speed);
  }
  S.dust = S.dust.filter((d) => (d.life -= dt) > 0);
  for (const d of S.dust) { d.r += dt * 26; d.y -= dt * 12; }

  // Villagers amble around their home square, pausing to watch the road.
  for (const n of S.npcs) {
    n.wait -= dt;
    if (n.wait <= 0) {
      const home = landmark(n.home);
      n.tx = home.x + (Math.random() - 0.5) * 330;
      n.ty = home.y + (Math.random() - 0.5) * 230;
      n.wait = 3 + Math.random() * 5;
    }
    const ddx = n.tx - n.x, ddy = n.ty - n.y;
    if (Math.hypot(ddx, ddy) > 14 && !isSea(n.tx, n.ty)) moveActor(n, ddx, ddy, dt, 52);
    else n.moving = false;
  }

  // Shard pickup and quest milestones.
  for (const s of S.shardsLeft) {
    if (!s.taken && Math.hypot(s.x - p.x, s.y - p.y) < 52) {
      s.taken = true;
      S.shards++;
      chime([880, 1175]);
      if (S.stage === 1 && S.shards >= 3) { S.stage = 2; chime([659, 880, 1047]); }
    }
  }
  const windmill = landmark('windmill');
  if (S.stage === 2 && Math.hypot(windmill.x - p.x, windmill.y - p.y) < 210) {
    S.stage = 3; chime([659, 880]);
  }
  const keep = landmark('keep');
  if (S.stage === 3 && Math.hypot(keep.x - p.x, keep.y - p.y) < 250) {
    S.stage = 4; chime([659, 880, 1047]);
  }

  // Discovery banners the first time each landmark comes into reach.
  for (const l of LANDMARKS) {
    if (!S.discovered.has(l.id) && Math.hypot(l.x - p.x, l.y - p.y) < 300) {
      S.discovered.add(l.id);
      S.banner = { title: l.name, sub: l.blurb, t: 0, ttl: 4.2 };
      chime([523, 659]);
    }
  }
  if (S.banner) {
    S.banner.t += dt;
    if (S.banner.t > S.banner.ttl) S.banner = null;
  }

  // Context prompt for the E key.
  const beacon = landmark('lighthouse');
  const npc = nearestNpc();
  if (S.stage === 4 && Math.hypot(beacon.x - p.x, beacon.y - p.y) < 170) S.prompt = 'E — Light the Beacon ✦';
  else if (S.riding) S.prompt = null;
  else if (npc) S.prompt = `E — Talk to ${npc.name}`;
  else if (Math.hypot(S.cart.x - p.x, S.cart.y - p.y) < 130) S.prompt = 'E — Ride the road-cart 🐴';
  else S.prompt = null;

  S.objective = objectiveFor();
  // Camera glides after the traveller, leaning a little into the journey.
  const lookX = p.x + Math.sin(p.heading) * 70;
  const lookY = p.y - Math.cos(p.heading) * 46;
  S.camX += (lookX - S.camX) * Math.min(1, dt * 3.2);
  S.camY += (lookY - S.camY) * Math.min(1, dt * 3.2);
  void t;
}

// A five-minute day with named hours: long bright morning, a golden
// dusk around 2:42, true night with stars and lamplight, then a rose
// dawn before the island wakes again. `golden` peaks at both hinges.
function smoothstep(a, b, x) {
  const u = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
}
function dayCycle() {
  if (S.duskOverride !== null) {
    return { night: S.duskOverride, golden: S.duskOverride * 0.75 };
  }
  const p = S.elapsed % 300;
  const bump = (centre, width) =>
    Math.max(0, 1 - Math.abs(p - centre) / width) ** 1.5;
  const golden = Math.min(1, bump(162, 30) + bump(258, 30));
  const night = smoothstep(170, 198, p) * (1 - smoothstep(230, 262, p));
  return { night, golden };
}
function duskAmount() {
  const c = dayCycle();
  return Math.max(c.night, c.golden * 0.8);
}

function draw(t) {
  const viewW = W / S.zoom, viewH = H / S.zoom;
  const cam = {
    x: Math.max(-160, Math.min(WORLD.w - viewW + 160, S.camX - viewW / 2)),
    y: Math.max(-160, Math.min(WORLD.h - viewH + 160, S.camY - viewH / 2)),
    w: viewW, h: viewH,
  };
  ctx.setTransform(S.zoom, 0, 0, S.zoom, -cam.x * S.zoom, -cam.y * S.zoom);
  drawSea(ctx, cam, t);
  drawLand(ctx, cam, props);
  if (S.objective) drawRoute(ctx, S.player, S.objective, t);
  if (S.travel) {
    ctx.strokeStyle = 'rgba(255,246,221,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(S.travel.x, S.travel.y, 16 + Math.sin(t * 5) * 4, 0, Math.PI * 2); ctx.stroke();
  }
  const cycle = dayCycle();
  S.shardsLeft.forEach((s, i) => { if (!s.taken) drawShard(ctx, s, t, i); });
  drawProps(ctx, cam, props, t, cycle.night);
  drawLandmarks(ctx, cam, t, S.beaconLit);
  for (const d of S.dust) {
    ctx.fillStyle = `rgba(222,196,147,${(d.life * 0.5).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  drawCart(ctx, S.cart, t, S.riding ? S.player : null);
  for (const n of S.npcs) drawTraveller(ctx, n, t);
  if (!S.riding) drawTraveller(ctx, S.player, t);
  drawClouds(ctx, cam, t, weather.blend.rain);
  drawAmbient(ctx, cam, t, duskAmount());

  // Sky and light, in screen space: stars and moon first, then the
  // golden hinge of dawn/dusk, the deep blue of night, and finally
  // whatever weather is falling through it all.
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (cycle.golden > 0.02) {
    const sun = ctx.createRadialGradient(W * 0.14, H * 0.3, 20, W * 0.14, H * 0.3, H * 0.85);
    sun.addColorStop(0, `rgba(255,166,88,${(cycle.golden * 0.34).toFixed(3)})`);
    sun.addColorStop(1, 'rgba(255,166,88,0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(74,64,128,${(cycle.golden * 0.22).toFixed(3)})`);
    g.addColorStop(0.7, `rgba(224,116,62,${(cycle.golden * 0.16).toFixed(3)})`);
    g.addColorStop(1, `rgba(46,40,92,${(cycle.golden * 0.2).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (cycle.night > 0.02) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, `rgba(14,22,62,${(cycle.night * 0.4).toFixed(3)})`);
    g.addColorStop(1, `rgba(10,18,48,${(cycle.night * 0.34).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // Lamplight reads through the dark: one more pass of window-glow
    // would double-draw, so instead the traveller's own lantern pool
    // is warmed here in screen space around the camera's focus.
    const px = (S.player.x - cam.x) * S.zoom;
    const py = (S.player.y - cam.y) * S.zoom;
    const pool = ctx.createRadialGradient(px, py - 30, 10, px, py - 30, 240);
    pool.addColorStop(0, `rgba(255,196,92,${(cycle.night * 0.16).toFixed(3)})`);
    pool.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, W, H);
  }
  // Stars and moon shine through the wash too, not under it.
  drawSky(ctx, W, H, t, cycle.night, weather.blend.rain);
  // Village lanterns are lit *through* the night wash, not under it,
  // so they genuinely glow against the dark instead of being dimmed.
  if (cycle.night > 0.08) {
    ctx.setTransform(S.zoom, 0, 0, S.zoom, -cam.x * S.zoom, -cam.y * S.zoom);
    drawLanternGlow(ctx, props.houses, cam, t, cycle.night);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  drawWeatherFx(ctx, W, H, t, weather.blend);
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(8,24,32,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);

  drawQuestCard(ctx, QUESTS[S.stage], S);
  drawCompass(ctx, S.player, S.objective, W);
  drawMinimap(ctx, S, W);
  drawStatus(ctx, S, H, weather.label, ambience.on);
  drawControls(ctx, W, H, S.atlas ? null : S.prompt);
  drawBanner(ctx, S.banner, W);
  drawDialogue(ctx, S.talk, W, H);
  if (S.atlas) drawAtlas(ctx, S, W, H, t);
  if (S.victory) drawVictory(ctx, S, W, H, t);
}

// ---- Input: keyboard, click-to-travel, wheel zoom. ----
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  ambience.unlock(); // first gesture wakes the soundscape (autoplay rules)
  if (k === 'e') interact();
  else if (k === 'm') S.atlas = !S.atlas;
  else if (k === 't') weather.cycle();
  else if (k === 'n') ambience.toggle();
  else if (k === 'escape') { S.atlas = false; S.talk = null; }
  else if (k === 'r' && S.victory) S = freshState();
  else if (k === 'shift') keys.add('shift');
  else keys.add(k);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  ambience.unlock();
  if (S.talk) { S.talk = null; return; }
  if (S.atlas) { S.atlas = false; return; }
  const rect = canvas.getBoundingClientRect();
  const sx = (e.clientX - rect.left) / rect.width * W;
  const sy = (e.clientY - rect.top) / rect.height * H;
  const viewW = W / S.zoom, viewH = H / S.zoom;
  const camX = Math.max(-160, Math.min(WORLD.w - viewW + 160, S.camX - viewW / 2));
  const camY = Math.max(-160, Math.min(WORLD.h - viewH + 160, S.camY - viewH / 2));
  S.travel = { x: camX + sx / S.zoom, y: camY + sy / S.zoom };
});
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  S.zoom = Math.max(0.68, Math.min(1.4, S.zoom * (e.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });

// ---- Staged scenes for the entry screenshots (?shot=cover|atlas|pinewood|ride).
// Each is the real game, posed: same world, same HUD, a traveller mid-journey.
function stageShot(name) {
  // Each staged scene also poses the weather: harbour rain for the cover,
  // pinewood fog, and a clear dusk for the ride so lanterns and the first
  // stars carry that frame.
  if (name === 'cover') weather.force('rain');
  else if (name === 'pinewood') weather.force('fog');
  else weather.force('clear');
  if (name === 'cover') {
    S.stage = 1; S.shards = 1;
    S.shardsLeft[0].taken = true;
    Object.assign(S.player, { x: 950, y: 1830, face: 1, heading: 0.8, moving: true, walk: 2.2 });
    S.camX = 1030; S.camY = 1740; S.zoom = 0.94;
    S.banner = { title: 'Lantern Harbour', sub: 'Fishing boats, gulls, and the Lantern Road begins.', t: 1.1, ttl: 9 };
    S.discovered = new Set(['harbour', 'village']);
  } else if (name === 'atlas') {
    S.stage = 2; S.shards = 3;
    S.shardsLeft.forEach((s, i) => { s.taken = i < 3; });
    Object.assign(S.player, { x: 1330, y: 1480, face: 1, heading: 1.1 });
    S.camX = 1330; S.camY = 1480;
    S.discovered = new Set(['harbour', 'village', 'pinewood', 'bridge', 'lighthouse']);
    S.atlas = true;
  } else if (name === 'pinewood') {
    S.stage = 1; S.shards = 2;
    S.shardsLeft[0].taken = true; S.shardsLeft[3].taken = true;
    Object.assign(S.player, { x: 1360, y: 960, face: 1, heading: 1.15, moving: true, walk: 4.1 });
    S.camX = 1430; S.camY = 960; S.zoom = 0.96;
    S.banner = { title: 'The Pinewood', sub: 'Tall pines where fallen lantern-shards still glow.', t: 1.1, ttl: 9 };
    S.discovered = new Set(['harbour', 'village', 'pinewood']);
  } else if (name === 'ride') {
    S.stage = 3; S.shards = 3; S.riding = true;
    S.shardsLeft.forEach((s, i) => { s.taken = i < 3; });
    Object.assign(S.cart, { x: 2590, y: 820, face: 1, moving: true, wheel: 2.4, heading: 1.25 });
    Object.assign(S.player, { x: 2590, y: 820, face: 1, heading: 1.25 });
    S.camX = 2670; S.camY = 780; S.zoom = 0.84;
    S.duskOverride = 0.85;
    S.banner = { title: 'Sunspire Keep', sub: 'A hilltop keep watching the eastern dunes.', t: 1.1, ttl: 9 };
    S.discovered = new Set(['harbour', 'village', 'pinewood', 'bridge', 'windmill']);
  } else if (name === 'village') {
    // Not an entry screenshot — a posed Bramblewick night for checking
    // lamplight, lit windows, stars and the moon in one frame.
    S.stage = 1; S.shards = 1;
    Object.assign(S.player, { x: 1180, y: 1720, face: 1, heading: 0.6, moving: true, walk: 1.4 });
    S.camX = 1180; S.camY = 1650; S.zoom = 0.96;
    S.duskOverride = 0.92;
    S.banner = { title: 'Bramblewick', sub: 'A market village of crooked roofs and warm windows.', t: 1.1, ttl: 9 };
    S.discovered = new Set(['harbour', 'village']);
  }
  S.objective = objectiveFor();
}
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

let last = performance.now();
let frames = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt, now / 1000);
  else { S.objective = objectiveFor(); }
  draw(now / 1000);
  if (shot && ++frames === 14) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
