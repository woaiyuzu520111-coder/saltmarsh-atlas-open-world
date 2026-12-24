// The traveller's instruments: quest card, compass, minimap, the full
// parchment atlas (M), discovery banners and conversation panels.
// The atlas is drawn from the same world data the game walks on, so the
// map always matches the island.

import { WORLD, LANDMARKS, ROADS, RIVER, BIOMES, shoreX, roadPoints } from './world-data.js';
import { roundRect } from './render-world.js';

const TAU = Math.PI * 2;
const INK = '#fff6dd';
const PANEL = 'rgba(14,32,42,0.82)';
const GOLD = '#ffd65a';

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,90,0.55)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, r); ctx.stroke();
}

export function drawQuestCard(ctx, quest, state) {
  panel(ctx, 22, 20, 372, 118);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('✦ SALTMARSH ATLAS · THE LANTERN ROAD', 42, 48);
  ctx.fillStyle = INK;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText(quest.title, 42, 80);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,221,0.88)';
  wrapText(ctx, quest.detail(state), 42, 106, 336, 21, 2);
}

export function drawCompass(ctx, player, objective, W) {
  const cx = W / 2, cy = 44;
  panel(ctx, cx - 190, 16, 380, 54, 27);
  // Bearings: 0 is north, growing clockwise through east to south.
  const marks = [['N', 0], ['NE', Math.PI * 0.25], ['E', Math.PI / 2],
                 ['SE', Math.PI * 0.75], ['S', Math.PI], ['SW', -Math.PI * 0.75],
                 ['W', -Math.PI / 2], ['NW', -Math.PI * 0.25]];
  ctx.textAlign = 'center';
  for (const [name, ang] of marks) {
    let rel = ang - player.heading;
    while (rel > Math.PI) rel -= TAU;
    while (rel < -Math.PI) rel += TAU;
    if (Math.abs(rel) > 1.35) continue;
    const x = cx + rel * 128;
    ctx.fillStyle = name === 'N' ? '#ff9d7a' : INK;
    ctx.font = '700 19px Georgia, serif';
    ctx.fillText(name, x, cy + 2);
    ctx.fillRect(x - 1, cy + 8, 2, 8);
  }
  if (objective) {
    let rel = Math.atan2(objective.x - player.x, -(objective.y - player.y)) - player.heading;
    // heading is stored as a compass bearing; convert the same way for the star.
    rel = bearing(player, objective) - player.heading;
    while (rel > Math.PI) rel -= TAU;
    while (rel < -Math.PI) rel += TAU;
    const x = cx + Math.max(-172, Math.min(172, rel * 128));
    ctx.fillStyle = GOLD;
    ctx.font = '22px Georgia, serif';
    ctx.fillText('✦', x, cy - 12);
    const dist = Math.round(Math.hypot(objective.x - player.x, objective.y - player.y) / 10);
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(`${dist} paces`, cx, cy + 24);
  }
}
export function bearing(from, to) {
  return Math.atan2(to.x - from.x, -(to.y - from.y));
}

export function drawMinimap(ctx, state, W) {
  const mw = 252, mh = 182, x0 = W - mw - 22, y0 = 20;
  panel(ctx, x0 - 8, y0 - 8, mw + 16, mh + 16, 18);
  ctx.save();
  roundRect(ctx, x0, y0, mw, mh, 12);
  ctx.clip();
  paintIsland(ctx, x0, y0, mw / WORLD.w, mh / WORLD.h, state, false);
  ctx.restore();
  ctx.fillStyle = INK;
  ctx.font = '700 14px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('ATLAS · M', x0 + 8, y0 + mh - 8);
}

// One island painter for minimap and full atlas; `big` adds names and roads.
function paintIsland(ctx, x0, y0, sx, sy, state, big) {
  const px = (x) => x0 + x * sx;
  const py = (y) => y0 + y * sy;
  ctx.fillStyle = '#2a7d9c';
  ctx.fillRect(x0, y0, WORLD.w * sx, WORLD.h * sy);
  ctx.beginPath();
  ctx.moveTo(px(shoreX(-40)), py(-40));
  for (let y = -40; y <= WORLD.h + 40; y += 60) ctx.lineTo(px(shoreX(y)), py(y));
  ctx.lineTo(px(WORLD.w + 40), py(WORLD.h + 40));
  ctx.lineTo(px(WORLD.w + 40), py(-40));
  ctx.closePath();
  ctx.fillStyle = '#86b364';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (const b of BIOMES) {
    ctx.fillStyle = b.c + '8c';
    ctx.beginPath();
    ctx.ellipse(px(b.x), py(b.y), b.r * sx, b.r * sy, 0, 0, TAU);
    ctx.fill();
  }
  ctx.strokeStyle = '#ecd9a0';
  ctx.lineWidth = big ? 7 : 3;
  ctx.beginPath();
  for (let y = 0; y <= WORLD.h; y += 60) {
    const x = px(shoreX(y)), yy = py(y);
    if (y === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  ctx.strokeStyle = '#3f8fb5';
  ctx.lineWidth = big ? 9 : 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(px(RIVER[0][0]), py(RIVER[0][1]));
  for (const [x, y] of RIVER) ctx.lineTo(px(x), py(y));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,248,220,0.9)';
  ctx.lineWidth = big ? 4.5 : 2;
  for (const [a, b] of ROADS) {
    const pts = roadPoints(a, b);
    ctx.beginPath();
    ctx.moveTo(px(pts[0][0]), py(pts[0][1]));
    for (const p of pts) ctx.lineTo(px(p[0]), py(p[1]));
    ctx.stroke();
  }
  ctx.restore();

  // The dotted quest route, drawn over land and sea alike.
  if (state.objective) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = big ? 5 : 3;
    ctx.setLineDash([2, big ? 15 : 8]);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(px(state.player.x), py(state.player.y));
    ctx.quadraticCurveTo(px((state.player.x + state.objective.x) / 2),
                         py(Math.min(state.player.y, state.objective.y) - 130),
                         px(state.objective.x), py(state.objective.y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = GOLD;
    ctx.font = `${big ? 30 : 17}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', px(state.objective.x), py(state.objective.y) + (big ? 10 : 6));
  }
  for (const l of LANDMARKS) {
    const found = state.discovered.has(l.id);
    ctx.fillStyle = found ? '#fff6dd' : 'rgba(255,246,221,0.45)';
    ctx.beginPath(); ctx.arc(px(l.x), py(l.y), big ? 6 : 3.4, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(14,32,42,0.8)';
    ctx.lineWidth = big ? 2.5 : 1.4;
    ctx.stroke();
    if (big) {
      ctx.font = '700 19px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(14,32,42,0.78)';
      const label = `${l.icon} ${l.name}`;
      const w = ctx.measureText(label).width + 18;
      roundRect(ctx, px(l.x) - w / 2, py(l.y) - 40, w, 28, 14); ctx.fill();
      ctx.fillStyle = found ? INK : 'rgba(255,246,221,0.6)';
      ctx.fillText(label, px(l.x), py(l.y) - 19);
    }
  }
  // The player: a gold arrow pointing the way they face.
  const p = state.player;
  ctx.save();
  ctx.translate(px(p.x), py(p.y));
  ctx.rotate(p.heading);
  ctx.fillStyle = GOLD;
  ctx.strokeStyle = '#7a4d12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const s = big ? 15 : 9;
  ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, s * 0.85); ctx.lineTo(0, s * 0.4); ctx.lineTo(-s * 0.72, s * 0.85);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  if (state.cart) {
    ctx.fillStyle = '#c96f3f';
    ctx.beginPath(); ctx.arc(px(state.cart.x), py(state.cart.y), big ? 6 : 3.6, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#fff6dd'; ctx.lineWidth = 1.6; ctx.stroke();
  }
}

export function drawAtlas(ctx, state, W, H, t) {
  ctx.fillStyle = 'rgba(8,22,30,0.72)';
  ctx.fillRect(0, 0, W, H);
  const mw = 1040, mh = 562, x0 = (W - mw) / 2, y0 = 34;
  // Parchment sheet with a burnt-gold edge.
  ctx.fillStyle = '#e9dcbc';
  roundRect(ctx, x0 - 18, y0 - 18, mw + 36, mh + 98, 22); ctx.fill();
  ctx.strokeStyle = '#a97c4c';
  ctx.lineWidth = 4;
  roundRect(ctx, x0 - 18, y0 - 18, mw + 36, mh + 98, 22); ctx.stroke();
  ctx.save();
  roundRect(ctx, x0, y0, mw, mh, 14);
  ctx.clip();
  paintIsland(ctx, x0, y0, mw / WORLD.w, mh / WORLD.h, state, true);
  // Compass rose in the open sea.
  ctx.save();
  ctx.translate(x0 + 84, y0 + 330);
  ctx.strokeStyle = 'rgba(255,246,221,0.9)';
  ctx.fillStyle = 'rgba(255,246,221,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, TAU); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const len = i % 2 ? 30 : 46;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.sin(a) * len, -Math.cos(a) * len);
    ctx.stroke();
  }
  ctx.font = '700 22px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -56);
  ctx.restore();
  ctx.restore();
  ctx.fillStyle = '#4a3421';
  ctx.font = '700 30px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦  The Saltmarsh Atlas  ✦', W / 2, y0 + mh + 44);
  ctx.font = '17px Georgia, serif';
  ctx.fillText('Gold dots are the Lantern Road · ✦ is your task · the arrow is you · M closes the atlas',
               W / 2, y0 + mh + 68);
  void t;
}

export function drawStatus(ctx, state, H, weatherLabel = '☀ Clear', soundOn = true) {
  // Taller than it was: the weather/sound line sits above the stamina
  // bar, clear of the centred controls ribbon that overlaps the
  // panel's bottom-right corner.
  const x = 22, y = H - 128;
  panel(ctx, x, y, 372, 108);
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText(`◆ Lantern-shards  ${state.shards} / 3`, x + 20, y + 30);
  ctx.fillText(state.riding ? '🐴 Riding the cart' : '🥾 On foot', x + 216, y + 30);
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText(`${weatherLabel}   ·   ${soundOn ? '🔊 sound on' : '🔇 muted'}`, x + 20, y + 56);
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,246,221,0.22)';
  roundRect(ctx, x + 20, y + 68, 332, 13, 7); ctx.fill();
  ctx.fillStyle = state.stamina > 0.25 ? '#8fce62' : '#e86a4a';
  roundRect(ctx, x + 20, y + 68, 332 * Math.max(0, Math.min(1, state.stamina)), 13, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,221,0.85)';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('stamina', x + 20, y + 100);
}

export function drawControls(ctx, W, H, prompt) {
  ctx.textAlign = 'center';
  ctx.font = '16px Georgia, serif';
  const text = 'WASD walk · Shift sprint · E talk / ride · M atlas · T weather · N sound · click to travel · wheel zoom';
  const w = ctx.measureText(text).width + 40;
  panel(ctx, (W - w) / 2, H - 46, w, 34, 17);
  ctx.fillStyle = 'rgba(255,246,221,0.92)';
  ctx.fillText(text, W / 2, H - 24);
  if (prompt) {
    ctx.font = '700 21px Georgia, serif';
    const pw = ctx.measureText(prompt).width + 48;
    ctx.fillStyle = 'rgba(122,77,18,0.92)';
    roundRect(ctx, (W - pw) / 2, H - 108, pw, 42, 21); ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
    roundRect(ctx, (W - pw) / 2, H - 108, pw, 42, 21); ctx.stroke();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(prompt, W / 2, H - 80);
  }
}

export function drawBanner(ctx, banner, W) {
  if (!banner) return;
  const a = Math.min(1, banner.t * 2.2, (banner.ttl - banner.t) * 1.6);
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  ctx.textAlign = 'center';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = GOLD;
  ctx.fillText('— DISCOVERED —', W / 2, 128);
  ctx.font = '700 46px Georgia, serif';
  ctx.fillStyle = INK;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText(banner.title, W / 2, 176);
  ctx.shadowBlur = 0;
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,221,0.94)';
  ctx.fillText(banner.sub, W / 2, 206);
  ctx.restore();
}

export function drawDialogue(ctx, talk, W, H) {
  if (!talk) return;
  const w = 760, h = 128, x = (W - w) / 2, y = H - 196;
  panel(ctx, x, y, w, h, 18);
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.arc(x + 58, y + 58, 34, 0, TAU); ctx.fill();
  ctx.fillStyle = '#33414e';
  ctx.font = '700 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(talk.name[0], x + 58, y + 70);
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.font = '700 23px Georgia, serif';
  ctx.fillText(talk.name, x + 116, y + 44);
  ctx.fillStyle = INK;
  ctx.font = '19px Georgia, serif';
  wrapText(ctx, talk.line, x + 116, y + 76, w - 150, 26, 2);
  ctx.fillStyle = 'rgba(255,246,221,0.7)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('E / click to close', x + w - 150, y + h - 16);
}

export function drawVictory(ctx, state, W, H, t) {
  ctx.fillStyle = 'rgba(10,26,36,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, H / 2 - 168, 720, 336, 24);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '44px Georgia, serif';
  ctx.fillText('✦', W / 2, H / 2 - 96);
  ctx.fillStyle = INK;
  ctx.font = '700 48px Georgia, serif';
  ctx.fillText('The Beacon Burns Again', W / 2, H / 2 - 38);
  ctx.font = '20px Georgia, serif';
  ctx.fillStyle = 'rgba(255,246,221,0.92)';
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60);
  ctx.fillText(`You crossed Saltmarsh, gathered ${state.shards} shards and lit Beacon Point`, W / 2, H / 2 + 8);
  ctx.fillText(`in ${mins}:${String(secs).padStart(2, '0')} · landmarks discovered ${state.discovered.size} / ${LANDMARKS.length}`, W / 2, H / 2 + 40);
  ctx.fillText('The island is yours to keep wandering — dunes, snow and standing stones await.', W / 2, H / 2 + 84);
  ctx.fillStyle = GOLD;
  ctx.font = '700 20px Georgia, serif';
  if (Math.sin(t * 3) > -0.4) ctx.fillText('Press R to walk the Lantern Road again', W / 2, H / 2 + 132);
}

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}
