// Procedural fish renderer: every species is drawn from its shape table
// (body length/depth, tail style, dorsal fin, pattern) so the catalogue
// reads as eighteen distinct silhouettes with no image assets at all.
// Epic and Legendary fish carry a soft rarity glow; a dark "unknown"
// mode paints the logbook silhouettes.

import { RARITIES } from './data.js';

// Draw one fish centred on (x, y). len is the nose-to-tail-base length in
// pixels, dir = 1 faces right / -1 faces left, bend flexes the spine for
// swimming and breaching poses, wag swings the tail.
export function drawFish(ctx, sp, x, y, len, opts = {}) {
  const dir = opts.dir ?? 1;
  const angle = opts.angle ?? 0;
  const bend = opts.bend ?? 0;
  const wag = opts.wag ?? 0;
  const silhouette = opts.silhouette ?? false;
  const alpha = opts.alpha ?? 1;
  const sh = sp.shape;
  const L = len * sh.len;
  const D = len * sh.depth;
  const body = silhouette ? 'rgba(16,24,40,0.92)' : sp.body;
  const belly = silhouette ? 'rgba(16,24,40,0.92)' : sp.belly;
  const accent = silhouette ? 'rgba(16,24,40,0.92)' : sp.accent;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;

  // Rarity aura for the two top tiers (never on silhouettes).
  if (!silhouette && sp.rarity >= 3 && opts.glow !== false) {
    const g = ctx.createRadialGradient(0, 0, L * 0.1, 0, 0, L * 0.85);
    g.addColorStop(0, RARITIES[sp.rarity].color + '55');
    g.addColorStop(1, RARITIES[sp.rarity].color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.85, D * 1.9, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const noseX = L * 0.5;
  const tailX = -L * 0.5;
  const spineY = (t) => Math.sin(t * Math.PI) * bend * D * 0.9 + wag * D * 0.22 * t * t;

  // --- tail fin, behind the body ---
  ctx.fillStyle = accent;
  ctx.beginPath();
  const tx = tailX, ty = spineY(1);
  if (sh.tail === 'fork') {
    ctx.moveTo(tx + L * 0.04, ty);
    ctx.lineTo(tx - L * 0.24, ty - D * 0.95 + wag * D * 0.3);
    ctx.lineTo(tx - L * 0.13, ty);
    ctx.lineTo(tx - L * 0.24, ty + D * 0.95 + wag * D * 0.3);
  } else if (sh.tail === 'fan') {
    ctx.moveTo(tx + L * 0.05, ty - D * 0.3);
    ctx.quadraticCurveTo(tx - L * 0.3, ty - D * 1.05 + wag * D * 0.3, tx - L * 0.26, ty);
    ctx.quadraticCurveTo(tx - L * 0.3, ty + D * 1.05 + wag * D * 0.3, tx + L * 0.05, ty + D * 0.3);
  } else if (sh.tail === 'sickle') {
    ctx.moveTo(tx + L * 0.04, ty - D * 0.18);
    ctx.quadraticCurveTo(tx - L * 0.16, ty - D * 1.25 + wag * D * 0.35, tx - L * 0.3, ty - D * 1.35 + wag * D * 0.35);
    ctx.quadraticCurveTo(tx - L * 0.14, ty - D * 0.4, tx - L * 0.1, ty);
    ctx.quadraticCurveTo(tx - L * 0.14, ty + D * 0.4, tx - L * 0.3, ty + D * 1.35 + wag * D * 0.35);
    ctx.quadraticCurveTo(tx - L * 0.16, ty + D * 1.25 + wag * D * 0.35, tx + L * 0.04, ty + D * 0.18);
  } else { // ribbon
    ctx.moveTo(tx + L * 0.06, ty - D * 0.32);
    ctx.quadraticCurveTo(tx - L * 0.34, ty - D * 0.5 + wag * D * 0.6, tx - L * 0.42, ty + wag * D * 0.7);
    ctx.quadraticCurveTo(tx - L * 0.34, ty + D * 0.5 + wag * D * 0.6, tx + L * 0.06, ty + D * 0.32);
  }
  ctx.closePath();
  ctx.globalAlpha = alpha * 0.92;
  ctx.fill();
  ctx.globalAlpha = alpha;

  // --- dorsal fin ---
  if (sh.fin !== 'none') {
    ctx.fillStyle = accent;
    ctx.beginPath();
    if (sh.fin === 'tall') {
      ctx.moveTo(L * 0.18, -D * 0.42 + spineY(0.32));
      ctx.quadraticCurveTo(-L * 0.02, -D * 1.5, -L * 0.22, -D * 0.4 + spineY(0.72));
    } else if (sh.fin === 'wing') {
      ctx.moveTo(L * 0.3, -D * 0.3);
      ctx.quadraticCurveTo(-L * 0.05, -D * 2.1, -L * 0.42, -D * 0.55);
      ctx.quadraticCurveTo(-L * 0.1, -D * 0.75, L * 0.05, -D * 0.42);
    } else if (sh.fin === 'round') {
      ctx.moveTo(L * 0.16, -D * 0.44);
      ctx.quadraticCurveTo(-L * 0.04, -D * 1.05, -L * 0.24, -D * 0.4);
    } else {
      ctx.moveTo(L * 0.14, -D * 0.44);
      ctx.quadraticCurveTo(-L * 0.02, -D * 0.8, -L * 0.18, -D * 0.42);
    }
    ctx.closePath();
    ctx.globalAlpha = alpha * 0.88;
    ctx.fill();
    ctx.globalAlpha = alpha;
  }

  // --- body: two quadratic sweeps meeting at nose and tail base ---
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(noseX, spineY(0));
    ctx.quadraticCurveTo(L * 0.18, -D * 1.02 + spineY(0.3), tailX + L * 0.03, ty - D * 0.34);
    ctx.lineTo(tailX + L * 0.03, ty + D * 0.34);
    ctx.quadraticCurveTo(L * 0.1, D * 1.02 + spineY(0.4), noseX, spineY(0));
    ctx.closePath();
  };
  bodyPath();
  const grad = ctx.createLinearGradient(0, -D, 0, D);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.fill();
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(6,14,26,0.45)';
    ctx.lineWidth = Math.max(1, len * 0.008);
    ctx.stroke();
  }

  // --- pattern, clipped to the body ---
  if (!silhouette && sh.pattern !== 'plain') {
    ctx.save();
    bodyPath();
    ctx.clip();
    ctx.fillStyle = accent;
    ctx.strokeStyle = accent;
    if (sh.pattern === 'stripes') {
      ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 5; i++) {
        const sx = L * (0.3 - i * 0.16);
        ctx.beginPath();
        ctx.ellipse(sx, spineY(0.2 + i * 0.15), L * 0.035, D * 0.95, 0.25, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sh.pattern === 'bands') {
      ctx.globalAlpha = alpha * 0.6;
      for (let i = 0; i < 3; i++) {
        const sx = L * (0.22 - i * 0.26);
        ctx.fillRect(sx - L * 0.045, -D * 1.1, L * 0.09, D * 2.2);
      }
    } else if (sh.pattern === 'spots') {
      ctx.globalAlpha = alpha * 0.65;
      const spots = [[0.28, -0.3], [0.1, 0.25], [-0.08, -0.35], [-0.24, 0.15], [0.34, 0.3], [-0.36, -0.1]];
      for (const [fx, fy] of spots) {
        ctx.beginPath();
        ctx.ellipse(L * fx, D * fy + spineY(0.5 - fx), L * 0.055, D * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sh.pattern === 'stars') {
      ctx.globalAlpha = alpha * 0.95;
      const stars = [[0.34, -0.25], [0.16, 0.3], [0.0, -0.4], [-0.16, 0.2], [-0.3, -0.25], [0.42, 0.25], [-0.4, 0.05]];
      for (const [fx, fy] of stars) {
        const sx = L * fx, sy = D * fy + spineY(0.5 - fx), r = Math.max(1.6, len * 0.02);
        ctx.beginPath();
        ctx.moveTo(sx, sy - r * 1.8); ctx.lineTo(sx + r * 0.5, sy - r * 0.5);
        ctx.lineTo(sx + r * 1.8, sy); ctx.lineTo(sx + r * 0.5, sy + r * 0.5);
        ctx.lineTo(sx, sy + r * 1.8); ctx.lineTo(sx - r * 0.5, sy + r * 0.5);
        ctx.lineTo(sx - r * 1.8, sy); ctx.lineTo(sx - r * 0.5, sy - r * 0.5);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.globalAlpha = alpha;
  }

  // --- pectoral fin ---
  ctx.fillStyle = accent;
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.moveTo(L * 0.22, D * 0.28);
  ctx.quadraticCurveTo(L * 0.02, D * 1.05, -L * 0.1, D * 0.95);
  ctx.quadraticCurveTo(L * 0.06, D * 0.55, L * 0.12, D * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha;

  // --- gill curve, eye, mouth ---
  if (!silhouette) {
    ctx.strokeStyle = 'rgba(6,14,26,0.4)';
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.beginPath();
    ctx.arc(L * 0.3, spineY(0.2), D * 0.62, -1.05, 1.05);
    ctx.stroke();
    const eyeR = Math.max(2, len * 0.032);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(L * 0.36, -D * 0.28, eyeR * 1.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0a1420';
    ctx.beginPath(); ctx.arc(L * 0.375, -D * 0.28, eyeR * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(L * 0.39, -D * 0.36, eyeR * 0.28, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(6,14,26,0.55)';
    ctx.lineWidth = Math.max(1.2, len * 0.01);
    ctx.beginPath();
    ctx.arc(noseX - L * 0.015, D * 0.12, L * 0.045, 0.5, 2.2);
    ctx.stroke();
  }

  ctx.restore();
  return { noseX: x + Math.cos(angle) * noseX * dir, noseY: y + Math.sin(angle) * noseX * dir };
}

// Splash crown: droplets and foam arcs where a fish breaks the surface.
export function drawSplash(ctx, x, y, scale, t, color = 'rgba(220,242,255,') {
  ctx.save();
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI - Math.PI;
    const speed = scale * (0.55 + ((i * 37) % 10) / 14);
    const px = x + Math.cos(a) * speed * 1.5;
    const py = y + Math.sin(a) * speed * 0.85 - Math.sin(t * 3 + i) * 3;
    const r = (1.6 + ((i * 13) % 4)) * Math.max(0.8, scale / 55);
    ctx.fillStyle = color + (0.5 + ((i * 7) % 5) / 10) + ')';
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = color + '0.75)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + 3 + i * 5, scale * (0.9 + i * 0.55), scale * (0.16 + i * 0.07), 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.restore();
}

// Expanding ripple rings around a bobber or a rising fish.
export function drawRipples(ctx, x, y, t, maxR = 46, color = 'rgba(210,238,255,') {
  ctx.save();
  for (let i = 0; i < 3; i++) {
    const p = ((t * 0.55 + i / 3) % 1);
    ctx.strokeStyle = color + (0.55 * (1 - p)).toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y, 8 + p * maxR, 2.5 + p * maxR * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
