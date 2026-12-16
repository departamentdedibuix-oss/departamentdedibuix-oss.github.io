// SPACE RAIL · minijuego de infoGEOMETRIA³ᴰ · montaña rusa de canicas de alambre (v1.0)
'use strict';
const THREE = API.THREE;
// ===================== NÚCLEO: generación del circuito y física sobre carril =====================
// Unidades: mm, s. Z hacia arriba.
const G = 9810, MR = 6.5, RR = 1.1, DS = 4;
const CRR = 60, KD = 4.5e-4;
const DT = 1 / 120;
const PI = Math.PI, TAU = Math.PI * 2;
function mkRng(seed) {
  let a = ((seed >>> 0) ^ 0x9E3779B9) >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function smooth(u) { return u * u * (3 - 2 * u); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function physOf(gauge) {
  const hh = gauge / 2, c = MR + RR; const h = Math.sqrt(c * c - hh * hh); const reff = MR * h / c;
  return { gauge, h, reff, den: 1 + 0.4 * (MR / reff) * (MR / reff) };
}
// ---------- Tortuga 3D (camino = línea media de los dos raíles) ----------
function Path(id, x, y, z, h, a) {
  this.id = id; this.st = { x, y, z, h, a };
  this.px = [x]; this.py = [y]; this.pz = [z]; this.fl = [0];
  this.end = null; this.vIn = 120; this.bells = []; this.fixedBank = null; this.parentSw = -1; this.color = -1;
}
Path.prototype.push = function (fl) { const s = this.st; this.px.push(s.x); this.py.push(s.y); this.pz.push(s.z); this.fl.push(fl || 0); };
Path.prototype.seg = function (L, turn, aEnd, blend, fl, rf) {
  const n = Math.max(1, Math.round(L / DS)), s = this.st, a0 = s.a;
  const nb = blend == null ? n : Math.max(1, Math.round(blend / DS));
  // giro con curvatura progresiva (rampa suave al entrar y al salir de la curva)
  const w = new Float64Array(n + 1); let sw = 0;
  const RF = rf || 0.3; for (let i = 1; i <= n; i++) { const u = (i - 0.5) / n, e = Math.min(1, u / RF, (1 - u) / RF); w[i] = smooth(Math.max(0, e)); sw += w[i]; }
  for (let i = 1; i <= n; i++) {
    const u = Math.min(1, i / nb), a = a0 + (aEnd - a0) * smooth(u), dh = turn ? turn * w[i] / sw : 0;
    s.h += dh * 0.5;
    s.x += DS * Math.cos(a) * Math.cos(s.h); s.y += DS * Math.cos(a) * Math.sin(s.h); s.z += DS * Math.sin(a);
    s.h += dh * 0.5; s.a = a; this.push(fl);
  }
  return this;
};
Path.prototype.loop = function (R, side) {
  const s = this.st, E = [s.x, s.y, s.z], f = [Math.cos(s.h), Math.sin(s.h)], l = [-Math.sin(s.h) * side, Math.cos(s.h) * side];
  const w = MR * 2 + 15, n = Math.round(TAU * R / DS), top = Math.round(n / 2);
  for (let i = 1; i <= n; i++) {
    const ph = TAU * i / n, lw = w * (ph - Math.sin(ph)) / TAU;
    s.x = E[0] + f[0] * R * Math.sin(ph) + l[0] * lw; s.y = E[1] + f[1] * R * Math.sin(ph) + l[1] * lw; s.z = E[2] + R * (1 - Math.cos(ph));
    this.push(i === top ? 3 : 2);
  }
  s.a = 0; return this;
};
Path.prototype.spiral = function (R, turns, dir, dropTurn, T) {
  const pa = -Math.atan(dropTurn / (TAU * R));
  this.seg(24, 0, pa, 24);
  const s = this.st; const cx = s.x - Math.sin(s.h) * R * dir, cy = s.y + Math.cos(s.h) * R * dir;
  const zTop = s.z;
  const Ls = TAU * R * turns / Math.cos(pa); this.seg(Ls, dir * turns * TAU, pa, 1, 4, Math.min(0.3, 30 / Ls));
  if (T) T.spirals.push({ cx, cy, zTop, zBot: s.z, R });
  return this;
};
Path.prototype.len = function () { return this.px.length; };
// ---------- Geometría derivada ----------
function finalizeGeom(P) {
  const n = P.px.length;
  const S = new Float64Array(n), Tt = new Float64Array(n * 3), K = new Float64Array(n * 3), NU = new Float64Array(n * 3);
  for (let i = 1; i < n; i++) { const dx = P.px[i] - P.px[i - 1], dy = P.py[i] - P.py[i - 1], dz = P.pz[i] - P.pz[i - 1]; S[i] = S[i - 1] + Math.hypot(dx, dy, dz); }
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    let tx = P.px[b] - P.px[a], ty = P.py[b] - P.py[a], tz = P.pz[b] - P.pz[a]; const l = Math.hypot(tx, ty, tz) || 1;
    Tt[i * 3] = tx / l; Tt[i * 3 + 1] = ty / l; Tt[i * 3 + 2] = tz / l;
  }
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); const d = (S[b] - S[a]) || 1;
    for (let k = 0; k < 3; k++) K[i * 3 + k] = (Tt[b * 3 + k] - Tt[a * 3 + k]) / d;
  }
  if (n > 2) { for (let k = 0; k < 3; k++) { K[k] = K[3 + k]; K[(n - 1) * 3 + k] = K[(n - 2) * 3 + k]; } }
  for (let i = 0; i < n; i++) {
    const tx = Tt[i * 3], ty = Tt[i * 3 + 1], tz = Tt[i * 3 + 2]; let ux, uy, uz;
    if (P.fl[i] === 2 || P.fl[i] === 3) { ux = K[i * 3]; uy = K[i * 3 + 1]; uz = K[i * 3 + 2]; }
    else { ux = 0; uy = 0; uz = 1; }
    const d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; const l = Math.hypot(ux, uy, uz) || 1;
    NU[i * 3] = ux / l; NU[i * 3 + 1] = uy / l; NU[i * 3 + 2] = uz / l;
  }
  P.n = n; P.S = S; P.T = Tt; P.K = K; P.NU = NU; P.L = S[n - 1];
}
function simPath(P, vIn, ph) {
  const n = P.n, V = new Float64Array(n); let v2 = vIn * vIn; V[0] = vIn; let stall = -1;
  for (let i = 1; i < n; i++) {
    const ds = P.S[i] - P.S[i - 1], tz = (P.T[i * 3 + 2] + P.T[i * 3 - 1]) / 2;
    const a = -G * tz / ph.den - CRR - KD * v2; v2 += 2 * a * ds;
    if (v2 < 100) { v2 = 100; if (stall < 0) stall = i; }
    V[i] = Math.sqrt(v2);
  }
  P.V = V; P.stall = stall; return V[n - 1];
}
// Peralte: U = dirección de la fuerza que deben hacer los raíles (lateral 0 a la velocidad de diseño)
function bankPath(P, auto, fixedDeg) {
  const n = P.n, U = new Float64Array(n * 3), B = new Float64Array(n * 3), MAXB = 62 * PI / 180;
  for (let i = 0; i < n; i++) {
    const tx = P.T[i * 3], ty = P.T[i * 3 + 1], tz = P.T[i * 3 + 2];
    const nx = P.NU[i * 3], ny = P.NU[i * 3 + 1], nz = P.NU[i * 3 + 2];
    const cx = ty * nz - tz * ny, cy = tz * nx - tx * nz, cz = tx * ny - ty * nx; // T x nu
    let th = 0;
    const loop = P.fl[i] === 2 || P.fl[i] === 3;
    if (P.fixedBank != null && P.fixedBank[i] && !loop) {
      const kside = P.K[i * 3] * cx + P.K[i * 3 + 1] * cy + P.K[i * 3 + 2] * cz;
      th = (fixedDeg * PI / 180) * clamp(kside / (P.fixedK || 0.004), -1, 1);
    } else if (auto) {
      const v2 = P.V[i] * P.V[i];
      let fx = v2 * P.K[i * 3], fy = v2 * P.K[i * 3 + 1], fz = v2 * P.K[i * 3 + 2] + G;
      const d = fx * tx + fy * ty + fz * tz; fx -= d * tx; fy -= d * ty; fz -= d * tz;
      const along = fx * nx + fy * ny + fz * nz, side = fx * cx + fy * cy + fz * cz;
      if (along > 1) th = clamp(Math.atan2(side, along), -MAXB, MAXB);
      if (loop) th = clamp(th, -0.35, 0.35);
    }
    const c = Math.cos(th), s = Math.sin(th);
    U[i * 3] = nx * c + cx * s; U[i * 3 + 1] = ny * c + cy * s; U[i * 3 + 2] = nz * c + cz * s;
  }
  // suavizado (ventana ±5) y reortonormalización
  const U2 = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0, z = 0; for (let j = Math.max(0, i - 5); j <= Math.min(n - 1, i + 5); j++) { x += U[j * 3]; y += U[j * 3 + 1]; z += U[j * 3 + 2]; }
    const tx = P.T[i * 3], ty = P.T[i * 3 + 1], tz = P.T[i * 3 + 2]; const d = x * tx + y * ty + z * tz; x -= d * tx; y -= d * ty; z -= d * tz;
    const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l; U2[i * 3] = x; U2[i * 3 + 1] = y; U2[i * 3 + 2] = z;
    B[i * 3] = ty * z - tz * y; B[i * 3 + 1] = tz * x - tx * z; B[i * 3 + 2] = tx * y - ty * x;
  }
  P.U = U2; P.B = B;
  let maxBank = 0; for (let i = 0; i < n; i++) if (!(P.fl[i] === 2 || P.fl[i] === 3)) maxBank = Math.max(maxBank, Math.acos(clamp(U2[i*3]*P.NU[i*3]+U2[i*3+1]*P.NU[i*3+1]+U2[i*3+2]*P.NU[i*3+2], -1, 1)));
  P.maxBank = maxBank;
}
// Semáforo: 0 azul (sobrada) 1 naranja (justa) 2 rojo (se sale)
function semPath(P, tanLim) {
  const n = P.n, SEM = new Uint8Array(n); let red = 0;
  for (let i = 0; i < n; i++) {
    const v2 = P.V[i] * P.V[i];
    const fx = v2 * P.K[i * 3], fy = v2 * P.K[i * 3 + 1], fz = v2 * P.K[i * 3 + 2] + G;
    const fu = fx * P.U[i * 3] + fy * P.U[i * 3 + 1] + fz * P.U[i * 3 + 2];
    const fb = Math.abs(fx * P.B[i * 3] + fy * P.B[i * 3 + 1] + fz * P.B[i * 3 + 2]);
    let c = 0;
    if (fu < 0.02 * G || fb > tanLim * fu + 0.1 * G) c = 2; else if (fu < 0.45 * G || fb > 0.55 * tanLim * fu) c = 1;
    if (P.stall >= 0 && i >= P.stall) c = 2;
    SEM[i] = c; if (c === 2) red++;
  }
  P.SEM = SEM; P.red = red; return red;
}
// ---------- Circuito ----------
function Track(seed, opt) {
  this.seed = seed; this.opt = opt || {}; this.paths = []; this.switches = []; this.baskets = []; this.bells = []; this.spirals = [];
  this.gauge = this.opt.gauge || 9; this.ph = physOf(this.gauge); this.tanLim = this.opt.tanLim || 0.7;
  this.v0 = 120; this.liftSpeed = 70; this.pitch = 44;
}
Track.prototype.path = function (x, y, z, h, a) { const P = new Path(this.paths.length, x, y, z, h, a || 0); this.paths.push(P); return P; };
Track.prototype.setup = function (H, h0) {
  this.lift = { x: 0, y: 0, H, zFoot: 22 };
  const fd = 92, fx = Math.cos(h0 + PI) * fd, fy = Math.sin(h0 + PI) * fd;
  this.funnel = { x: fx, y: fy, rimZ: 74, rimR: 44, outZ: 34 };
  this.h0 = h0;
  const main = this.path(0, 0, H, h0, 0); main.vIn = this.v0; this.main = main.id;
  // alimentador: de la boca del embudo al pie del ascensor
  const ang = Math.atan2(-fy, -fx);
  const feeder = this.path(fx + Math.cos(ang) * 10, fy + Math.sin(ang) * 10, 30, ang, 0);
  const d = Math.hypot(fx, fy) - 10, a = -Math.atan(8 / d);
  feeder.seg(d, 0, a, 8); feeder.end = { t: 'lift' }; feeder.vIn = 140; this.feeder = feeder.id;
  return main;
};
Track.prototype.sw = function (P, turnA, turnB, key) {
  const s = P.st; const id = this.switches.length;
  P.end = { t: 'sw', id };
  const A = this.path(s.x, s.y, s.z, s.h, s.a), B = this.path(s.x, s.y, s.z, s.h, s.a);
  A.parentSw = id; B.parentSw = id;
  this.switches.push({ id, x: s.x, y: s.y, z: s.z, h: s.h, out: [A.id, B.id], state: 0, key: key || id + 1, from: P.id, turns: [turnA, turnB] });
  return [A, B];
};
Track.prototype.bell = function (P, color, side) {
  const i = P.px.length - 1; const b = { id: this.bells.length, path: P.id, i, color: color == null ? -1 : color, side: side || 1 };
  this.bells.push(b); P.bells.push(b.id); return b;
};
Track.prototype.vEnd = function (P) { finalizeGeom(P); return simPath(P, P.vIn, this.ph); };
// Salto: P termina en el aire y una cesta recoge la canica
Track.prototype.jump = function (P, drop, basketR, noRamp) {
  if (!noRamp) P.seg(44, 0, 0.2, 44, 5);
  const vEnd = this.vEnd(P); const n = P.n - 1; const h = this.ph.h;
  const tx = P.T[n * 3], ty = P.T[n * 3 + 1], tz = P.T[n * 3 + 2];
  const x0 = P.px[n], y0 = P.py[n], z0 = P.pz[n] + h;
  const vz = vEnd * tz, rimZ = P.pz[n] - drop; const dz = z0 - (rimZ + 3);
  const t = (vz + Math.sqrt(vz * vz + 2 * G * dz)) / G;
  const bx = x0 + vEnd * tx * t, by = y0 + vEnd * ty * t;
  const id = this.baskets.length; const r = basketR || 27;
  P.end = { t: 'air', basket: id };
  const h0 = P.st.h; const ox = bx + Math.cos(h0) * (r - 6), oy = by + Math.sin(h0) * (r - 6);
  const Q = this.path(ox, oy, rimZ - 26, h0, -0.07); Q.vIn = 230;
  this.baskets.push({ id, x: bx, y: by, rimZ, r, out: Q.id, from: P.id, vTake: vEnd, tFly: t });
  return Q;
};
// Vuelta al embudo con una curva de Bézier en planta y pendiente suave
Track.prototype.ret = function (P, usedTh, pref) {
  const F = this.funnel, s = P.st, zQlo = F.rimZ + 13; let zQ = zQlo; let best = null;
  // tramos ya construidos, para no chocar con ellos
  const C = 30, hash = new Map();
  for (const O of this.paths) { if (O === P || O.id === this.feeder) continue; const n = O.px.length;
    for (let i = 0; i < n; i += 2) { const x = O.px[i], y = O.py[i], z = O.pz[i]; let nearSw = false; for (const w of this.switches) if (Math.hypot(x - w.x, y - w.y) < 110) nearSw = true; if (nearSw) continue;
      const key = Math.floor(x / C) + ',' + Math.floor(y / C); let a = hash.get(key); if (!a) hash.set(key, a = []); a.push(x, y, z); } }
  const hits = (x, y, z) => { const cx = Math.floor(x / C), cy = Math.floor(y / C);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const a = hash.get((cx + dx) + ',' + (cy + dy)); if (!a) continue;
      for (let k = 0; k < a.length; k += 3) if (Math.hypot(a[k] - x, a[k + 1] - y) < 26 && Math.abs(a[k + 2] - z) < 36) return true; }
    return false; };
  for (let cand = 0; cand < 16 * 5 * 2; cand++) {
    const k = cand % 16, ti = (cand / 16 | 0) % 5, hk = (cand / 80 | 0);
    if (usedTh && (usedTh.has(k) || usedTh.has((k + 1) % 16) || usedTh.has((k + 15) % 16))) continue;
    if (pref != null) { let dk = Math.abs(k - pref) % 16; if (dk > 8) dk = 16 - dk; if (dk > 1) continue; }
    // la vía acaba volando sobre el embudo: punto a 30 mm del centro y dirección hacia dentro (±70°)
    const th = k * PI / 8, rr = 30;
    const Q = [F.x + rr * Math.cos(th), F.y + rr * Math.sin(th)], ta = th + PI + [0, 0.6, -0.6, 1.2, -1.2][ti], tq = [Math.cos(ta), Math.sin(ta)];
    const d = Math.hypot(Q[0] - s.x, Q[1] - s.y); if (d < 90) continue;
    const k1 = Math.min(170, [0.4, 0.28][hk] * d), k2 = Math.min(150, [0.4, 0.3][hk] * d), P0 = [s.x, s.y], P1 = [s.x + Math.cos(s.h) * k1, s.y + Math.sin(s.h) * k1], P2 = [Q[0] - tq[0] * k2, Q[1] - tq[1] * k2];
    const N = 40, pts = []; let len = 0, minR = 1e9;
    for (let j = 0; j <= N; j++) {
      const u = j / N, m = 1 - u, b0 = m * m * m, b1 = 3 * m * m * u, b2 = 3 * m * u * u, b3 = u * u * u;
      pts.push([b0 * P0[0] + b1 * P1[0] + b2 * P2[0] + b3 * Q[0], b0 * P0[1] + b1 * P1[1] + b2 * P2[1] + b3 * Q[1]]);
      if (j) len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]);
    }
    for (let j = 1; j < N; j++) {
      const a = pts[j - 1], b = pts[j], c = pts[j + 1];
      const ab = Math.hypot(b[0] - a[0], b[1] - a[1]), bc = Math.hypot(c[0] - b[0], c[1] - b[1]), ac = Math.hypot(c[0] - a[0], c[1] - a[1]);
      const cr = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      if (cr > 1e-9) minR = Math.min(minR, ab * bc * ac / (2 * cr));
    }
    if (minR < 36) continue;
    // que no pase por encima del embudo ni de la torre
    let bad = false;
    let acc = 0; for (let j = 0; j < N; j++) { const p = pts[j]; if (j) acc += Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1]); if (acc > len - 80) break; if (Math.hypot(p[0] - F.x, p[1] - F.y) < F.rimR + 12) { bad = true; break; } if (Math.hypot(p[0] - this.lift.x, p[1] - this.lift.y) < 26) { bad = true; break; } }
    zQ = clamp(s.z - 0.06 * len, zQlo, zQlo + 150);
    if (!bad) { let acc2 = 0; for (let j = 1; j < N; j++) { const p = pts[j]; acc2 += Math.hypot(p[0] - pts[j - 1][0], p[1] - pts[j - 1][1]); const z = s.z + (zQ - s.z) * acc2 / len;
      if (Math.hypot(p[0] - F.x, p[1] - F.y) < 95 && z > F.rimZ) continue; if (hits(p[0], p[1], z)) { bad = true; break; } } }
    if (bad) continue;
    const cost = len + (minR < 70 ? 120 : 0);
    if (!best || cost < best.cost) best = { cost, pts, len, k, Q, P0, P1, P2 };
  }
  if (!best) return 'nofit';
  zQ = clamp(s.z - 0.06 * best.len, zQlo, zQlo + 150);
  const slope = (s.z - zQ) / best.len;
  if (slope < 0.018) return 'low';
  if (slope > 0.15 && s.z - zQ - 0.15 * best.len > 30) return { high: s.z - zQ - 0.1 * best.len };
  // remuestreo por longitud en planta (curva fina)
  { const { P0, P1, P2, Q } = best; best.pts = []; for (let j = 0; j <= 240; j++) { const u = j / 240, m = 1 - u, b0 = m * m * m, b1 = 3 * m * m * u, b2 = 3 * m * u * u, b3 = u * u * u; best.pts.push([b0 * P0[0] + b1 * P1[0] + b2 * P2[0] + b3 * Q[0], b0 * P0[1] + b1 * P1[1] + b2 * P2[1] + b3 * Q[1]]); } }
  const pts = best.pts, cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
  const Lp = cum[cum.length - 1], n = Math.max(2, Math.round(Lp / DS)); let j = 0;
  const m0 = Math.tan(s.a), m1 = -slope, z0 = s.z, dz = zQ - z0;
  for (let i = 1; i <= n; i++) {
    const l = Lp * i / n; while (j < cum.length - 2 && cum[j + 1] < l) j++;
    const f = (l - cum[j]) / ((cum[j + 1] - cum[j]) || 1);
    const x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f;
    const t = i / n, h00 = 2 * t * t * t - 3 * t * t + 1, h10 = t * t * t - 2 * t * t + t, h01 = -2 * t * t * t + 3 * t * t, h11 = t * t * t - t * t;
    const z = h00 * z0 + h10 * Lp * m0 + h01 * (z0 + dz) + h11 * Lp * m1;
    s.x = x; s.y = y; s.z = z; this.paths[P.id].push(6);
  }
  P.end = { t: 'funnel', th: best.k * PI / 8 }; if (usedTh) usedTh.add(best.k);
  return 'ok';
};
Track.prototype.retAuto = function (P, usedTh, rnd, pref) {
  const F = this.funnel;
  for (let it = 0; it < 9; it++) {
    let r = this.ret(P, usedTh, pref); if (r === 'nofit' && pref != null) r = this.ret(P, usedTh);
    if (r === 'ok') return true; if (r === 'low') return false;
    const st = P.st; let d = Math.atan2(F.y - st.y, F.x - st.x) - st.h; while (d > PI) d -= TAU; while (d < -PI) d += TAU;
    const close = Math.hypot(st.x - F.x, st.y - F.y) < 170;
    let dir = (close ? -1 : 1) * (d >= 0 ? 1 : -1); if (rnd && rnd() < 0.25) dir = -dir;
    if (r === 'nofit') P.seg(90 * PI / 3, dir * PI / 3, -0.05, 30);
    else if (r.high > 40) { const turns = Math.min(3, Math.ceil(r.high / 40)); P.spiral(62, turns, dir, Math.min(40, r.high / turns + 2), this); P.seg(30, 0, -0.05, 30); }
    else P.seg(90 * PI / 3, dir * PI / 3, -0.09, 30);
  }
  return false;
};
// Cálculo final: geometría, velocidades de diseño (en orden de árbol), peralte y semáforo
Track.prototype.finish = function () {
  const order = [], seen = new Set();
  const visit = (id, vIn) => {
    if (seen.has(id)) return; seen.add(id); const P = this.paths[id]; if (vIn != null) P.vIn = vIn;
    finalizeGeom(P); const ve = simPath(P, P.vIn, this.ph); order.push(id);
    if (P.end && P.end.t === 'sw') for (const o of this.switches[P.end.id].out) visit(o, ve);
    if (P.end && P.end.t === 'path') visit(P.end.to, ve);
    if (P.end && P.end.t === 'air') visit(this.baskets[P.end.basket].out, null);
  };
  visit(this.main, this.v0); visit(this.feeder, null);
  for (const P of this.paths) if (!seen.has(P.id)) visit(P.id, null);
  let red = 0, stall = 0;
  for (const P of this.paths) { bankPath(P, true, P.fixedDeg || 0); red += semPath(P, this.tanLim); if (P.stall >= 0) stall++; }
  this.red = red; this.stalls = stall;
  return this;
};
// Comprobaciones de validez (choques entre tramos, límites, física)
Track.prototype.validate = function () {
  if (this.red > 0 || this.stalls > 0) return 'fisica';
  const pts = [], SPAN = this.baskets.length ? 1000 : 900; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  for (const P of this.paths) for (let i = 0; i < P.n; i += 2) {
    const x = P.px[i], y = P.py[i], z = P.pz[i];
    if (z < 14) return 'limites'; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    pts.push([x, y, z, P.id, P.S[i]]);
  }
  for (const b of this.baskets) { x0 = Math.min(x0, b.x - 30); x1 = Math.max(x1, b.x + 30); y0 = Math.min(y0, b.y - 30); y1 = Math.max(y1, b.y + 30); }
  this.bbox = { x0, x1, y0, y1 };
  if (x1 - x0 > SPAN || y1 - y0 > SPAN) return 'limites';
  const near = (p, r) => { for (const s of this.switches) if (Math.hypot(p[0] - s.x, p[1] - s.y, p[2] - s.z) < r) return true; return false; };
  const C = 30, map = new Map();
  for (let k = 0; k < pts.length; k++) { const p = pts[k]; const key = Math.floor(p[0] / C) + ',' + Math.floor(p[1] / C); let a = map.get(key); if (!a) map.set(key, a = []); a.push(k); }
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], cx = Math.floor(p[0] / C), cy = Math.floor(p[1] / C);
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const a = map.get((cx + dx) + ',' + (cy + dy)); if (!a) continue;
      for (const m of a) {
        if (m <= k) continue; const q = pts[m];
        if (p[3] === q[3] && Math.abs(p[4] - q[4]) < 480) continue;
        const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > 25) continue;
        if (Math.abs(p[2] - q[2]) > 34) continue;
        if (near(p, 115) && near(q, 115)) continue;
        if (Math.hypot(p[0] - this.funnel.x, p[1] - this.funnel.y) < 95 && Math.hypot(q[0] - this.funnel.x, q[1] - this.funnel.y) < 95 && p[2] > this.funnel.rimZ && q[2] > this.funnel.rimZ) continue;
        return 'choque';
      }
    }
  }
  // obstáculos: torre y embudo
  const F = this.funnel, Lf = this.lift;
  for (const P of this.paths) for (let i = 0; i < P.n; i += 2) {
    const x = P.px[i], y = P.py[i], z = P.pz[i];
    const dl = Math.hypot(x - Lf.x, y - Lf.y);
    if (dl < 24 && !(P.id === this.main && P.S[i] < 40) && !(P.id === this.feeder)) return 'torre';
    if (dl < 24 && P.id !== this.main && P.id !== this.feeder) return 'torre';
    const df = Math.hypot(x - F.x, y - F.y);
    if (df < F.rimR + 12 && z < F.rimZ + 30 && P.id !== this.feeder && !(P.end && P.end.t === 'funnel' && P.L - P.S[i] < 40)) return 'embudo';
  }
  // tiempo de cada ruta
  let maxT = 0;
  const walk = (id, t) => {
    const P = this.paths[id]; let tt = t; for (let i = 1; i < P.n; i++) tt += (P.S[i] - P.S[i - 1]) / Math.max(30, (P.V[i] + P.V[i - 1]) / 2);
    if (P.end.t === 'sw') for (const o of this.switches[P.end.id].out) walk(o, tt);
    else if (P.end.t === 'air') walk(this.baskets[P.end.basket].out, tt + 1.2);
    else if (P.end.t === 'path') walk(P.end.to, tt);
    else maxT = Math.max(maxT, tt);
  };
  walk(this.main, 0); this.routeT = maxT;
  if (maxT > (this.opt.maxT || 40)) return 'lenta';
  return 'ok';
};
Track.prototype.stats = function () {
  let len = 0, loops = 0, maxBank = 0, minLoop = 1e9; for (const P of this.paths) { len += P.L; maxBank = Math.max(maxBank, P.maxBank || 0); for (let i = 0; i < P.n; i++) if (P.fl[i] === 3) { loops++; } }
  return { len, loops, spirals: this.spirals.length, jumps: this.baskets.length, switches: this.switches.length, bells: this.bells.length, maxBank: maxBank * 180 / PI, H: this.lift.H, loopR: this.loopR || [] };
};
// ---------- Generador aleatorio por semilla: recorrido hexagonal (giros de 60°) ----------
function genAttempt(seed, opt, r) {
  const T = new Track(seed, opt);
  const H = Math.round((360 + r() * 60) / 10) * 10, h0 = Math.floor(r() * 6) * PI / 3, td = r() < 0.5 ? 1 : -1;
  const main = T.setup(H, h0); T.loopR = []; const zQ = T.funnel.rimZ + 13;
  // lados del hexágono que cierra: l0 = l3 + a, l1 = l4 − a, a = l2 − l5
  let l; for (let k = 0; k < 20; k++) { const l2 = 190 + r() * 90, l3 = 190 + r() * 90, l4 = 190 + r() * 90, l5 = 190 + r() * 90, a = l2 - l5; l = [l3 + a, l4 - a, l2, l3, l4, l5]; if (Math.min(...l) > 170) break; l = null; }
  if (!l) return null;
  const RC = 70; // radio de las esquinas
  let loops = 0, spirals = 0, jumps = 0, bells = 0;
  const maxLoops = opt.maxLoops == null ? 2 : opt.maxLoops;
  const nSw = opt.switches != null ? opt.switches : 1 + (r() < 0.45 ? 1 : 0);
  const swLeg = opt.targets ? 5 : 3;
  let P = main;
  const need = (Q) => zQ + 0.04 * (Math.hypot(Q.st.x - T.funnel.x, Q.st.y - T.funnel.y) + 250) + (opt.targets ? 45 + nSw * 12 : 0);
  const pitchFor = (Q, legsLeft) => -clamp((Q.st.z - need(Q)) / Math.max(300, legsLeft * 240), 0.02, 0.06);
  const COST = { loop: 125, spiral: 80, jump: 80, bell: 10, none: 0 };
  const element = (Q, kind, pit) => {
    if (kind === 'loop') {
      Q.seg(140, 0, -0.5, 140); Q.seg(70 + r() * 60, 0, -0.5, 1); Q.seg(90, 0, 0, 90);
      const v = T.vEnd(Q); const Rl = clamp(Math.floor(v * v / (G * (1.55 + 4 / T.ph.den))), 0, 60);
      if (Rl < 30) { Q.seg(40, 0, pit, 40); return Q; } Q.loop(Rl, -td); T.loopR.push(Rl); Q.seg(50, 0, pit, 50); loops++;
    } else if (kind === 'spiral') { Q.spiral(62 + r() * 16, clamp(Math.floor((Q.st.z - need(Q)) / 70), 1, 3), -td, 32, T); Q.seg(30, 0, pit, 30); spirals++; }
    else if (kind === 'jump') { Q.seg(90, 0, -0.3, 90); Q.seg(30, 0, -0.3, 1); const B = T.jump(Q, 46); B.seg(40, 0, pit, 30); jumps++; return B; }
    else if (kind === 'bell') { Q.seg(40, 0, pit, 20); T.bell(Q, -1, -td); Q.seg(40, 0, pit); bells++; }
    return Q;
  };
  const pickKind = (Q) => {
    const ex = Q.st.z - need(Q);
    if (ex > 170 && loops < maxLoops) return 'loop';
    if (ex > 150 && spirals < 1) return 'spiral';
    const k = pickKind0(Q); return ex - COST[k] > 25 ? k : 'none'; };
  const pickKind0 = (Q) => {
    const x = r();
    if (x < 0.42 && loops < maxLoops && Q.st.z > 220) return 'loop';
    if (x < 0.55 && spirals < 1 && Q.st.z > 200) return 'spiral';
    if (x < 0.78 && opt.jumps !== false && jumps < 1 && Q.st.z > 200) return 'jump';
    if (x < 0.75 && bells < 2 && !opt.targets) return 'bell';
    return 'none';
  };
  // tramo inicial (lado 0) y lados siguientes hasta la bifurcación
  main.seg(50, 0, -0.04, 30);
  for (let leg = 0; leg < swLeg; leg++) {
    const pit = pitchFor(P, 6 - leg);
    const len0 = P.px.length;
    if (leg > 0) P.seg(RC * PI / 3 * 1.2, td * PI / 3, pit, 30);
    const kind = leg === 0 ? (r() < 0.5 ? 'bell' : 'none') : pickKind(P);
    const sL = l[leg] - 2 * RC * 0.58;
    P.seg(Math.max(20, sL * 0.25), 0, pit, 30);
    const sx = P.st.x, sy = P.st.y, hh = P.st.h;
    const Q = element(P, opt.targets && kind === 'bell' ? 'none' : kind, pit); if (!Q) return null; P = Q;
    const fwd = (P.st.x - sx) * Math.cos(hh) + (P.st.y - sy) * Math.sin(hh);
    P.seg(Math.max(20, sL * 0.75 - fwd), 0, pit, 30);
  }
  // árbol de bifurcadores: la rama A sigue el hexágono, la B corta por dentro hacia el embudo
  const toF = (Q) => { let d = Math.atan2(T.funnel.y - Q.st.y, T.funnel.x - Q.st.x) - Q.st.h; while (d > PI) d -= TAU; while (d < -PI) d += TAU; return d; };
  let A0 = P, leg = swLeg; const leaves = [];
  if (opt.targets) {
    // clasificador al final: abanico de bifurcadores junto al cuenco
    P.seg(RC * PI / 3 * 1.2, td * PI / 3, -0.04, 30); P.seg(40, 0, -0.04, 30);
    let lv = [{ P, w: 1 }];
    for (let k = 0; k < nSw; k++) {
      let li = 0; for (let j = 1; j < lv.length; j++) if (lv[j].w > lv[li].w) li = j;
      const Lf = lv.splice(li, 1)[0]; const tA = 0.55, [A, B] = T.sw(Lf.P, tA, -tA, k + 1);
      A.seg(60 * tA, tA, -0.045, 20); A.seg(40, 0, -0.045, 20); B.seg(60 * tA, -tA, -0.045, 20); B.seg(40, 0, -0.045, 20);
      A.seg(50 * tA, -tA * 0.7, -0.045, 20); B.seg(50 * tA, tA * 0.7, -0.045, 20);
      lv.splice(li, 0, { P: A, w: Lf.w / 2 }, { P: B, w: Lf.w / 2 });
    }
    for (const L of lv) leaves.push({ P: L.P, kind: 'S' });
    leg = 6; A0 = null;
  } else

  for (let k = 0; k < nSw; k++) {
    if (A0.st.z < 140) return null;
    const dF = toF(A0); const turnB = td * clamp(Math.abs(dF) * 0.8, PI / 3 + 0.5, 2.3);
    const [A, B] = T.sw(A0, td * PI / 3, turnB, k + 1);
    const pitA = pitchFor(A, 6 - leg);
    A.seg(50, 0, pitA, 30); A.seg(RC * PI / 3 * 1.2, td * PI / 3, pitA, 30);
    B.seg(55 * Math.abs(turnB), turnB, -0.04, 30); B.seg(60, 0, -0.04, 30);
    leaves.push({ P: B, kind: 'B' });
    leg++;
    if (k < nSw - 1) { A.seg(Math.max(60, l[leg % 6] - 2 * RC * 0.58), 0, pitA, 30); }
    A0 = A;
  }
  if (A0) leaves.unshift({ P: A0, kind: 'A', leg });
  const used = new Set(); let ci = 0;
  let hx = 0, hy = 0; for (let i = 0; i < main.px.length; i++) { hx += main.px[i]; hy += main.py[i]; } hx /= main.px.length; hy /= main.px.length;
  const baseK = Math.atan2(hy - T.funnel.y, hx - T.funnel.x) / (PI / 8);
  if (opt.targets) { const ah = Math.atan2(leaves[0].P.st.y - T.funnel.y, leaves[0].P.st.x - T.funnel.x) / (PI / 8); leaves.forEach((Lf, i) => { Lf.pref = ((Math.round(ah - td * 0 + (i - (leaves.length - 1) / 2) * -2.5) % 16) + 16) % 16; }); }
  else leaves.forEach((Lf, i) => { Lf.pref = ((Math.round(baseK + (i - (leaves.length - 1) / 2) * 3) % 16) + 16) % 16; });
  for (const Lf of leaves) {
    const L = Lf.P;
    if (Lf.kind === 'A') {
      // sigue el contorno del hexágono hasta acercarse al embudo
      for (let lg = Lf.leg; lg < 6; lg++) {
        const pit = pitchFor(L, 6 - lg);
        if (lg > Lf.leg) L.seg(RC * PI / 3 * 1.2, td * PI / 3, pit, 30);
        if (lg === Lf.leg && L.st.z > 200) { const k = pickKind(L); if (k !== 'jump' && k !== 'none') { L.seg(30, 0, pit, 20); if (!element(L, k === 'bell' && opt.targets ? 'none' : k, pit)) return null; } }
        L.seg(Math.max(40, l[lg % 6] - 2 * RC * 0.58), 0, pit, 30);
        if (Math.hypot(L.st.x - T.funnel.x, L.st.y - T.funnel.y) < 330 && Math.abs(toF(L)) < 1.4) break;
      }
    }
    if (opt.targets) { L.seg(30, 0, -0.045, 20); T.bell(L, ci, -td); L.seg(36, 0, -0.045); L.color = ci; ci++; }
    else if (r() < 0.35) { L.seg(30, 0, -0.045, 20); T.bell(L, -1, -td); L.seg(36, 0, -0.045); }
    if (!T.retAuto(L, used, r, Lf.pref)) return null;
  }
  T.finish();
  const v = T.validate(); T.why = v;
  return v === 'ok' ? T : null;
}
function genTrack(seed, opt) {
  opt = opt || {};
  for (let at = 0; at < 160; at++) {
    const r = mkRng(seed * 7919 + at * 104729 + 17);
    let T = null; try { T = genAttempt(seed, opt, r); } catch (e) { T = null; }
    if (T) { T.attempt = at; return T; }
  }
  return null;
}
// ---------- Simulación en tiempo real (paso fijo) ----------
// Estado de canica: m.mode: 'rail' | 'air' | 'funnel' | 'basket' | 'lift' | 'wait' | 'floor' | 'gone'
function Sim(track) {
  this.T = track; this.ms = []; this.t = 0; this.liftPhase = 0; this.events = []; this.collisions = 0; this.auto = true; this.liftOn = true;
  this.gate = null;
}
Sim.prototype.add = function (opts) {
  const m = Object.assign({ id: this.ms.length, mode: 'wait', path: this.T.feeder, s: 0, v: 0, color: -1, pos: [0, 0, 0], vel: [0, 0, 0], idx: 0, t0: 0, trail: [], stillT: 0, done: false }, opts || {});
  this.ms.push(m); this.place(m); return m;
};
Sim.prototype.idxAt = function (P, s, hint) {
  let i = clamp(hint | 0, 0, P.n - 2);
  while (i < P.n - 2 && P.S[i + 1] < s) i++;
  while (i > 0 && P.S[i] > s) i--;
  return i;
};
Sim.prototype.place = function (m) {
  const T = this.T;
  if (m.mode === 'rail' || m.mode === 'wait') {
    const P = T.paths[m.path]; const s = clamp(m.s, 0, P.L); const i = m.idx = this.idxAt(P, s, m.idx);
    const f = clamp((s - P.S[i]) / ((P.S[i + 1] - P.S[i]) || 1), 0, 1), h = T.ph.h;
    for (let k = 0; k < 3; k++) {
      const a = (k === 0 ? P.px : k === 1 ? P.py : P.pz);
      m.pos[k] = a[i] + (a[i + 1] - a[i]) * f + P.U[i * 3 + k] * h;
    }
  } else if (m.mode === 'lift') { const L = T.lift; m.pos[0] = L.x; m.pos[1] = L.y; m.pos[2] = m.z; }
};
Sim.prototype.nextPath = function (P) {
  const e = P.end; if (!e) return -1;
  if (e.t === 'sw') { const S = this.T.switches[e.id]; return S.out[S.state]; }
  if (e.t === 'path') return e.to; return -1;
};
Sim.prototype.ev = function (type, m, extra) { this.events.push(Object.assign({ type, m: m ? m.id : -1, t: this.t }, extra || {})); };
Sim.prototype.derail = function (m, P, i) {
  m.mode = 'air'; m.target = -1;
  for (let k = 0; k < 3; k++) m.vel[k] = m.v * P.T[i * 3 + k];
  m.derailed = true; this.ev('derail', m, { x: m.pos[0], y: m.pos[1], z: m.pos[2] });
};
Sim.prototype.step = function () {
  const T = this.T, ph = T.ph, dt = DT;
  this.t += dt;
  // ascensor
  if (this.liftOn) this.liftPhase += T.liftSpeed * dt;
  const slot = this.liftPhase >= T.pitch; if (slot) this.liftPhase -= T.pitch;
  const byPath = new Map();
  for (const m of this.ms) {
    if (m.mode === 'rail') {
      const P = T.paths[m.path]; let i = m.idx = this.idxAt(P, m.s, m.idx);
      const tz = P.T[i * 3 + 2];
      const a = -G * tz / ph.den - CRR * Math.sign(m.v) - KD * m.v * Math.abs(m.v);
      m.v += a * dt; if (this.gate && this.gate(m, P)) { m.v = 0; }
      m.s += m.v * dt;
      if (Math.abs(m.v) < 6) m.stillT += dt; else m.stillT = 0;
      // fuerzas: ¿se sale?
      const v2 = m.v * m.v; const fx = v2 * P.K[i * 3], fy = v2 * P.K[i * 3 + 1], fz = v2 * P.K[i * 3 + 2] + G;
      const fu = fx * P.U[i * 3] + fy * P.U[i * 3 + 1] + fz * P.U[i * 3 + 2];
      const fb = Math.abs(fx * P.B[i * 3] + fy * P.B[i * 3 + 1] + fz * P.B[i * 3 + 2]);
      m.fu = fu / G;
      if (fu < -0.03 * G || fb > T.tanLim * Math.max(0, fu) + 0.12 * G) { this.place(m); this.derail(m, P, i); continue; }
      if (P.fl[i] === 3 && !m.lastTop) { m.lastTop = true; this.ev('looptop', m, { v: m.v }); } else if (P.fl[i] !== 3) m.lastTop = false;
      // campanas
      for (const bid of P.bells) { const b = T.bells[bid]; const sb = P.S[b.i]; if (m.s - m.v * dt < sb && m.s >= sb) this.ev('bell', m, { bell: bid }); }
      if (m.s < 0) { m.s = 0; m.v = Math.max(0, m.v); }
      if (m.s >= P.L) {
        const e = P.end;
        if (e.t === 'lift') { m.s = P.L; m.mode = 'wait'; m.v = 0; }
        else if (e.t === 'funnel') { this.place(m); for (let k = 0; k < 3; k++) m.vel[k] = m.v * P.T[(P.n - 1) * 3 + k]; m.mode = 'air'; m.target = -2; this.ev('drop', m, { path: P.id }); }
        else if (e.t === 'air') { this.place(m); for (let k = 0; k < 3; k++) m.vel[k] = m.v * P.T[(P.n - 1) * 3 + k]; m.mode = 'air'; m.target = e.basket; this.ev('takeoff', m); }
        else if (e.t === 'finish') { m.s = P.L; m.v = 0; m.mode = 'wait'; m.done = true; this.ev('finish', m); }
        else {
          const nx = this.nextPath(P); if (e.t === 'sw') this.ev('switch', m, { sw: e.id, out: T.switches[e.id].state });
          m.s -= P.L; m.path = nx; m.idx = 0;
        }
      }
      if (m.mode === 'rail') this.place(m);
    } else if (m.mode === 'wait') {
      const P = T.paths[m.path]; m.idx = this.idxAt(P, m.s, m.idx);
      if (P.end && P.end.t === 'lift') {
        // cola al pie del ascensor
        const tz = P.T[m.idx * 3 + 2]; m.v += (-G * tz / ph.den - CRR) * dt; if (m.v < 0) m.v = 0; m.s = Math.min(P.L, m.s + m.v * dt);
        if (m.s >= P.L - 0.01) { m.v = 0; m.s = P.L; if (slot && this.liftOn && !this.liftBusy) { m.mode = 'lift'; m.z = T.lift.zFoot + 12; this.ev('lift', m); } }
        else { m.mode = 'rail'; }
      }
      this.place(m);
    } else if (m.mode === 'lift') {
      if (this.liftOn) m.z += T.liftSpeed * dt;
      if (m.z >= T.lift.H + T.ph.h) { m.mode = 'rail'; m.path = T.main; m.s = 0.5; m.v = T.v0; m.idx = 0; m.lap = (m.lap || 0) + 1; m.t0 = this.t; m.derailed = false; this.ev('top', m); }
      this.place(m);
    } else if (m.mode === 'air') {
      m.vel[2] -= G * dt; const pz = m.pos[2];
      for (let k = 0; k < 3; k++) m.pos[k] += m.vel[k] * dt;
      if (m.target === -2) {
        const F = T.funnel; m.vel[0] *= 0.93; m.vel[1] *= 0.93;
        if (pz > F.rimZ + 4 && m.pos[2] <= F.rimZ + 4) { m.mode = 'funnel'; m.ft = 0; m.fth = Math.atan2(m.pos[1] - F.y, m.pos[0] - F.x); m.fv = -m.vel[2]; this.ev('funnel', m, { path: m.path, v: -m.vel[2] }); }
      } else if (m.target >= 0) {
        const b = T.baskets[m.target];
        if (pz > b.rimZ + 3 && m.pos[2] <= b.rimZ + 3) {
          const d = Math.hypot(m.pos[0] - b.x, m.pos[1] - b.y);
          if (d <= b.r - 3) { m.mode = 'basket'; m.ft = 0; m.fth = Math.atan2(m.pos[1] - b.y, m.pos[0] - b.x); m.catchD = d; this.ev('catch', m, { basket: b.id, d }); }
          else this.ev('miss', m, { basket: b.id, d });
        }
      }
      if (m.mode === 'air' && m.pos[2] <= MR) {
        m.pos[2] = MR; const sp = Math.hypot(m.vel[0], m.vel[1], m.vel[2]);
        if (Math.abs(m.vel[2]) > 150) this.ev('bounce', m, { x: m.pos[0], y: m.pos[1], v: sp });
        m.vel[2] = -m.vel[2] * 0.35; m.vel[0] *= 0.75; m.vel[1] *= 0.75;
        if (Math.abs(m.vel[2]) < 60) { m.mode = 'floor'; m.ft = 0; m.vel[2] = 0; this.ev('lost', m); }
      }
    } else if (m.mode === 'floor') {
      m.ft += dt; const k = Math.max(0, 1 - 2.5 * dt); m.vel[0] *= k; m.vel[1] *= k; m.pos[0] += m.vel[0] * dt; m.pos[1] += m.vel[1] * dt;
      if (m.ft > 1.6 && this.auto) { this.respawn(m); }
    } else if (m.mode === 'funnel' || m.mode === 'basket') {
      const isF = m.mode === 'funnel'; const F = isF ? T.funnel : T.baskets[m.target];
      const dur = isF ? 1.5 : 0.8; m.ft += dt; const u = Math.min(1, m.ft / dur);
      const r0 = isF ? F.rimR - 8 : F.r - 7, r = 3 + (r0 - 3) * (1 - u) * (1 - u * 0.3);
      m.fth += dt * (isF ? 4 + 14 * u : 6 + 12 * u);
      const zt = isF ? F.rimZ + 4 : F.rimZ + 2, zb = isF ? F.outZ : F.rimZ - 20;
      m.pos[0] = F.x + Math.cos(m.fth) * r; m.pos[1] = F.y + Math.sin(m.fth) * r; m.pos[2] = zt - (zt - zb) * u * u;
      if (u >= 1) {
        const nid = isF ? T.feeder : F.out; const Q = T.paths[nid];
        let free = true; for (const o of this.ms) if (o !== m && o.path === nid && (o.mode === 'rail' || o.mode === 'wait') && o.s < 2.2 * MR) free = false;
        if (free) { m.mode = 'rail'; m.path = nid; m.s = 0; m.v = Q.vIn; m.idx = 0; this.place(m); if (isF) this.ev('home', m); }
        else m.ft = dur;
      }
    }
    if (m.mode === 'rail' || m.mode === 'wait') { let a = byPath.get(m.path); if (!a) byPath.set(m.path, a = []); a.push(m); }
  }
  this.liftBusy = false;
  for (const m of this.ms) if (m.mode === 'lift' && m.z < T.lift.zFoot + 12 + T.pitch * 0.8) this.liftBusy = true;
  // choques 1D en el mismo raíl
  for (const [pid, arr] of byPath) {
    arr.sort((a, b) => a.s - b.s);
    for (let k = 0; k + 1 < arr.length; k++) this.collide(arr[k], arr[k + 1], arr[k + 1].s - arr[k].s, pid);
    const P = T.paths[pid]; const last = arr[arr.length - 1]; const nx = this.nextPath(P);
    if (nx >= 0 && byPath.has(nx)) { const nb = byPath.get(nx); let first = null; for (const o of nb) if (!first || o.s < first.s) first = o; if (first) this.collide(last, first, (P.L - last.s) + first.s, pid); }
  }
};
Sim.prototype.collide = function (a, b, gap, pid) {
  if (gap >= 2 * MR) return;
  const rel = a.v - b.v;
  if (rel > 0) {
    const e = 0.85, avg = (a.v + b.v) / 2; a.v = avg - e * rel / 2; b.v = avg + e * rel / 2;
    if (rel > 25) { this.collisions++; this.ev('clack', a, { v: rel, other: b.id }); }
  }
  const push = (2 * MR - gap);
  if (a.path === b.path) { if (b.mode === 'wait' && b.path === this.T.feeder) a.s -= push; else { a.s -= push / 2; b.s += push / 2; } }
  else a.s -= push;
  if (a.s < 0) a.s = 0;
  this.place(a); this.place(b);
};
Sim.prototype.respawn = function (m) {
  m.mode = 'funnel'; m.ft = 0; m.fth = 0; m.derailed = false; m.path = this.T.feeder; this.ev('respawn', m);
};
// Prueba de una canica sola (para retos): devuelve resultado
function runSolo(track, maxT, setup) {
  const sim = new Sim(track); sim.auto = false;
  const m = sim.add({ mode: 'rail', path: track.main, s: 0.5, v: track.v0 });
  if (setup) setup(sim, m);
  let res = null; const n = Math.round(maxT / DT);
  for (let k = 0; k < n && !res; k++) {
    sim.step();
    for (const e of sim.events) {
      if (e.type === 'derail') res = { ok: false, why: 'derail', t: sim.t };
      else if (e.type === 'funnel') res = { ok: true, t: sim.t };
      else if (e.type === 'catch') m.catchD = e.d;
      else if (e.type === 'miss') res = { ok: false, why: 'miss', t: sim.t, d: e.d };
    }
    sim.events.length = 0;
    if (!res && m.mode === 'rail' && m.stillT > 1.2) res = { ok: false, why: 'stall', t: sim.t };
  }
  if (res) res.catchD = m.catchD;
  return res || { ok: false, why: 'timeout', t: maxT };
}
// ===================== RETOS (circuitos hechos a mano, con un valor ajustable) =====================
function rampDown(P, drop, Lc0) {
  const Lc = Lc0 || 110, Lv = 90; let a = 0.55; let ls = (drop - (Lc + Lv) * Math.sin(a) / 2) / Math.sin(a);
  if (ls < 0) { a = Math.asin(clamp(2 * drop / (Lc + Lv), 0.03, 0.9)); ls = 0; }
  P.seg(Lc, 0, -a, Lc); if (ls > 1) P.seg(ls, 0, -a, 1); P.seg(Lv, 0, 0, Lv);
}
function markFixed(P, i0, i1, deg, kref) { if (!P.fixedBank) P.fixedBank = new Uint8Array(4000); for (let i = i0; i <= i1; i++) P.fixedBank[i] = 1; P.fixedDeg = deg; P.fixedK = kref; }
function closeReto(T, P, pref) { if (!T.retAuto(P, new Set(), null, pref)) return null; T.finish(); T.validate(); return T; }
const RETOS = [
  { id: 1, key: 'r1', p: { k: 'p_ramp', min: 40, max: 260, step: 5, def: 90, unit: 'mm' }, kind: 'min',
    build(h) { const T = new Track(11, {}); const main = T.setup(Math.round(178 + h), 0); main.seg(40, 0, -0.03, 20); rampDown(main, h); main.loop(46, 1); T.loopR = [46];
      main.seg(60, 0, -0.04, 40); main.seg(88 * PI, PI, -0.04, 30); main.seg(140, 0, -0.04, 30); return closeReto(T, main); } },
  { id: 2, key: 'r2', p: { k: 'p_ramp', min: 40, max: 280, step: 5, def: 110, unit: 'mm' }, kind: 'min',
    build(h) { const T = new Track(12, {}); const main = T.setup(Math.round(265 + h), 0); main.seg(40, 0, -0.03, 20); rampDown(main, h); main.loop(44, 1); main.seg(40, 0, -0.03, 30); rampDown(main, 55, 260); main.loop(36, -1); T.loopR = [44, 38];
      main.seg(50, 0, -0.04, 40); main.seg(90 * PI, PI, -0.04, 30); main.seg(200, 0, -0.04, 30); return closeReto(T, main); } },
  { id: 3, key: 'r3', p: { k: 'p_bank', min: 0, max: 70, step: 1, def: 0, unit: '°' }, kind: 'target',
    build(deg) { const T = new Track(13, { tanLim: 0.36 }); const main = T.setup(330, 0); main.seg(40, 0, -0.03, 20); rampDown(main, 120); main.seg(30, 0, -0.02, 20);
      const i0 = main.px.length; main.seg(75 * PI * 1.25, PI, -0.02, 20); const i1 = main.px.length - 1; markFixed(main, i0, i1, deg, 1 / 70);
      main.seg(120, 0, -0.04, 30); return closeReto(T, main); } },
  { id: 4, key: 'r4', p: { k: 'p_ang', min: 0, max: 40, step: 1, def: 8, unit: '°' }, kind: 'target',
    build(ang, nominal) { const T = new Track(14, {}); const main = T.setup(330, 0); main.seg(40, 0, -0.03, 20); rampDown(main, 100); main.seg(60, 0, -0.02, 30);
      main.seg(44, 0, ang * PI / 180, 44, 5);
      if (nominal) { const B = nominal; const Q = T.path(B.ox, B.oy, B.rimZ - 26, 0, -0.07); Q.vIn = 230; const id = T.baskets.length; T.baskets.push({ id, x: B.x, y: B.y, rimZ: B.rimZ, r: 27, out: Q.id, from: main.id }); main.end = { t: 'air', basket: id };
        Q.seg(80, 0, -0.04, 30); Q.seg(85 * PI, PI, -0.04, 30); Q.seg(100, 0, -0.04, 30); return closeReto(T, Q); }
      const Q = T.jump(main, 50, 27, true); Q.seg(80, 0, -0.04, 30); Q.seg(85 * PI, PI, -0.04, 30); Q.seg(100, 0, -0.04, 30); return closeReto(T, Q); } },
  { id: 5, key: 'r5', p: { k: 'p_slope', min: 0.8, max: 5, step: 0.1, def: 3, unit: '%' }, kind: 'time',
    build(pc) { const T = new Track(15, {}); const main = T.setup(330, 0); const a = -Math.atan(pc / 100); main.seg(30, 0, a, 20);
      for (let k = 0; k < 4; k++) { main.seg(470, 0, a, 30); if (k < 3) main.seg(60 * PI * 1.25, (k % 2 ? -1 : 1) * PI, a, 30); }
      return closeReto(T, main); } },
  { id: 6, key: 'r6', p: { k: 'p_rad', min: 24, max: 90, step: 1, def: 70, unit: 'mm' }, kind: 'min',
    build(R) { const T = new Track(16, { tanLim: 0.55 }); const main = T.setup(400, 0); main.seg(40, 0, -0.03, 20); rampDown(main, 60); main.seg(40, 0, -0.04, 30);
      const i0 = main.px.length; main.spiral(R, 3, 1, 34, T); const i1 = main.px.length - 1; markFixed(main, i0, i1, 20, 1 / R);
      main.seg(60, 0, -0.04, 30); return closeReto(T, main); } },
  { id: 7, key: 'r7', p: { k: 'p_gauge', min: 5, max: 13, step: 0.5, def: 7, unit: 'mm' }, kind: 'window',
    build(g) { const T = new Track(17, { gauge: g }); const main = T.setup(330, 0); main.seg(40, 0, -0.03, 20);
      for (let k = 0; k < 4; k++) { main.seg(170, 0, -0.035, 30); main.seg(70 * PI / 3 * 1.25, PI / 3, -0.035, 30); }
      main.seg(150, 0, -0.035, 30); return closeReto(T, main); } },
  { id: 8, key: 'r8', kind: 'route', seed: 160, sw: 1, colors: [0, 1, 1, 0, 1], gap: 3.4 },
  { id: 9, key: 'r9', kind: 'order', seed: 280, sw: 2, colors: [-1, -1, -1], gap: 3.8 },
  { id: 10, key: 'r10', kind: 'race',
    build() { const T = new Track(20, {}); const main = T.setup(330, 0); main.seg(60, 0, -0.03, 20); main.seg(40, 0, -0.03, 20);
      const [A, B] = T.sw(main, 0, 0, 1); const meta = {};
      [[A, 1], [B, -1]].forEach(([P, sd], idx) => {
        P.seg(50, sd * 0.45, 0, 20); P.seg(50, -sd * 0.45, 0, 20); P.seg(20, 0, 0, 1);
        const gate = P.px.length - 1; const s = P.st, x0 = s.x, y0 = s.y, z0 = s.z, h = s.h, Hf = 110, r = Hf / 2, th0 = 0.5, Xf = r * PI - r * (th0 - Math.sin(th0)) ;
        const cyc = (th) => [r * (th - Math.sin(th)) - r * (th0 - Math.sin(th0)), -r * (1 - Math.cos(th)) + r * (1 - Math.cos(th0))];
        const zEnd = cyc(PI)[1];
        const N = 90;
        for (let i = 1; i <= N; i++) {
          let dx, dz; if (idx === 0) { dx = Xf * i / N; dz = zEnd * i / N; } else { const q = cyc(th0 + (PI - th0) * i / N); dx = q[0]; dz = q[1]; }
          s.x = x0 + Math.cos(h) * dx; s.y = y0 + Math.sin(h) * dx; s.z = z0 + dz; P.push(0);
        }
        const fin = P.px.length - 1; s.a = idx === 0 ? Math.atan2(zEnd, Xf) : 0;
        P.seg(80, 0, -0.03, 80); P.seg(40, 0, -0.03, 20); P.seg(85 * PI / 2 * 1.2, sd * PI / 2, -0.04, 30); P.seg(60, 0, -0.04, 30);
        meta[idx] = { gate, fin };
      });
      // ojo: la tortuga de cada rama se cierra por separado
      if (!T.retAuto(A, new Set(), null)) return null; const used = new Set(); if (!T.retAuto(B, used, null)) return null;
      T.finish(); T.validate(); T.race = { A: A.id, B: B.id, gA: meta[0].gate, gB: meta[1].gate, fA: meta[0].fin, fB: meta[1].fin }; return T; } },
];
// Arranque de una canica en lo alto (sin ascensor) y evaluación automática de un intento
function retoRun(T, maxT) { return runSolo(T, maxT || 40); }
function retoCalib(R) {
  if (R.kind === 'min') { // mínimo valor que funciona (bisección)
    let lo = R.p.min, hi = R.p.max; const ok = (v) => { const T = R.build(v); return T && retoRun(T).ok; };
    if (!ok(hi)) return { best: hi };
    for (let k = 0; k < 12; k++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; }
    return { best: Math.ceil(hi / R.p.step) * R.p.step };
  }
  if (R.id === 3) { const T = R.build(0); const P = T.paths[T.main]; let sw = 0, sa = 0; for (let i = 0; i < P.n; i++) if (P.fixedBank && P.fixedBank[i]) { const k = Math.hypot(P.K[i * 3], P.K[i * 3 + 1], P.K[i * 3 + 2]); if (k > 0.8 / 70) { sa += Math.atan(P.V[i] * P.V[i] * k / G); sw++; } } return { best: Math.round(sa / sw * 180 / PI) }; }
  if (R.id === 4) { const T = R.build(22); const b = T.baskets[0]; const Q = T.paths[b.out]; return { nominal: { x: b.x, y: b.y, rimZ: b.rimZ, ox: Q.px[0], oy: Q.py[0] }, best: 22 }; }
  if (R.id === 5) { let tmax = 0, pbest = 0; for (let p = R.p.min; p <= R.p.max + 1e-9; p += R.p.step) { const T = R.build(+p.toFixed(1)); const r = T && retoRun(T, 120); if (r && r.ok && r.t > tmax) { tmax = r.t; pbest = p; } } return { tmax, best: pbest, th: [20, 20 + (tmax - 20) * 0.45, 20 + (tmax - 20) * 0.85] }; }
  if (R.id === 7) { const T = R.build(10.5); const r = retoRun(T, 60); const c = r.t; return { center: c, lo: +(c - 0.3).toFixed(1), hi: +(c + 0.3).toFixed(1), best: 10.5 }; }
  return {};
}
function retoStars(R, cal, v, res) {
  if (!res || !res.ok) return 0;
  if (R.kind === 'min') { const d = v - cal.best; return d <= R.p.step * 3 + 1e-6 ? 3 : d <= R.p.step * 9 + 1e-6 ? 2 : 1; }
  if (R.id === 3) { const d = Math.abs(v - cal.best); return d <= 5 ? 3 : d <= 12 ? 2 : 1; }
  if (R.id === 4) { const d = res.catchD || 0; return d <= 6 ? 3 : d <= 13 ? 2 : 1; }
  if (R.id === 5) { return res.t >= cal.th[2] ? 3 : res.t >= cal.th[1] ? 2 : res.t >= 20 ? 1 : 0; }
  if (R.id === 7) { if (res.t < cal.lo || res.t > cal.hi) return 0; const d = Math.abs(res.t - cal.center); return d <= 0.08 ? 3 : d <= 0.18 ? 2 : 1; }
  return 1;
}
// ===================== TEXTOS (es / va / en) =====================
const TXT = {
  title: { es: 'SPACE RAIL', va: 'SPACE RAIL', en: 'SPACE RAIL' },
  sub: { es: 'Montaña rusa de canicas · alambre de acero', va: 'Muntanya russa de bales · filferro d\'acer', en: 'Steel-wire marble coaster' },
  m_cont: { es: 'Contemplar', va: 'Contemplar', en: 'Watch' },
  m_cont_d: { es: 'Circuito al azar por semilla. Varias canicas, cámara a bordo y de cine. Pulsa el dado.', va: 'Circuit a l\'atzar per llavor. Diverses bales, càmera a bord i de cine. Prem el dau.', en: 'Random circuit from a seed. Several marbles, on-board and cinema cameras. Roll the die.' },
  m_arc: { es: 'Arcade', va: 'Arcade', en: 'Arcade' },
  m_arc_d: { es: 'Acciona los bifurcadores a tiempo: cada canica de color a su campana. 6 niveles.', va: 'Acciona els bifurcadors a temps: cada bala de color a la seua campana. 6 nivells.', en: 'Flip the switches in time: each coloured marble to its bell. 6 levels.' },
  m_ret: { es: 'Retos', va: 'Reptes', en: 'Challenges' },
  m_ret_d: { es: '10 retos cortos de física con estrellas: looping, peralte, salto, ancho de vía…', va: '10 reptes curts de física amb estreles: looping, peralt, salt, ample de via…', en: '10 short physics challenges with stars: loop, banking, jump, gauge…' },
  menu: { es: 'Menú', va: 'Menú', en: 'Menu' },
  b_pause: { es: 'Pausa', va: 'Pausa', en: 'Pause' },
  b_play: { es: 'Seguir', va: 'Seguir', en: 'Resume' },
  b_restart: { es: 'Reiniciar', va: 'Reiniciar', en: 'Restart' },
  b_cam: { es: 'Cámara', va: 'Càmera', en: 'Camera' },
  b_snd: { es: 'Sonido', va: 'So', en: 'Sound' },
  b_mus: { es: 'Música', va: 'Música', en: 'Music' },
  b_keys: { es: 'Teclas', va: 'Tecles', en: 'Keys' },
  b_full: { es: 'Pantalla', va: 'Pantalla', en: 'Screen' },
  b_exit: { es: 'Salir', va: 'Eixir', en: 'Exit' },
  b_lang: { es: 'Idioma', va: 'Idioma', en: 'Language' },
  b_dice: { es: 'Dado', va: 'Dau', en: 'Dice' },
  b_more: { es: 'Más', va: 'Més', en: 'More' },
  b_less: { es: 'Menos', va: 'Menys', en: 'Fewer' },
  b_sem: { es: 'Semáforo', va: 'Semàfor', en: 'Traffic light' },
  b_slow: { es: 'Lenta', va: 'Lenta', en: 'Slow-mo' },
  t_pause: { es: 'Pausa o reanuda el juego (Espacio)', va: 'Pausa o reprén el joc (Espai)', en: 'Pause or resume (Space)' },
  t_restart: { es: 'Vuelve a empezar este circuito, nivel o reto (R)', va: 'Torna a començar aquest circuit, nivell o repte (R)', en: 'Restart this circuit, level or challenge (R)' },
  t_cam: { es: 'Cambia de cámara: libre (aérea), cine (seguimiento) o a bordo de la canica (C)', va: 'Canvia de càmera: lliure (aèria), cine (seguiment) o a bord de la bala (C)', en: 'Switch camera: free (aerial), cinema (follow) or on board the marble (C)' },
  t_snd: { es: 'Activa o silencia los efectos de sonido (N)', va: 'Activa o silencia els efectes de so (N)', en: 'Toggle sound effects (N)' },
  t_mus: { es: 'Activa o quita la música suave de fondo (M)', va: 'Activa o lleva la música suau de fons (M)', en: 'Toggle soft background music (M)' },
  t_keys: { es: 'Muestra u oculta la tarjeta de teclas (H)', va: 'Mostra o amaga la targeta de tecles (H)', en: 'Show or hide the keys card (H)' },
  t_full: { es: 'Pantalla completa (F)', va: 'Pantalla completa (F)', en: 'Full screen (F)' },
  t_exit: { es: 'Cierra el juego y vuelve al programa (Esc)', va: 'Tanca el joc i torna al programa (Esc)', en: 'Close the game and return (Esc)' },
  t_lang: { es: 'Cambia el idioma: castellano, valenciano o inglés', va: 'Canvia l\'idioma: castellà, valencià o anglés', en: 'Change language: Spanish, Valencian or English' },
  t_dice: { es: 'Tira el dado: genera un circuito cerrado nuevo y válido con otra semilla (D)', va: 'Tira el dau: genera un circuit tancat nou i vàlid amb una altra llavor (D)', en: 'Roll the die: build a new valid closed circuit from another seed (D)' },
  t_more: { es: 'Añade una canica al circuito (+)', va: 'Afig una bala al circuit (+)', en: 'Add a marble (+)' },
  t_less: { es: 'Quita una canica del circuito (−)', va: 'Lleva una bala del circuit (−)', en: 'Remove a marble (−)' },
  t_sem: { es: 'Semáforo de física pintado sobre el raíl: azul sobrada, naranja justa, rojo se sale (S)', va: 'Semàfor de física pintat sobre el rail: blau sobrada, taronja justa, roig s\'ix (S)', en: 'Physics traffic light on the rail: blue plenty, orange tight, red flies off (S)' },
  t_slow: { es: 'Cámara lenta para ver bien la física (L)', va: 'Càmera lenta per a veure bé la física (L)', en: 'Slow motion to watch the physics (L)' },
  t_menu: { es: 'Vuelve al menú de modos', va: 'Torna al menú de modes', en: 'Back to the modes menu' },
  t_resetpos: { es: 'Restaurar la posición inicial de esta ventana', va: 'Restaurar la posició inicial d\'aquesta finestra', en: 'Restore this panel\'s initial position' },
  t_hide: { es: 'Ocultar esta tarjeta', va: 'Amagar aquesta targeta', en: 'Hide this card' },
  t_sw: { es: 'Bifurcador {0}: clic (o tecla {0}) para cambiar de vía', va: 'Bifurcador {0}: clic (o tecla {0}) per a canviar de via', en: 'Switch {0}: click (or key {0}) to change track' },
  t_seed: { es: 'Semilla del circuito: el mismo número da siempre el mismo circuito', va: 'Llavor del circuit: el mateix número dona sempre el mateix circuit', en: 'Circuit seed: the same number always gives the same circuit' },
  t_card: { es: 'Arrastra la cabecera para mover la tarjeta', va: 'Arrossega la capçalera per a moure la targeta', en: 'Drag the header to move the card' },
  cam_free: { es: 'Libre', va: 'Lliure', en: 'Free' },
  cam_cine: { es: 'Cine', va: 'Cine', en: 'Cinema' },
  cam_board: { es: 'A bordo', va: 'A bord', en: 'On board' },
  keys: { es: 'Teclas y ratón', va: 'Tecles i ratolí', en: 'Keys and mouse' },
  k_space: { es: 'Pausa / seguir', va: 'Pausa / seguir', en: 'Pause / resume' },
  k_r: { es: 'Reiniciar', va: 'Reiniciar', en: 'Restart' },
  k_c: { es: 'Cámara: libre · cine · a bordo', va: 'Càmera: lliure · cine · a bord', en: 'Camera: free · cinema · on board' },
  k_v: { es: 'Seguir otra canica', va: 'Seguir una altra bala', en: 'Follow another marble' },
  k_d: { es: 'Dado: circuito nuevo', va: 'Dau: circuit nou', en: 'Dice: new circuit' },
  k_pm: { es: 'Más / menos canicas', va: 'Més / menys bales', en: 'More / fewer marbles' },
  k_123: { es: 'Bifurcadores 1, 2, 3', va: 'Bifurcadors 1, 2, 3', en: 'Switches 1, 2, 3' },
  k_s: { es: 'Semáforo de física', va: 'Semàfor de física', en: 'Physics traffic light' },
  k_l: { es: 'Cámara lenta', va: 'Càmera lenta', en: 'Slow motion' },
  k_enter: { es: 'Soltar (retos) / continuar', va: 'Soltar (reptes) / continuar', en: 'Release (challenges) / continue' },
  k_h: { es: 'Mostrar / ocultar teclas', va: 'Mostrar / amagar tecles', en: 'Show / hide keys' },
  k_f: { es: 'Pantalla completa', va: 'Pantalla completa', en: 'Full screen' },
  k_mn: { es: 'Música / sonido', va: 'Música / so', en: 'Music / sound' },
  k_esc: { es: 'Salir', va: 'Eixir', en: 'Exit' },
  k_wheel: { es: 'Rueda: zoom', va: 'Roda: zoom', en: 'Wheel: zoom' },
  k_rmb: { es: 'Botón derecho: orbitar', va: 'Botó dret: orbitar', en: 'Right button: orbit' },
  k_mmb: { es: 'Rueda pulsada: desplazar · doble clic: encuadrar', va: 'Roda premuda: desplaçar · doble clic: enquadrar', en: 'Middle drag: pan · double click: frame all' },
  k_lmb: { es: 'Clic en un bifurcador: cambiar vía', va: 'Clic en un bifurcador: canviar via', en: 'Click a switch: change track' },
  mouse: { es: 'Ratón', va: 'Ratolí', en: 'Mouse' },
  sem_t: { es: 'Semáforo de física', va: 'Semàfor de física', en: 'Physics traffic light' },
  sem_b: { es: 'azul: va sobrada', va: 'blau: va sobrada', en: 'blue: plenty of grip' },
  sem_o: { es: 'naranja: justa', va: 'taronja: justa', en: 'orange: tight' },
  sem_r: { es: 'rojo: se sale', va: 'roig: s\'ix', en: 'red: flies off' },
  seed: { es: 'Semilla', va: 'Llavor', en: 'Seed' },
  marbles: { es: 'canicas', va: 'bales', en: 'marbles' },
  info_geo: { es: 'Hélice del ascensor: paso {0} mm · lados a 60° (hexágono) · {1} looping(s) · peralte máx. {2}° · {3} m de raíl', va: 'Hèlix de l\'ascensor: pas {0} mm · costats a 60° (hexàgon) · {1} looping(s) · peralt màx. {2}° · {3} m de rail', en: 'Lift helix: pitch {0} mm · 60° sides (hexagon) · {1} loop(s) · max bank {2}° · {3} m of rail' },
  info_loop: { es: 'Looping R = {0} mm: corona si v² ≥ g·R → v ≥ {1} mm/s', va: 'Looping R = {0} mm: corona si v² ≥ g·R → v ≥ {1} mm/s', en: 'Loop R = {0} mm: crowns if v² ≥ g·R → v ≥ {1} mm/s' },
  level: { es: 'NIVEL', va: 'NIVELL', en: 'LEVEL' },
  ready: { es: '¿Listo?', va: 'Preparat?', en: 'Ready?' },
  go: { es: '¡Ya!', va: 'Ja!', en: 'Go!' },
  goal: { es: 'OBJETIVO', va: 'OBJECTIU', en: 'GOAL' },
  lives: { es: 'VIDAS', va: 'VIDES', en: 'LIVES' },
  score: { es: 'PUNTOS', va: 'PUNTS', en: 'SCORE' },
  record: { es: 'RÉCORD', va: 'RÈCORD', en: 'RECORD' },
  newrec: { es: '¡NUEVO RÉCORD!', va: 'NOU RÈCORD!', en: 'NEW RECORD!' },
  combo: { es: 'Combo', va: 'Combo', en: 'Combo' },
  next: { es: 'Próxima', va: 'Pròxima', en: 'Next' },
  arc_help: { es: 'Cada canica de color a su campana: pulsa 1, 2, 3 o haz clic en el bifurcador antes de que llegue.', va: 'Cada bala de color a la seua campana: prem 1, 2, 3 o fes clic en el bifurcador abans que arribe.', en: 'Each coloured marble to its bell: press 1, 2, 3 or click the switch before it arrives.' },
  good: { es: '¡Bien!', va: 'Bé!', en: 'Nice!' },
  wrong: { es: '¡Campana equivocada!', va: 'Campana equivocada!', en: 'Wrong bell!' },
  derailed: { es: '¡Descarrilada!', va: 'Descarrilada!', en: 'Derailed!' },
  crowned: { es: '¡Corona!', va: 'Corona!', en: 'Crowned!' },
  lvl_ok: { es: '¡Nivel superado!', va: 'Nivell superat!', en: 'Level cleared!' },
  lvl_ko: { es: 'Fin de la partida', va: 'Fi de la partida', en: 'Game over' },
  champion: { es: '¡CAMPEÓN DEL SPACE RAIL!', va: 'CAMPIÓ DEL SPACE RAIL!', en: 'SPACE RAIL CHAMPION!' },
  again: { es: 'Otra vez', va: 'Una altra volta', en: 'Again' },
  nextb: { es: 'Siguiente', va: 'Següent', en: 'Next' },
  exitb: { es: 'Salir', va: 'Eixir', en: 'Exit' },
  r_deliv: { es: 'Entregas correctas', va: 'Entregues correctes', en: 'Correct deliveries' },
  r_combo: { es: 'Bonus de combo', va: 'Bonus de combo', en: 'Combo bonus' },
  r_lives: { es: 'Vidas que quedan', va: 'Vides que queden', en: 'Lives left' },
  r_time: { es: 'Bonus de tiempo', va: 'Bonus de temps', en: 'Time bonus' },
  total: { es: 'TOTAL', va: 'TOTAL', en: 'TOTAL' },
  levels: { es: 'Niveles', va: 'Nivells', en: 'Levels' },
  locked: { es: 'Bloqueado: consigue al menos una estrella en el anterior', va: 'Bloquejat: aconsegueix almenys una estrela en l\'anterior', en: 'Locked: get at least one star in the previous one' },
  play: { es: 'Jugar', va: 'Jugar', en: 'Play' },
  release: { es: '¡Soltar!', va: 'Soltar!', en: 'Release!' },
  t_release: { es: 'Suelta la canica desde lo alto de la torre (Intro)', va: 'Solta la bala des de dalt de la torre (Intro)', en: 'Release the marble from the top of the tower (Enter)' },
  t_param: { es: 'Ajusta este valor y suelta la canica para comprobarlo', va: 'Ajusta aquest valor i solta la bala per a comprovar-ho', en: 'Adjust this value and release the marble to test it' },
  reto: { es: 'RETO', va: 'REPTE', en: 'CHALLENGE' },
  r_ok: { es: '¡Reto superado!', va: 'Repte superat!', en: 'Challenge passed!' },
  r_ko: { es: 'Todavía no…', va: 'Encara no…', en: 'Not yet…' },
  why_derail: { es: 'La canica se ha salido del raíl.', va: 'La bala ha eixit del rail.', en: 'The marble left the rail.' },
  why_stall: { es: 'La canica se ha parado: le falta pendiente.', va: 'La bala s\'ha parat: li falta pendent.', en: 'The marble stopped: not enough slope.' },
  why_miss: { es: 'No ha caído en la cesta.', va: 'No ha caigut en la cistella.', en: 'It missed the basket.' },
  why_slowt: { es: 'Ha tardado {0} s: necesita más de {1} s.', va: 'Ha tardat {0} s: necessita més de {1} s.', en: 'It took {0} s: it needs more than {1} s.' },
  why_win: { es: 'Ha tardado {0} s: tenía que llegar entre {1} y {2} s.', va: 'Ha tardat {0} s: havia d\'arribar entre {1} i {2} s.', en: 'It took {0} s: it had to arrive between {1} and {2} s.' },
  why_order: { es: 'Campanas en orden: {0} de 3.', va: 'Campanes en ordre: {0} de 3.', en: 'Bells in order: {0} of 3.' },
  why_route: { es: 'Canicas en su campana: {0} de {1}.', va: 'Bales en la seua campana: {0} de {1}.', en: 'Marbles in their bell: {0} of {1}.' },
  why_guess_ok: { es: '¡Bien visto! Ha ganado la {0}.', va: 'Ben vist! Ha guanyat la {0}.', en: 'Well spotted! {0} won.' },
  why_guess_ko: { es: 'Ha ganado la {0}. ¡La curva baja antes y coge velocidad!', va: 'Ha guanyat la {0}. La corba baixa abans i agafa velocitat!', en: '{0} won. The curve drops first and gains speed!' },
  t_arrive: { es: 'Tiempo: {0} s', va: 'Temps: {0} s', en: 'Time: {0} s' },
  catchd: { es: 'Ha caído a {0} mm del centro de la cesta.', va: 'Ha caigut a {0} mm del centre de la cistella.', en: 'It landed {0} mm from the basket centre.' },
  best_hint: { es: 'Afina más para conseguir 3 estrellas.', va: 'Afina més per a aconseguir 3 estreles.', en: 'Fine-tune it for 3 stars.' },
  pick_a: { es: 'Recta', va: 'Recta', en: 'Straight' },
  pick_b: { es: 'Curva', va: 'Corba', en: 'Curve' },
  t_pick: { es: 'Apuesta por la vía que crees que llegará antes', va: 'Aposta per la via que creus que arribarà abans', en: 'Bet on the track you think will arrive first' },
  // retos
  r1: { es: 'Corona el looping', va: 'Corona el looping', en: 'Crown the loop' },
  r1d: { es: 'Ajusta la altura de la rampa. Con poca, no corona; con la justa, 3 estrellas. En lo alto hace falta v² ≥ g·R.', va: 'Ajusta l\'altura de la rampa. Amb poca, no corona; amb la justa, 3 estreles. Dalt cal v² ≥ g·R.', en: 'Set the ramp height. Too low and it won\'t crown; just enough for 3 stars. At the top it needs v² ≥ g·R.' },
  r2: { es: 'Doble looping', va: 'Doble looping', en: 'Double loop' },
  r2d: { es: 'Dos loopings seguidos y el segundo más bajo. Busca la rampa mínima que corone los dos.', va: 'Dos loopings seguits i el segon més baix. Busca la rampa mínima que corone els dos.', en: 'Two loops in a row. Find the lowest ramp that crowns both.' },
  r3: { es: 'Peralte justo', va: 'Peralt just', en: 'Right banking' },
  r3d: { es: 'Curva rápida de 180°. Inclina el raíl (peralte) para que la canica no salga despedida.', va: 'Corba ràpida de 180°. Inclina el rail (peralt) perquè la bala no isca disparada.', en: 'Fast 180° curve. Tilt the rail (bank) so the marble doesn\'t fly off.' },
  r4: { es: 'El salto', va: 'El salt', en: 'The jump' },
  r4d: { es: 'Elige el ángulo de la rampa de salida para que la canica vuele y caiga en el centro de la cesta.', va: 'Tria l\'angle de la rampa d\'eixida perquè la bala vole i caiga al centre de la cistella.', en: 'Choose the take-off angle so the marble flies into the middle of the basket.' },
  r5: { es: 'Más de 20 segundos', va: 'Més de 20 segons', en: 'Over 20 seconds' },
  r5d: { es: 'Ajusta la pendiente del zigzag para que tarde más de 20 s… sin pararse.', va: 'Ajusta el pendent del zig-zag perquè tarde més de 20 s… sense parar-se.', en: 'Set the zigzag slope so it takes over 20 s… without stopping.' },
  r6: { es: 'Espiral ceñida', va: 'Espiral cenyida', en: 'Tight spiral' },
  r6d: { es: 'Espiral de 3 vueltas con peralte fijo de 20°. Hazla lo más cerrada posible sin que se salga.', va: 'Espiral de 3 voltes amb peralt fix de 20°. Fes-la el més tancada possible sense que isca.', en: '3-turn spiral with a fixed 20° bank. Make it as tight as possible without derailing.' },
  r7: { es: 'Ancho de vía', va: 'Ample de via', en: 'Track gauge' },
  r7d: { es: 'Cuanto más separados los raíles, más despacio rueda la canica. Haz que llegue entre {0} y {1} s.', va: 'Com més separats els rails, més a poc a poc roda la bala. Fes que arribe entre {0} i {1} s.', en: 'The wider the rails, the slower the marble rolls. Make it arrive between {0} and {1} s.' },
  r8: { es: 'Bifurcador a tiempo', va: 'Bifurcador a temps', en: 'Switch in time' },
  r8d: { es: 'Bajan 5 canicas de colores. Manda cada una a la campana de su color con el bifurcador (1 o clic).', va: 'Baixen 5 bales de colors. Envia cada una a la campana del seu color amb el bifurcador (1 o clic).', en: '5 coloured marbles come down. Send each one to its bell with the switch (1 or click).' },
  r9: { es: 'Campanas en orden', va: 'Campanes en ordre', en: 'Bells in order' },
  r9d: { es: 'Toca do, mi y sol en este orden con tres canicas y dos bifurcadores (1, 2).', va: 'Toca do, mi i sol en aquest ordre amb tres bales i dos bifurcadors (1, 2).', en: 'Play C, E and G in order with three marbles and two switches (1, 2).' },
  r10: { es: 'La carrera', va: 'La carrera', en: 'The race' },
  r10d: { es: 'Dos canicas salen a la vez: una por la recta y otra por la curva. ¿Cuál llega antes? Apuesta.', va: 'Dues bales ixen alhora: una per la recta i una altra per la corba. Quina arriba abans? Aposta.', en: 'Two marbles start together: one on the straight, one on the curve. Which arrives first? Bet.' },
  p_ramp: { es: 'Altura de la rampa', va: 'Altura de la rampa', en: 'Ramp height' },
  p_bank: { es: 'Peralte', va: 'Peralt', en: 'Bank angle' },
  p_ang: { es: 'Ángulo de salida', va: 'Angle d\'eixida', en: 'Take-off angle' },
  p_slope: { es: 'Pendiente', va: 'Pendent', en: 'Slope' },
  p_rad: { es: 'Radio de la espiral', va: 'Radi de l\'espiral', en: 'Spiral radius' },
  p_gauge: { es: 'Ancho de vía', va: 'Ample de via', en: 'Gauge' },
  stars: { es: 'Estrellas', va: 'Estreles', en: 'Stars' },
  cols: { es: 'naranja|azul|rosa|violeta', va: 'taronja|blau|rosa|violeta', en: 'orange|blue|pink|violet' },
  notes: { es: 'do|mi|sol', va: 'do|mi|sol', en: 'C|E|G' },
  loading: { es: 'Montando el circuito…', va: 'Muntant el circuit…', en: 'Building the circuit…' },
  touch: { es: 'Arrastra: orbitar · pellizca: zoom · toca un bifurcador', va: 'Arrossega: orbitar · pessiga: zoom · toca un bifurcador', en: 'Drag: orbit · pinch: zoom · tap a switch' },
};
let LANG = 'es';
function tr(k) { const e = TXT[k]; let s = e ? (e[LANG] || e.es) : k; for (let i = 1; i < arguments.length; i++) s = s.split('{' + (i - 1) + '}').join(arguments[i]); return s; }
const LS = {
  get(k, d) { try { const v = localStorage.getItem('ig3d_mj_srail_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ig3d_mj_srail_' + k, JSON.stringify(v)); } catch (e) { } }
};
// ===================== SONIDO (WebAudio, todo sintetizado; registro medio-grave) =====================
function Audio0() {
  this.ctx = null; this.sfxOn = LS.get('snd', true); this.musOn = LS.get('mus', false); this.nodes = [];
}
Audio0.prototype.init = function () {
  if (this.ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createGain(); this.master.gain.value = 0.9; this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.gain.value = this.sfxOn ? 1 : 0; this.sfx.connect(this.master);
    this.mus = c.createGain(); this.mus.gain.value = this.musOn ? 0.5 : 0; this.mus.connect(this.master);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; this.noise = buf;
    // zumbido grave del motor del ascensor
    const o1 = c.createOscillator(), o2 = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
    o1.type = 'sawtooth'; o1.frequency.value = 47; o2.type = 'sine'; o2.frequency.value = 94;
    lp.type = 'lowpass'; lp.frequency.value = 170; g.gain.value = 0;
    o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(this.sfx); o1.start(); o2.start(); this.humG = g;
    // rodadura: ruido filtrado con la velocidad
    const ns = c.createBufferSource(); ns.buffer = buf; ns.loop = true;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 300; bp.Q.value = 1.6;
    const lp2 = c.createBiquadFilter(); lp2.type = 'lowpass'; lp2.frequency.value = 1400;
    const rg = c.createGain(); rg.gain.value = 0; ns.connect(bp); bp.connect(lp2); lp2.connect(rg); rg.connect(this.sfx); ns.start();
    this.rollG = rg; this.rollF = bp;
    // silbido según la velocidad (seno suave medio)
    const wo = c.createOscillator(), wg = c.createGain(); wo.type = 'sine'; wo.frequency.value = 300; wg.gain.value = 0; wo.connect(wg); wg.connect(this.sfx); wo.start();
    this.whO = wo; this.whG = wg;
    this.nodes.push(o1, o2, ns, wo);
  } catch (e) { this.ctx = null; }
};
Audio0.prototype.t = function () { return this.ctx.currentTime; };
Audio0.prototype.env = function (node, t0, a, peak, d) {
  const g = this.ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  node.connect(g); return g;
};
Audio0.prototype.tone = function (type, f0, f1, dur, peak, dest, delay) {
  if (!this.ctx) return; const c = this.ctx, t0 = c.currentTime + (delay || 0); const o = c.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t0); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = this.env(o, t0, 0.008, peak, dur); g.connect(dest || this.sfx); o.start(t0); o.stop(t0 + dur + 0.05);
};
Audio0.prototype.noiseHit = function (f, q, dur, peak, delay) {
  if (!this.ctx) return; const c = this.ctx, t0 = c.currentTime + (delay || 0); const s = c.createBufferSource(); s.buffer = this.noise;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; s.connect(bp);
  const g = this.env(bp, t0, 0.003, peak, dur); g.connect(this.sfx); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
};
Audio0.prototype.btn = function () { this.tone('sine', 196, 150, 0.12, 0.22); this.tone('triangle', 98, 90, 0.1, 0.12); this.noiseHit(700, 1.2, 0.03, 0.05); };
Audio0.prototype.clack = function (v) { const k = Math.min(1, v / 900); this.noiseHit(1100 + 300 * Math.random(), 4, 0.04, 0.05 + 0.2 * k); this.tone('sine', 820, 760, 0.05, 0.03 + 0.06 * k); };
Audio0.prototype.bell = function (f, vol) {
  if (!this.ctx) return; const parts = [[0.5, 0.5, 2.6], [1, 1, 2.2], [1.19, 0.35, 1.4], [1.56, 0.3, 1.0], [2.0, 0.22, 0.8], [2.74, 0.12, 0.5]];
  for (const p of parts) this.tone('sine', f * p[0], f * p[0], p[2], 0.09 * p[1] * (vol || 1));
};
Audio0.prototype.good = function (n) { const b = 262 * Math.pow(2, Math.min(n, 8) / 12); [1, 1.26, 1.5].forEach((m, i) => this.tone('triangle', b * m, b * m, 0.22, 0.12, null, i * 0.07)); };
Audio0.prototype.bad = function () { this.tone('triangle', 150, 92, 0.42, 0.2); this.tone('sine', 75, 60, 0.4, 0.16); };
Audio0.prototype.blip = function (hi) { this.tone('sine', hi ? 392 : 262, hi ? 392 : 262, 0.18, 0.18); this.tone('triangle', hi ? 196 : 131, hi ? 196 : 131, 0.18, 0.08); };
Audio0.prototype.thud = function (v) { const k = Math.min(1, v / 1500); this.tone('sine', 110, 55, 0.18, 0.12 + 0.2 * k); this.noiseHit(500, 1, 0.08, 0.08 * k + 0.03); };
Audio0.prototype.spark = function () { this.noiseHit(1600, 2, 0.12, 0.1); this.tone('sawtooth', 220, 110, 0.2, 0.05); };
Audio0.prototype.rattle = function () { for (let i = 0; i < 6; i++) this.noiseHit(900 + i * 60, 5, 0.03, 0.06 * (1 - i / 7), i * 0.09 + Math.random() * 0.04); };
Audio0.prototype.whoosh = function () {
  if (!this.ctx) return; const c = this.ctx, t0 = c.currentTime; const s = c.createBufferSource(); s.buffer = this.noise;
  const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 2; bp.frequency.setValueAtTime(220, t0); bp.frequency.exponentialRampToValueAtTime(700, t0 + 0.35); bp.frequency.exponentialRampToValueAtTime(260, t0 + 0.8);
  s.connect(bp); const g = this.env(bp, t0, 0.12, 0.14, 0.7); g.connect(this.sfx); s.start(t0); s.stop(t0 + 1);
};
Audio0.prototype.fanfare = function () { const seq = [196, 247, 294, 392, 294, 392, 494, 587]; seq.forEach((f, i) => { this.tone('triangle', f, f, 0.4, 0.13, null, i * 0.12); this.tone('sine', f / 2, f / 2, 0.4, 0.08, null, i * 0.12); }); };
Audio0.prototype.setHum = function (on) { if (!this.ctx) return; this.humG.gain.setTargetAtTime(on ? 0.05 : 0, this.ctx.currentTime, 0.15); };
Audio0.prototype.setRoll = function (sum, vmax) {
  if (!this.ctx) return; const t = this.ctx.currentTime;
  this.rollG.gain.setTargetAtTime(Math.min(0.11, sum / 16000), t, 0.08); this.rollF.frequency.setTargetAtTime(180 + vmax * 0.32, t, 0.08);
  this.whO.frequency.setTargetAtTime(170 + vmax * 0.22, t, 0.1); this.whG.gain.setTargetAtTime(Math.min(0.025, Math.max(0, vmax - 500) / 40000), t, 0.1);
};
Audio0.prototype.setSfx = function (on) { this.sfxOn = on; LS.set('snd', on); if (this.ctx) this.sfx.gain.setTargetAtTime(on ? 1 : 0, this.ctx.currentTime, 0.05); };
Audio0.prototype.setMus = function (on) { this.musOn = on; LS.set('mus', on); if (this.ctx) this.mus.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.2); };
// música suave: acordes graves en triángulo y un arpegio lento
const CHORDS = [[110, 131, 165, 196], [87.3, 110, 131, 165], [131, 165, 196, 247], [98, 123, 147, 185]];
Audio0.prototype.musicTick = function (beat) {
  if (!this.ctx || !this.musOn) return; const c = this.ctx, t0 = c.currentTime + 0.05, ch = CHORDS[Math.floor(beat / 8) % 4];
  if (beat % 8 === 0) for (const f of ch.slice(0, 3)) {
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; o.connect(lp);
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.06, t0 + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2);
    lp.connect(g); g.connect(this.mus); o.start(t0); o.stop(t0 + 3.3);
  }
  const f = ch[[0, 2, 1, 3, 2, 1, 3, 2][beat % 8]] * 2;
  const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f; const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.045, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
  o.connect(g); g.connect(this.mus); o.start(t0); o.stop(t0 + 0.4);
};
Audio0.prototype.close = function () { try { for (const n of this.nodes) n.stop(); this.ctx && this.ctx.close(); } catch (e) { } this.ctx = null; };
// ===================== DIBUJO 3D =====================
const COLS = [0xff9127, 0x3d8bff, 0xe0457b, 0x9b6bff];
const SEMC = [[0.25, 0.55, 1.0], [1.0, 0.55, 0.15], [1.0, 0.16, 0.12]];
function makeEnv(renderer) {
  const sc = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 60), new THREE.MeshBasicMaterial({ color: 0x2a2a28, side: THREE.BackSide }));
  sc.add(room);
  const panel = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.material.color.multiplyScalar(k); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  panel(30, 6, 0, 14, 0, 0xfff4e6, 3.2); panel(12, 12, -28, 4, 8, 0xffffff, 2.2); panel(10, 20, 28, 2, -10, 0xdde6ff, 1.4); panel(20, 4, 5, -6, 28, 0xff9a3c, 0.9); panel(14, 3, -10, -12, -26, 0xffffff, 0.8);
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(sc, 0.03);
  sc.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); pm.dispose();
  return rt;
}
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function labelSprite(text, col, size) {
  const tex = canvasTex(128, 128, (g) => {
    g.fillStyle = 'rgba(20,20,19,0.85)'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = col || '#ff9127'; g.stroke();
    g.fillStyle = '#e4e4e2'; g.font = 'bold 64px system-ui,Segoe UI,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 68);
  });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true })); sp.scale.set(size || 18, size || 18, 1); sp.renderOrder = 10; return sp;
}
// tubo de 6 caras a lo largo de una lista de puntos, con marco (B,U) dado
function tubeInto(arr, pts, Bs, Us, r, sides) {
  const n = pts.length; const base = arr.pos.length / 3;
  for (let i = 0; i < n; i++) {
    const p = pts[i], b = Bs[i], u = Us[i];
    for (let k = 0; k < sides; k++) {
      const a = k / sides * TAU, ca = Math.cos(a), sa = Math.sin(a);
      const nx = b[0] * ca + u[0] * sa, ny = b[1] * ca + u[1] * sa, nz = b[2] * ca + u[2] * sa;
      arr.pos.push(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r); arr.nor.push(nx, ny, nz);
    }
  }
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) {
    const a = base + i * sides + k, b = base + i * sides + (k + 1) % sides, c = a + sides, d = b + sides;
    arr.idx.push(a, c, b, b, c, d);
  }
}
function bufGeo(arr, colors) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr.pos, 3));
  if (arr.nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(arr.nor, 3));
  if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(arr.idx); return g;
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _s = new THREE.Vector3();
function basisMatrix(m, x, y, z, ax, ay, az, sx, sy, sz) { // ejes columna ax ay az (arrays), escala
  m.set(ax[0] * sx, ay[0] * sy, az[0] * sz, x, ax[1] * sx, ay[1] * sy, az[1] * sz, y, ax[2] * sx, ay[2] * sy, az[2] * sz, z, 0, 0, 0, 1); return m;
}
function segMatrix(m, a, b, thick, w) { // caja unidad (eje Z) de a a b
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; const L = Math.hypot(d[0], d[1], d[2]) || 1; const z = [d[0] / L, d[1] / L, d[2] / L];
  let x = Math.abs(z[2]) < 0.9 ? [-z[1], z[0], 0] : [1, 0, 0]; const xl = Math.hypot(x[0], x[1], x[2]); x = [x[0] / xl, x[1] / xl, x[2] / xl];
  const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
  return basisMatrix(m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, x, y, z, w || thick, thick, L);
}
function lathe(profile, seg) { const g = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), seg || 24); g.rotateX(PI / 2); return g; }
// Construye todo lo del circuito en un grupo
function buildTrackMeshes(T, mats, opts) {
  const G0 = new THREE.Group(); const disp = []; const h = T.ph.h, half = T.gauge / 2;
  const rails = { pos: [], nor: [], idx: [] }; const sem = { pos: [], idx: [] }; const semCol = [];
  const sleepers = [], sleeperCol = [], supports = [], arms = [], feet = [];
  const allPts = []; // para comprobar mástiles
  for (const P of T.paths) for (let i = 0; i < P.n; i += 3) allPts.push(P.px[i], P.py[i], P.pz[i]);
  const blocked = (x, y, z) => { for (let k = 0; k < allPts.length; k += 3) { if (allPts[k + 2] < z - 9 && Math.hypot(allPts[k] - x, allPts[k + 1] - y) < 10) return true; } return false; };
  for (const P of T.paths) {
    const step = 2; const L = [], R = [], Bs = [], Us = [];
    for (let i = 0; i < P.n; i += step) {
      const j = i; const p = [P.px[j], P.py[j], P.pz[j]], B = [P.B[j * 3], P.B[j * 3 + 1], P.B[j * 3 + 2]], U = [P.U[j * 3], P.U[j * 3 + 1], P.U[j * 3 + 2]];
      L.push([p[0] - B[0] * half, p[1] - B[1] * half, p[2] - B[2] * half]); R.push([p[0] + B[0] * half, p[1] + B[1] * half, p[2] + B[2] * half]); Bs.push(B); Us.push(U);
      // semáforo: cinta fina entre los raíles, un poco por debajo
      const c = SEMC[P.SEM[j]]; const q = [p[0] - U[0] * 1.6, p[1] - U[1] * 1.6, p[2] - U[2] * 1.6];
      const b0 = sem.pos.length / 3; sem.pos.push(q[0] - B[0] * 2.6, q[1] - B[1] * 2.6, q[2] - B[2] * 2.6, q[0] + B[0] * 2.6, q[1] + B[1] * 2.6, q[2] + B[2] * 2.6);
      semCol.push(c[0], c[1], c[2], c[0], c[1], c[2]);
      if (i + step < P.n) sem.idx.push(b0, b0 + 2, b0 + 1, b0 + 1, b0 + 2, b0 + 3);
    }
    if ((P.n - 1) % step) { const j = P.n - 1; const p = [P.px[j], P.py[j], P.pz[j]], B = [P.B[j * 3], P.B[j * 3 + 1], P.B[j * 3 + 2]], U = [P.U[j * 3], P.U[j * 3 + 1], P.U[j * 3 + 2]]; L.push([p[0] - B[0] * half, p[1] - B[1] * half, p[2] - B[2] * half]); R.push([p[0] + B[0] * half, p[1] + B[1] * half, p[2] + B[2] * half]); Bs.push(B); Us.push(U); }
    tubeInto(rails, L, Bs, Us, RR, 6); tubeInto(rails, R, Bs, Us, RR, 6);
    // traviesas
    const tint = P.color >= 0 ? new THREE.Color(COLS[P.color]) : null;
    for (let i = 3; i < P.n - 2; i += 7) {
      const T3 = [P.T[i * 3], P.T[i * 3 + 1], P.T[i * 3 + 2]], B = [P.B[i * 3], P.B[i * 3 + 1], P.B[i * 3 + 2]], U = [P.U[i * 3], P.U[i * 3 + 1], P.U[i * 3 + 2]];
      const m = basisMatrix(new THREE.Matrix4(), P.px[i] - U[0] * 2.1, P.py[i] - U[1] * 2.1, P.pz[i] - U[2] * 2.1, B, T3, U, T.gauge + 5, 2.4, 1.5);
      sleepers.push(m); sleeperCol.push(tint);
    }
    // mástiles y brazos
    let last = -999;
    for (let i = 6; i < P.n - 4; i++) {
      if (P.S[i] - last < 150) continue; const fl = P.fl[i]; if (fl === 4 || fl === 2 || fl === 3 || fl === 5) continue;
      if (P.pz[i] < 30) continue;
      let nearSw = false; for (const w of T.switches) if (Math.hypot(P.px[i] - w.x, P.py[i] - w.y) < 30) nearSw = true; if (nearSw) continue;
      const T3 = [P.T[i * 3], P.T[i * 3 + 1]]; const tl = Math.hypot(T3[0], T3[1]) || 1; const bh = [-T3[1] / tl, T3[0] / tl];
      const U = [P.U[i * 3], P.U[i * 3 + 1], P.U[i * 3 + 2]];
      const under = [P.px[i] - U[0] * 3.2, P.py[i] - U[1] * 3.2, P.pz[i] - U[2] * 3.2];
      let placed = false;
      for (const side of [1, -1]) {
        const mx = P.px[i] + bh[0] * side * 15, my = P.py[i] + bh[1] * side * 15, top = under[2] - 2;
        if (blocked(mx, my, top)) continue;
        supports.push([mx, my, top]); feet.push([mx, my]);
        arms.push([[mx, my, top], under]); placed = true; break;
      }
      if (placed) last = P.S[i];
    }
    // pie del looping
    for (let i = 1; i < P.n; i++) if ((P.fl[i] === 2) && P.fl[i - 1] !== 2 && P.fl[i - 1] !== 3) {
      const T3 = [P.T[i * 3], P.T[i * 3 + 1]]; const tl = Math.hypot(T3[0], T3[1]) || 1; const bh = [-T3[1] / tl, T3[0] / tl];
      const loopTop = P.fl.indexOf(3, i); const lat = loopTop > 0 ? (P.px[loopTop] - P.px[i]) * bh[0] + (P.py[loopTop] - P.py[i]) * bh[1] : 0;
      const sd = lat >= 0 ? -1 : 1; const mx = P.px[i] + bh[0] * sd * 15, my = P.py[i] + bh[1] * sd * 15;
      if (!blocked(mx, my, P.pz[i] - 6)) { supports.push([mx, my, P.pz[i] - 6]); feet.push([mx, my]); arms.push([[mx, my, P.pz[i] - 6], [P.px[i], P.py[i], P.pz[i] - 3]]); }
      // arco de refuerzo del looping: poste alto por fuera
      if (loopTop > 0) { const tx = P.px[loopTop] + bh[0] * sd * 0, ty = P.py[loopTop]; }
    }
  }
  // postes centrales de las espirales con brazos
  for (const sp of T.spirals) {
    supports.push([sp.cx, sp.cy, sp.zTop + 6]); feet.push([sp.cx, sp.cy]);
    for (const P of T.paths) { let last = -999; for (let i = 0; i < P.n; i++) if (P.fl[i] === 4 && P.S[i] - last > sp.R * 1.4) { const d = Math.hypot(P.px[i] - sp.cx, P.py[i] - sp.cy); if (Math.abs(d - sp.R) < 6) { arms.push([[sp.cx, sp.cy, P.pz[i] - 3], [P.px[i], P.py[i], P.pz[i] - 3]]); last = P.S[i]; } } }
  }
  const railMesh = new THREE.Mesh(bufGeo(rails), mats.steel); railMesh.castShadow = true; G0.add(railMesh); disp.push(railMesh.geometry);
  const semMesh = new THREE.Mesh(bufGeo(sem, semCol), mats.sem); semMesh.visible = !!opts.sem; G0.add(semMesh); disp.push(semMesh.geometry);
  // instancias
  const slG = new THREE.BoxGeometry(1, 1, 1); disp.push(slG);
  const sl = new THREE.InstancedMesh(slG, mats.sleeper, Math.max(1, sleepers.length)); sl.count = sleepers.length;
  const cdef = new THREE.Color(0x8a8a86);
  sleepers.forEach((m, k) => { sl.setMatrixAt(k, m); sl.setColorAt(k, sleeperCol[k] || cdef); }); if (sl.instanceColor) sl.instanceColor.needsUpdate = true; sl.castShadow = true; G0.add(sl);
  const mG = new THREE.CylinderGeometry(1, 1, 1, 8); mG.rotateX(PI / 2); mG.translate(0, 0, 0.5); disp.push(mG);
  const ms = new THREE.InstancedMesh(mG, mats.mast, Math.max(1, supports.length)); ms.count = supports.length;
  supports.forEach((s, k) => ms.setMatrixAt(k, basisMatrix(_m4, s[0], s[1], 0, [1, 0, 0], [0, 1, 0], [0, 0, 1], 2.1, 2.1, s[2]))); ms.castShadow = true; G0.add(ms);
  const aG = new THREE.BoxGeometry(1, 1, 1); disp.push(aG);
  const am = new THREE.InstancedMesh(aG, mats.mast, Math.max(1, arms.length)); am.count = arms.length;
  arms.forEach((a, k) => am.setMatrixAt(k, segMatrix(_m4, a[0], a[1], 2.6, 3.2))); am.castShadow = true; G0.add(am);
  const fG = new THREE.CylinderGeometry(7.5, 8.5, 3, 6); fG.rotateX(PI / 2); fG.translate(0, 0, 1.5); disp.push(fG);
  const fm = new THREE.InstancedMesh(fG, mats.foot, Math.max(1, feet.length)); fm.count = feet.length;
  feet.forEach((f, k) => fm.setMatrixAt(k, basisMatrix(_m4, f[0], f[1], 0, [1, 0, 0], [0, 1, 0], [0, 0, 1], 1, 1, 1))); G0.add(fm);
  return { group: G0, disp, semMesh, nSupports: supports.length };
}
// ===================== JUEGO: ventana, interfaz, modos =====================
const ARC_LEVELS = [
  { seed: 100, sw: 1, goal: 8, marbles: 3, loops: 1 }, { seed: 160, sw: 1, goal: 10, marbles: 4, loops: 1 },
  { seed: 220, sw: 2, goal: 11, marbles: 4, loops: 2 }, { seed: 280, sw: 2, goal: 12, marbles: 5, loops: 2 },
  { seed: 349, sw: 3, goal: 14, marbles: 5, loops: 2 }, { seed: 405, sw: 3, goal: 16, marbles: 6, loops: 2 }];
const NOTES = [262, 330, 392, 466];
const ICON = {
  pause: '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  restart: '<path d="M4 12a8 8 0 1 0 2.4-5.7" fill="none"/><path d="M4 4v5h5" fill="none"/>',
  cam: '<rect x="3" y="7" width="13" height="10" rx="2" fill="none"/><path d="M16 10l5-3v10l-5-3z" fill="none"/>',
  snd: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="none"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" fill="none"/>',
  sndoff: '<path d="M4 9h4l5-4v14l-5-4H4z" fill="none"/><path d="M16 9l5 6M21 9l-5 6" fill="none"/>',
  mus: '<path d="M9 18V6l10-2v12" fill="none"/><circle cx="6.5" cy="18" r="2.5" fill="none"/><circle cx="16.5" cy="16" r="2.5" fill="none"/>',
  keys: '<rect x="2.5" y="6" width="19" height="12" rx="2" fill="none"/><path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10" fill="none"/>',
  full: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none"/>',
  exit: '<path d="M6 6l12 12M18 6L6 18" fill="none"/>',
  lang: '<path d="M4 5h16v10H10l-4 4v-4H4z" fill="none"/><path d="M8 9h8M8 12h5" fill="none"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none"/><circle cx="8.5" cy="8.5" r="1.4"/><circle cx="15.5" cy="15.5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="15.5" cy="8.5" r="1.4"/><circle cx="8.5" cy="15.5" r="1.4"/>',
  plus: '<path d="M12 5v14M5 12h14" fill="none"/>', minus: '<path d="M5 12h14" fill="none"/>',
  sem: '<rect x="8" y="2.5" width="8" height="19" rx="3" fill="none"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
  slow: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9" fill="none"/>',
  menu: '<rect x="4" y="4" width="7" height="7" rx="1.5" fill="none"/><rect x="13" y="4" width="7" height="7" rx="1.5" fill="none"/><rect x="4" y="13" width="7" height="7" rx="1.5" fill="none"/><rect x="13" y="13" width="7" height="7" rx="1.5" fill="none"/>',
  reset: '<path d="M4 12a8 8 0 1 0 8-8" fill="none"/><path d="M12 4l-3-2M12 4l-3 2" fill="none"/><circle cx="12" cy="12" r="1.8"/>',
  hide: '<path d="M6 9l6 6 6-6" fill="none"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2" fill="none"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none"/>',
  mouse: '<rect x="6" y="3" width="12" height="18" rx="6" fill="none"/><path d="M12 7v4" fill="none"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" fill="none"/><circle cx="12" cy="12" r="3" fill="none"/>',
};
const svg = (k, s) => '<svg viewBox="0 0 24 24" width="' + (s || 20) + '" height="' + (s || 20) + '" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>';
const CSS = `
.srx{position:fixed;inset:0;z-index:100000;background:#141413;color:#e4e4e2;font:14px/1.35 system-ui,'Segoe UI',Roboto,Arial,sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden;touch-action:none}
.srx canvas{position:absolute;inset:0;display:block;outline:none}
.srx button{margin:0;box-sizing:border-box;font-family:inherit;line-height:1.2;text-transform:none;letter-spacing:normal;min-width:0}
.srx *{box-sizing:border-box}
.srx .bar{position:absolute;left:0;right:0;top:0;height:54px;display:flex;align-items:center;gap:6px;padding:0 10px;background:linear-gradient(#1a1a18,#1a1a18ee);border-bottom:1px solid #3e3e3d;z-index:5}
.srx .logo{display:flex;flex-direction:column;line-height:1;margin-right:8px;white-space:nowrap}
.srx .logo b{font-size:17px;letter-spacing:3px;color:#ff9127}.srx .logo i{font-style:normal;font-size:11px;color:#a3a3a0;margin-top:3px}
.srx .grp{display:flex;gap:4px;align-items:center}.srx .sp{flex:1}
.srx .btn{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:56px;height:46px;border-radius:9px;background:#292929;border:1px solid #3e3e3d;color:#e4e4e2;cursor:pointer;transition:transform .08s,background .15s,border-color .15s;padding:0}
.srx .btn svg{display:block}.srx .btn span{font-size:10px;margin-top:2px;color:#a3a3a0;white-space:nowrap}
.srx .btn:hover{background:#383835;border-color:#5a5a57}.srx .btn.on{border-color:#ff9127;color:#ffb066}.srx .btn.on span{color:#ffb066}
.srx .btn:active,.srx .btn.pr{transform:scale(.9)}
.srx .chip{height:46px;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:0 10px;border-radius:9px;background:#1f1f1d;border:1px solid #3e3e3d;min-width:70px}
.srx .chip b{font:600 16px ui-monospace,Consolas,monospace;color:#ffb066}.srx .chip span{font-size:10px;color:#a3a3a0}
.srx .tip{position:absolute;z-index:50;max-width:280px;background:#292929;border:1px solid #5a5a57;color:#e4e4e2;padding:6px 9px;border-radius:7px;font-size:12px;pointer-events:none;opacity:0;transition:opacity .12s;box-shadow:0 6px 20px #0008}
.srx .panel{position:absolute;background:#292929f2;border:1px solid #3e3e3d;border-radius:12px;box-shadow:0 10px 30px #0007;z-index:6}
.srx .ph{display:flex;align-items:center;gap:6px;padding:7px 8px 7px 12px;border-bottom:1px solid #3e3e3d;cursor:move;font-weight:600;color:#ffb066;font-size:13px}
.srx .ph .sb{width:28px;height:28px;border-radius:7px;background:#383835;border:1px solid #3e3e3d;color:#e4e4e2;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.srx .ph .sb:hover{border-color:#ff9127}.srx .ph .sb:active{transform:scale(.9)}
.srx .kc{left:12px;bottom:12px;width:500px}.srx .kc .rows{padding:6px 10px 8px;max-height:min(40vh,300px);overflow:auto;display:grid;grid-template-columns:1fr 1fr;column-gap:12px}.srx .kc .rows .full{grid-column:1/3}
.srx .kr{display:flex;align-items:center;gap:8px;padding:1.5px 0;font-size:11.5px;color:#c9c9c6}
.srx .kk{display:flex;gap:3px;min-width:78px}.srx kbd{display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:22px;padding:0 5px;border-radius:5px;background:#383835;border:1px solid #5a5a57;border-bottom-width:2px;font:600 11px ui-monospace,Consolas,monospace;color:#e4e4e2;cursor:pointer}
.srx kbd:hover{border-color:#ff9127}.srx kbd:active{transform:translateY(1px)}.srx kbd.ms{cursor:default;color:#a3a3a0}
.srx .lg{position:absolute;left:12px;top:66px;padding:8px 11px;background:#1a1a18e6;border:1px solid #3e3e3d;border-radius:9px;font-size:12px;z-index:4;pointer-events:none}
.srx .lg b{color:#ffb066;font-size:12px}.srx .lg div{display:flex;align-items:center;gap:7px;margin-top:4px}.srx .lg i{width:22px;height:6px;border-radius:3px;display:inline-block}
.srx .inf{position:absolute;right:12px;bottom:10px;padding:6px 14px;background:#1a1a18e0;border:1px solid #3e3e3d;border-radius:20px;font-size:12px;color:#a3a3a0;white-space:nowrap;z-index:4;pointer-events:none;max-width:calc(100vw - 540px);overflow:hidden;text-overflow:ellipsis}
.srx .inf b{color:#ffb066;font-weight:600}
.srx .score{right:12px;top:66px;width:230px;padding:10px 12px;pointer-events:none}
.srx .score .row{display:flex;justify-content:space-between;align-items:baseline;margin:2px 0;font-size:11px;color:#a3a3a0;letter-spacing:1px}
.srx .score .big{font:700 30px ui-monospace,Consolas,monospace;color:#ffb066;letter-spacing:2px;text-align:right;text-shadow:0 0 14px #ff912755}
.srx .score .val{font:700 15px ui-monospace,Consolas,monospace;color:#e4e4e2}
.srx .score .cmb{font:700 15px ui-monospace,Consolas,monospace;color:#ff9127}
.srx .dots{display:flex;gap:5px;align-items:center}.srx .dot{width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#bbb 30%,#666 70%,#333);box-shadow:0 0 0 1px #0006}
.srx .dot.off{opacity:.18}
.srx .tgt{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.srx .tg{display:flex;align-items:center;gap:4px;font-size:11px;color:#c9c9c6;background:#1f1f1d;border-radius:12px;padding:2px 7px 2px 3px}
.srx .rp{left:12px;top:66px;width:320px}
.srx .rp .bd{padding:10px 12px 12px}.srx .rp p{margin:0 0 10px;color:#c9c9c6;font-size:13px}
.srx .rp .lbl{display:flex;justify-content:space-between;font-size:12px;color:#a3a3a0;margin-bottom:4px}.srx .rp .lbl b{color:#ffb066;font:700 15px ui-monospace,Consolas,monospace}
.srx input[type=range]{width:100%;accent-color:#ff9127;height:26px}
.srx .bigb{display:flex;align-items:center;justify-content:center;gap:8px;height:44px;border-radius:10px;border:1px solid #ff9127;background:linear-gradient(#ff9127,#e57a12);color:#1a1a18;font-weight:700;font-size:15px;cursor:pointer;padding:0 18px;transition:transform .08s,filter .15s}
.srx .bigb:hover{filter:brightness(1.08)}.srx .bigb:active{transform:scale(.94)}.srx .bigb.sec{background:#383835;color:#e4e4e2;border-color:#5a5a57}
.srx .bigb.sec:hover{border-color:#ff9127}
.srx .res{margin-top:10px;font-size:13px;color:#e4e4e2;min-height:18px}.srx .stars{display:flex;gap:4px;color:#ffb066}.srx .stars .off{color:#4a4a47}
.srx .pres{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;pointer-events:none;z-index:8}
.srx .pres .l1{font:800 22px system-ui;letter-spacing:6px;color:#a3a3a0}.srx .pres .l2{font:900 84px system-ui;color:#ff9127;text-shadow:0 0 40px #ff912766,0 4px 0 #0008;letter-spacing:2px}
.srx .pres .l3{font-size:15px;color:#c9c9c6;margin-top:8px;max-width:620px;text-align:center}
.srx .pop{animation:srpop .5s cubic-bezier(.2,1.6,.4,1)}@keyframes srpop{0%{transform:scale(.3);opacity:0}100%{transform:scale(1);opacity:1}}
.srx .toast{position:absolute;left:50%;top:22%;transform:translate(-50%,0);font:800 30px system-ui;color:#ffb066;text-shadow:0 3px 0 #0009,0 0 24px #ff912766;pointer-events:none;z-index:7;transition:opacity .4s,transform .8s;white-space:nowrap}
.srx .shade{position:absolute;inset:0;background:#0b0b0ab8;display:flex;align-items:center;justify-content:center;z-index:9}
.srx .card{width:min(520px,92vw);background:#292929;border:1px solid #3e3e3d;border-radius:16px;padding:22px 24px;box-shadow:0 20px 60px #000a}
.srx .card h2{margin:0 0 4px;font-size:28px;color:#ff9127}.srx .card .sub{color:#a3a3a0;margin-bottom:12px}
.srx .card .ln{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #3e3e3d;font-size:14px}.srx .card .ln b{font-family:ui-monospace,Consolas,monospace;color:#e4e4e2}
.srx .card .tot{display:flex;justify-content:space-between;align-items:baseline;margin-top:10px}.srx .card .tot b{font:800 34px ui-monospace,Consolas,monospace;color:#ffb066}
.srx .card .nr{color:#ff9127;font-weight:800;letter-spacing:2px;animation:srbl .6s infinite alternate}@keyframes srbl{to{opacity:.35}}
.srx .card .bts{display:flex;gap:10px;margin-top:18px;justify-content:flex-end;flex-wrap:wrap}
.srx .card .stars{justify-content:center;margin:8px 0}.srx .card .stars svg{width:46px;height:46px}
.srx .menu{position:absolute;inset:54px 0 0 0;display:flex;align-items:center;justify-content:center;z-index:8;background:radial-gradient(ellipse at center,#141413a8 35%,#141413e8 85%)}
.srx .mwrap{display:flex;flex-direction:column;align-items:center;gap:18px;max-width:1100px;padding:20px}
.srx .mt{font:900 64px system-ui;letter-spacing:8px;color:#ff9127;text-shadow:0 0 40px #ff912744,0 5px 0 #0009}.srx .ms{color:#c9c9c6;margin-top:-12px;font-size:15px}
.srx .cards{display:flex;gap:16px;flex-wrap:wrap;justify-content:center}
.srx .mc{width:270px;padding:18px;border-radius:14px;background:#292929;border:1px solid #3e3e3d;cursor:pointer;transition:transform .12s,border-color .15s}
.srx .mc:hover{border-color:#ff9127;transform:translateY(-3px)}.srx .mc:active{transform:scale(.97)}
.srx .mc h3{margin:6px 0 6px;font-size:21px;color:#ffb066}.srx .mc p{margin:0;color:#c9c9c6;font-size:13px}.srx .mc .ic{color:#ff9127}
.srx .map{display:grid;grid-template-columns:repeat(5,170px);gap:12px}.srx .map.a6{grid-template-columns:repeat(3,200px)}
.srx .lv{padding:12px;border-radius:12px;background:#292929;border:1px solid #3e3e3d;cursor:pointer;transition:transform .1s,border-color .15s;min-height:92px}
.srx .lv:hover{border-color:#ff9127}.srx .lv:active{transform:scale(.96)}.srx .lv.lk{background:#1f1f1d;color:#77776f;cursor:not-allowed}.srx .lv.lk .t{color:#8a8a85}
.srx .lv .n{font:800 13px system-ui;color:#a3a3a0;letter-spacing:2px}.srx .lv .t{font-size:14px;color:#e4e4e2;margin:4px 0 6px;font-weight:600}
.srx .lv .stars svg{width:18px;height:18px}
.srx .lmenu{position:absolute;top:58px;right:120px;z-index:20;background:#292929;border:1px solid #5a5a57;border-radius:10px;padding:5px;display:none}
.srx .lmenu div{padding:7px 14px;border-radius:7px;cursor:pointer}.srx .lmenu div:hover{background:#383835}.srx .lmenu div.on{color:#ff9127}
.srx .pick{display:flex;gap:10px;margin-top:6px}
.srx .flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:7;transition:opacity .35s}
.srx .vig{position:absolute;inset:0;pointer-events:none;z-index:3;box-shadow:inset 0 0 160px #000c}
@media (max-width:900px){.srx .kc{width:300px!important}.srx .kc .rows{grid-template-columns:1fr}.srx .inf{display:none}.srx .btn{width:42px}.srx .btn span{display:none}.srx .logo i{display:none}.srx .logo{min-width:0}.srx .kc{width:250px}.srx .map{grid-template-columns:repeat(2,150px)}.srx .map.a6{grid-template-columns:repeat(2,150px)}.srx .mt{font-size:40px}.srx .score{width:170px}.srx .score .big{font-size:22px}.srx .rp{width:250px}.srx .chip{min-width:50px;padding:0 6px}}
@media (pointer:coarse){.srx .btn{height:50px}}
`;
let S = null;
function el(tag, cls, html, parent) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
function fmt6(n) { return String(Math.max(0, Math.round(n))).padStart(6, '0'); }
function starsHTML(n, sz) { let h = '<div class="stars">'; for (let i = 0; i < 3; i++) h += '<span class="' + (i < n ? '' : 'off') + '">' + svg('star', sz || 20) + '</span>'; return h + '</div>'; }

function open() {
  if (S) return;
  LANG = ['es', 'va', 'en'].includes(API.lang) ? API.lang : 'es';
  S = { listeners: [], disp: [], mode: 'menu', paused: false, timeScale: 1, tsTarget: 1, slowT: 0, cam: { mode: 'free', theta: -0.9, phi: 0.62, dist: 1200, target: new THREE.Vector3(), tgt: new THREE.Vector3(), shake: 0, cineT: 0, shot: 0, follow: 0 },
    sem: LS.get('sem', false), keysOn: LS.get('keys', true), slow: false, acc: 0, beat: 0, beatT: 0, fx: [], toastT: 0, presT: 0, score: 0, shown: 0 };
  const root = S.root = el('div', 'srx'); const st = el('style', null, CSS, root);
  document.body.appendChild(root);
  // three
  const R = S.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5)); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.18;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  root.appendChild(R.domElement); R.domElement.tabIndex = 0;
  el('div', 'vig', '', root);
  const scene = S.scene = new THREE.Scene(); scene.background = new THREE.Color(0x161615); scene.fog = new THREE.Fog(0x161615, 2200, 5200);
  const cam = S.camera = new THREE.PerspectiveCamera(40, 1, 4, 9000); cam.up.set(0, 0, 1);
  S.envRT = makeEnv(R); scene.environment = S.envRT.texture;
  scene.add(new THREE.HemisphereLight(0xe8e4dc, 0x262422, 0.5));
  const sun = S.sun = new THREE.DirectionalLight(0xfff1df, 1.7); sun.position.set(380, -460, 900); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6; const sc = sun.shadow.camera; sc.left = -560; sc.right = 560; sc.top = 560; sc.bottom = -560; sc.near = 100; sc.far = 2200;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xbfd0ff, 0.35); fill.position.set(-600, 500, 300); scene.add(fill);
  // materiales
  const M = S.mats = {
    steel: new THREE.MeshStandardMaterial({ color: 0xe6e8ea, metalness: 1, roughness: 0.16, envMapIntensity: 1.6 }),
    mast: new THREE.MeshStandardMaterial({ color: 0xa9acae, metalness: 0.85, roughness: 0.32, envMapIntensity: 1.2 }),
    sleeper: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.6, roughness: 0.45 }),
    foot: new THREE.MeshStandardMaterial({ color: 0x3a3a38, metalness: 0.3, roughness: 0.6 }),
    sem: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9, toneMapped: false }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, envMapIntensity: 1.5 }),
    col: COLS.map(c => new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: 0.16, envMapIntensity: 1.3 })),
    dark: new THREE.MeshStandardMaterial({ color: 0x2c2c2a, metalness: 0.4, roughness: 0.55 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xff9127, emissive: 0xff7a10, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.4 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.25 }),
  };
  // suelo
  const floorTex = canvasTex(256, 256, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2); gr.addColorStop(0, '#2b2b29'); gr.addColorStop(1, '#161615'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshBasicMaterial({ map: floorTex })); floor.position.z = -60; scene.add(floor); S.floor = floor;
  S.trackG = new THREE.Group(); scene.add(S.trackG);
  S.dynG = new THREE.Group(); scene.add(S.dynG);
  // efectos
  S.sphereG = new THREE.SphereGeometry(MR, 22, 16);
  const NSP = 260; const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NSP * 3), 3)); spG.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NSP * 3), 3));
  S.sparks = new THREE.Points(spG, new THREE.PointsMaterial({ size: 3.2, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  S.sparks.frustumCulled = false; scene.add(S.sparks); S.spk = []; for (let i = 0; i < NSP; i++) S.spk.push({ life: 0, p: [0, 0, -999], v: [0, 0, 0], c: [1, 0.6, 0.2] });
  const cfG = new THREE.PlaneGeometry(5, 3); S.conf = new THREE.InstancedMesh(cfG, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 180); S.conf.count = 0; S.conf.frustumCulled = false; scene.add(S.conf);
  S.cf = []; for (let i = 0; i < 180; i++) S.cf.push({ life: 0, p: [0, 0, 0], v: [0, 0, 0], r: [0, 0, 0], w: [0, 0, 0], c: new THREE.Color() });
  S.audio = new Audio0(); S.audio.init();
  buildUI();
  // eventos
  const on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); S.listeners.push([t, ev, fn, o]); };
  on(window, 'resize', resize); on(window, 'keydown', onKey); on(document, 'fullscreenchange', () => setOn(S.ui.bFull, !!document.fullscreenElement));
  const cv = R.domElement;
  on(cv, 'pointerdown', onDown); on(window, 'pointermove', onMove); on(window, 'pointerup', onUp); on(cv, 'wheel', onWheel, { passive: false });
  on(cv, 'contextmenu', e => e.preventDefault()); on(cv, 'auxclick', e => e.preventDefault());
  resize();
  S.seed = LS.get('seed', 1 + Math.floor(Math.random() * 9999));
  S.nMarbles = 6;
  startContemplar(S.seed, true);
  showMenu();
  S.last = performance.now(); S.raf = requestAnimationFrame(frame);
  if (API.test) API.test.hooks = testHooks();
}
function close() {
  if (!S) return; cancelAnimationFrame(S.raf);
  for (const [t, ev, fn, o] of S.listeners) t.removeEventListener(ev, fn, o);
  if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) { } }
  clearTrack();
  S.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); } });
  for (const k in S.mats) { const m = S.mats[k]; (Array.isArray(m) ? m : [m]).forEach(x => x.dispose()); }
  S.envRT.dispose(); S.renderer.dispose(); try { S.renderer.forceContextLoss(); } catch (e) { }
  S.audio.close(); S.root.remove(); S = null;
  if (API.onClose) API.onClose();
}
// ---------- interfaz ----------
function tipOn(e, text) { e.dataset.tip = text; e.setAttribute('aria-label', text); }
function mkBtn(parent, icon, lab, tipk, fn) {
  const b = el('button', 'btn', svg(icon) + '<span>' + tr(lab) + '</span>', parent); b.dataset.lab = lab; b.dataset.tk = tipk; tipOn(b, tr(tipk));
  b.addEventListener('click', (e) => { e.stopPropagation(); S.audio.init(); S.audio.btn(); b.classList.add('pr'); setTimeout(() => b.classList.remove('pr'), 110); fn(b); });
  return b;
}
function setOn(b, v) { if (b) b.classList.toggle('on', !!v); }
function buildUI() {
  const root = S.root, ui = S.ui = {};
  const bar = ui.bar = el('div', 'bar', '', root);
  const logo = el('div', 'logo', '', bar);
  const g1 = el('div', 'grp', '', bar);
  ui.bMenu = mkBtn(g1, 'menu', 'menu', 't_menu', () => showMenu());
  ui.ctx = el('div', 'grp', '', bar);
  ui.bDice = mkBtn(ui.ctx, 'dice', 'b_dice', 't_dice', () => rollDice());
  ui.seedChip = el('div', 'chip', '', ui.ctx); tipOn(ui.seedChip, tr('t_seed'));
  ui.bLess = mkBtn(ui.ctx, 'minus', 'b_less', 't_less', () => setMarbles(S.nMarbles - 1));
  ui.nChip = el('div', 'chip', '', ui.ctx);
  ui.bMore = mkBtn(ui.ctx, 'plus', 'b_more', 't_more', () => setMarbles(S.nMarbles + 1));
  el('div', 'sp', '', bar);
  const g2 = el('div', 'grp', '', bar);
  ui.bSem = mkBtn(g2, 'sem', 'b_sem', 't_sem', () => toggleSem()); setOn(ui.bSem, S.sem);
  ui.bSlow = mkBtn(g2, 'slow', 'b_slow', 't_slow', () => toggleSlow());
  ui.bCam = mkBtn(g2, 'cam', 'b_cam', 't_cam', () => nextCam());
  ui.bPause = mkBtn(g2, 'pause', 'b_pause', 't_pause', () => togglePause());
  ui.bRestart = mkBtn(g2, 'restart', 'b_restart', 't_restart', () => restart());
  ui.bSnd = mkBtn(g2, S.audio.sfxOn ? 'snd' : 'sndoff', 'b_snd', 't_snd', () => toggleSnd()); setOn(ui.bSnd, S.audio.sfxOn);
  ui.bMus = mkBtn(g2, 'mus', 'b_mus', 't_mus', () => toggleMus()); setOn(ui.bMus, S.audio.musOn);
  ui.bKeys = mkBtn(g2, 'keys', 'b_keys', 't_keys', () => toggleKeys()); setOn(ui.bKeys, S.keysOn);
  ui.bLang = mkBtn(g2, 'lang', 'b_lang', 't_lang', () => { ui.lmenu.style.display = ui.lmenu.style.display === 'block' ? 'none' : 'block'; });
  ui.bFull = mkBtn(g2, 'full', 'b_full', 't_full', () => toggleFull());
  ui.bExit = mkBtn(g2, 'exit', 'b_exit', 't_exit', () => close());
  ui.lmenu = el('div', 'lmenu', '', root);
  [['es', 'Castellano'], ['va', 'Valencià'], ['en', 'English']].forEach(([k, n]) => { const d = el('div', k === LANG ? 'on' : '', n, ui.lmenu); d.addEventListener('click', () => { S.audio.btn(); setLang(k); ui.lmenu.style.display = 'none'; }); });
  ui.tip = el('div', 'tip', '', root);
  root.addEventListener('pointerover', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (!t) return; showTip(t.dataset.tip, t.getBoundingClientRect()); });
  root.addEventListener('pointerout', (e) => { const t = e.target.closest && e.target.closest('[data-tip]'); if (t) ui.tip.style.opacity = 0; });
  ui.lg = el('div', 'lg', '', root);
  ui.inf = el('div', 'inf', '', root);
  ui.flash = el('div', 'flash', '', root);
  ui.toast = el('div', 'toast', '', root); ui.toast.style.opacity = 0;
  ui.pres = el('div', 'pres', '', root);
  // marcador
  ui.score = el('div', 'panel score', '', root); ui.score.style.display = 'none';
  // panel de reto
  ui.rp = el('div', 'panel rp', '', root); ui.rp.style.display = 'none';
  // tarjeta de teclas (DNI)
  ui.kc = el('div', 'panel kc', '', root);
  buildKeys();
  ui.menu = el('div', 'menu', '', root); ui.menu.style.display = 'none';
  ui.shade = el('div', 'shade', '', root); ui.shade.style.display = 'none';
  refreshTexts();
}
function showTip(text, r) {
  const t = S.ui.tip; t.textContent = text; t.style.opacity = 1; const W = S.root.clientWidth;
  let x = r.left + r.width / 2 - 140, y = r.bottom + 8; if (y > S.root.clientHeight - 60) y = r.top - 44; x = Math.max(6, Math.min(W - 290, x)); t.style.left = x + 'px'; t.style.top = y + 'px';
}
function makeDrag(panel, handle, key) {
  let d = null;
  handle.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; d = { x: e.clientX, y: e.clientY, l: panel.offsetLeft, t: panel.offsetTop }; handle.setPointerCapture(e.pointerId); });
  handle.addEventListener('pointermove', (e) => { if (!d) return; panel.style.left = (d.l + e.clientX - d.x) + 'px'; panel.style.top = (d.t + e.clientY - d.y) + 'px'; panel.style.bottom = 'auto'; panel.style.right = 'auto'; });
  handle.addEventListener('pointerup', () => { d = null; });
}
function resetPanel(p) { p.style.left = ''; p.style.top = ''; p.style.bottom = ''; p.style.right = ''; }
function buildKeys() {
  const kc = S.ui.kc; kc.innerHTML = '';
  const ph = el('div', 'ph', '<span style="flex:1">' + tr('keys') + '</span>', kc); tipOn(ph, tr('t_card'));
  const rb = el('button', 'sb', svg('reset', 16), ph); tipOn(rb, tr('t_resetpos')); rb.onclick = () => { S.audio.btn(); resetPanel(kc); };
  const hb = el('button', 'sb', svg('hide', 16), ph); tipOn(hb, tr('t_hide')); hb.onclick = () => { S.audio.btn(); toggleKeys(); };
  makeDrag(kc, ph);
  const rows = el('div', 'rows', '', kc);
  const K = [[['Espacio'], 'k_space', ' '], [['R'], 'k_r', 'r'], [['C'], 'k_c', 'c'], [['V'], 'k_v', 'v'], [['D'], 'k_d', 'd'], [['+', '−'], 'k_pm', '+-'], [['1', '2', '3'], 'k_123', '123'], [['S'], 'k_s', 's'], [['L'], 'k_l', 'l'], [['Intro'], 'k_enter', 'Enter'], [['H'], 'k_h', 'h'], [['F'], 'k_f', 'f'], [['M', 'N'], 'k_mn', 'mn'], [['Esc'], 'k_esc', 'Escape']];
  const names = { Espacio: { es: 'Espacio', va: 'Espai', en: 'Space' }, Intro: { es: 'Intro', va: 'Intro', en: 'Enter' } };
  for (const [ks, lab, code] of K) {
    const r = el('div', 'kr', '', rows); const kk = el('div', 'kk', '', r);
    ks.forEach((k, i) => { const b = el('kbd', '', names[k] ? names[k][LANG] : k, kk); tipOn(b, tr(lab)); b.onclick = () => { S.audio.btn(); const c = code.length > 1 && code !== 'Enter' && code !== 'Escape' ? code[i] : code; doKey(c === '-' ? '-' : c); }; });
    el('span', '', tr(lab), r);
  }
  const m = [['k_wheel'], ['k_rmb'], ['k_mmb'], ['k_lmb']];
  el('div', 'kr full', '<b style="color:#ffb066;font-size:12px;margin-top:4px">' + tr('mouse') + '</b>', rows);
  for (const [lab] of m) { const r = el('div', 'kr', '', rows); el('kbd', 'ms', svg('mouse', 13), el('div', 'kk', '', r)); el('span', '', tr(lab), r); }
  kc.style.display = S.keysOn ? '' : 'none';
}
function refreshTexts() {
  const ui = S.ui; ui.bar.querySelector('.logo').innerHTML = '<b>' + tr('title') + ' <small style="font-size:10px;color:#a3a3a0;letter-spacing:1px">v1.0</small></b><i>' + tr('sub') + '</i>';
  ui.bar.querySelectorAll('.btn').forEach(b => { b.querySelector('span').textContent = tr(b.dataset.lab); tipOn(b, tr(b.dataset.tk)); });
  ui.bPause.querySelector('span').textContent = tr(S.paused ? 'b_play' : 'b_pause');
  ui.bCam.querySelector('span').textContent = tr({ free: 'cam_free', cine: 'cam_cine', board: 'cam_board' }[S.cam.mode]);
  tipOn(ui.seedChip, tr('t_seed'));
  [...ui.lmenu.children].forEach((d, i) => d.classList.toggle('on', ['es', 'va', 'en'][i] === LANG));
  buildKeys(); updLegend(); updInfo(); updChips();
  if (S.mode === 'arc') updScore(true);
  if (S.mode === 'reto') buildRetoPanel();
  if (S.ui.menu.style.display !== 'none') showMenu(S.menuView);
}
function setLang(k) { LANG = k; refreshTexts(); }
function updLegend() {
  const lg = S.ui.lg; lg.style.display = S.sem ? '' : 'none';
  lg.innerHTML = '<b>' + tr('sem_t') + '</b><div><i style="background:#4a8dff"></i>' + tr('sem_b') + '</div><div><i style="background:#ff8c26"></i>' + tr('sem_o') + '</div><div><i style="background:#ff2a1f"></i>' + tr('sem_r') + '</div>';
}
function updChips() {
  const ui = S.ui; ui.seedChip.innerHTML = '<b>' + S.seed + '</b><span>' + tr('seed') + '</span>';
  ui.nChip.innerHTML = '<b>' + S.nMarbles + '</b><span>' + tr('marbles') + '</span>';
  ui.ctx.style.display = S.mode === 'cont' || S.mode === 'menu' ? '' : 'none';
}
function updInfo() {
  const T = S.T; if (!T) return; const st = T.stats();
  let s = tr('info_geo', T.pitch, st.loops, Math.round(st.maxBank), (st.len / 1000).toFixed(1));
  if (st.loopR && st.loopR.length) { const R0 = st.loopR[0]; s += ' · ' + tr('info_loop', R0, Math.round(Math.sqrt(G * R0))); }
  S.ui.inf.innerHTML = s.replace(/(\d+[.,]?\d*)/g, '<b>$1</b>');
}
// ---------- menús ----------
function showMenu(view) {
  S.menuView = view || 'main'; const m = S.ui.menu; m.style.display = 'flex'; m.innerHTML = '';
  S.ui.score.style.display = 'none'; S.ui.rp.style.display = 'none'; hideCard();
  if (S.mode !== 'cont') { startContemplar(S.seed, true); }
  S.mode = 'menu'; S.cam.mode = 'cine'; updChips();
  const w = el('div', 'mwrap', '', m);
  if (S.menuView === 'main') {
    el('div', 'mt', tr('title'), w); el('div', 'ms', tr('sub'), w);
    const cs = el('div', 'cards', '', w);
    const card = (ic, t, d, fn) => { const c = el('div', 'mc', '<div class="ic">' + svg(ic, 30) + '</div><h3>' + tr(t) + '</h3><p>' + tr(d) + '</p>', cs); tipOn(c, tr(d)); c.onclick = () => { S.audio.init(); S.audio.btn(); fn(); }; };
    card('eye', 'm_cont', 'm_cont_d', () => { hideMenu(); S.mode = 'cont'; S.cam.mode = 'cine'; updChips(); updInfo(); refreshTexts(); });
    card('play', 'm_arc', 'm_arc_d', () => showMenu('arc'));
    card('star', 'm_ret', 'm_ret_d', () => showMenu('ret'));
  } else if (S.menuView === 'arc') {
    el('div', 'mt', tr('m_arc'), w).style.fontSize = '44px'; el('div', 'ms', tr('arc_help'), w);
    const map = el('div', 'map a6', '', w); const stars = LS.get('arc_stars', []);
    ARC_LEVELS.forEach((L, i) => {
      const lk = i > 0 && !(stars[i - 1] >= 1);
      const c = el('div', 'lv' + (lk ? ' lk' : ''), '<div class="n">' + tr('level') + ' ' + (i + 1) + (lk ? ' ' + svg('lock', 14) : '') + '</div><div class="t">' + (L.sw + 1) + ' ' + (LANG === 'en' ? 'bells' : 'campanes').replace('campanes', LANG === 'va' ? 'campanes' : 'campanas') + ' · ' + L.goal + ' ' + tr('marbles') + '</div>' + starsHTML(stars[i] || 0, 18), map);
      tipOn(c, lk ? tr('locked') : tr('play') + ' · ' + tr('level') + ' ' + (i + 1));
      c.onclick = () => { if (lk) { S.audio.bad(); return; } S.audio.btn(); startArcade(i); };
    });
    const bk = el('button', 'bigb sec', tr('menu'), w); bk.onclick = () => { S.audio.btn(); showMenu('main'); };
  } else {
    el('div', 'mt', tr('m_ret'), w).style.fontSize = '44px'; el('div', 'ms', tr('m_ret_d'), w);
    const map = el('div', 'map', '', w); const stars = LS.get('reto_stars', []);
    RETOS.forEach((R, i) => {
      const lk = i > 0 && !(stars[i - 1] >= 1);
      const c = el('div', 'lv' + (lk ? ' lk' : ''), '<div class="n">' + tr('reto') + ' ' + (i + 1) + (lk ? ' ' + svg('lock', 14) : '') + '</div><div class="t">' + tr(R.key) + '</div>' + starsHTML(stars[i] || 0, 18), map);
      tipOn(c, lk ? tr('locked') : tr(R.key + 'd', '…', '…'));
      c.onclick = () => { if (lk) { S.audio.bad(); return; } S.audio.btn(); startReto(i); };
    });
    const bk = el('button', 'bigb sec', tr('menu'), w); bk.onclick = () => { S.audio.btn(); showMenu('main'); };
  }
}
function hideMenu() { S.ui.menu.style.display = 'none'; }
// ---------- circuito ----------
function clearTrack() {
  if (!S.trackG) return;
  const shared = new Set(); for (const k in S.mats) { const m = S.mats[k]; (Array.isArray(m) ? m : [m]).forEach(x => shared.add(x)); }
  const kill = (o) => { if (o.geometry && o.geometry !== S.sphereG) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m && !shared.has(m)) { if (m.map) m.map.dispose(); m.dispose(); } }); };
  S.trackG.traverse(kill); S.dynG.traverse(kill);
  for (const d of S.disp) if (d && d.dispose) d.dispose(); S.disp = [];
  S.trackG.clear(); S.dynG.clear(); S.marbleMeshes = []; S.trails = [];
}
function setTrack(T) {
  clearTrack(); S.T = T; const G0 = S.trackG, M = S.mats;
  const built = buildTrackMeshes(T, M, { sem: S.sem }); G0.add(built.group); S.disp.push(...built.disp); S.semMesh = built.semMesh;
  // base hexagonal con luz en el canto
  const bb = T.bbox || { x0: -300, x1: 300, y0: -300, y1: 300 };
  const x0 = Math.min(bb.x0, T.funnel.x - 60, -40) - 70, x1 = Math.max(bb.x1, T.funnel.x + 60, 40) + 70, y0 = Math.min(bb.y0, T.funnel.y - 60, -40) - 70, y1 = Math.max(bb.y1, T.funnel.y + 60, 40) + 70;
  const W = x1 - x0, H = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; S.center = new THREE.Vector3(cx, cy, 120); S.size = Math.max(W, H);
  const hexTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#2a2a28'; g.fillRect(0, 0, w, h); g.strokeStyle = '#363634'; g.lineWidth = 3; const r = 32, dx = r * 1.5, dy = r * Math.sqrt(3);
    for (let i = -1; i < 12; i++) for (let j = -1; j < 10; j++) { const x = i * dx, y = j * dy + (i % 2 ? dy / 2 : 0); g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * PI / 3; g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); } g.stroke(); g.fillStyle = '#1e1e1c'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); }
  });
  hexTex.wrapS = hexTex.wrapT = THREE.RepeatWrapping; hexTex.repeat.set(W / 330, H / 330);
  const baseMat = new THREE.MeshStandardMaterial({ map: hexTex, color: 0xffffff, metalness: 0.1, roughness: 0.82 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(W, H, 16), [new THREE.MeshStandardMaterial({ color: 0x1f1f1d, roughness: 0.7 }), null, null, null, baseMat, null]);
  base.material = [base.material[0], base.material[0], base.material[0], base.material[0], baseMat, base.material[0]];
  base.position.set(cx, cy, -8); base.receiveShadow = true; base.userData.own = true; G0.add(base);
  S.disp.push(baseMat, base.material[0], hexTex);
  const glow = new THREE.Mesh(new THREE.BoxGeometry(W + 3, H + 3, 2.2), S.mats.orange); glow.position.set(cx, cy, -14); G0.add(glow);
  // canto de luz alrededor de la base
  const eG = new THREE.BoxGeometry(1, 1, 1); S.disp.push(eG);
  [[cx, y0 + 1.5, W - 6, 3], [cx, y1 - 1.5, W - 6, 3], [x0 + 1.5, cy, 3, H - 6], [x1 - 1.5, cy, 3, H - 6]].forEach(([x, y, w, h]) => { const e = new THREE.Mesh(eG, S.mats.orange); e.scale.set(w, h, 1.2); e.position.set(x, y, 0.4); G0.add(e); });
  // sombras: ajustar la cámara de sombra
  const sc = S.sun.shadow.camera; const half = Math.max(W, H) * 0.62; sc.left = -half; sc.right = half; sc.top = half; sc.bottom = -half; sc.updateProjectionMatrix();
  S.sun.position.set(cx + 380, cy - 460, 900); S.sun.target.position.set(cx, cy, 0);
  // torre del ascensor
  const L = T.lift, tw = new THREE.Group(); tw.position.set(L.x, L.y, 0); G0.add(tw);
  const postG = new THREE.CylinderGeometry(2.3, 2.3, L.H + 30, 8); postG.rotateX(PI / 2); postG.translate(0, 0, (L.H + 30) / 2); S.disp.push(postG);
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + PI / 6; const p = new THREE.Mesh(postG, M.mast); p.position.set(Math.cos(a) * 14, Math.sin(a) * 14, 0); p.castShadow = true; tw.add(p); }
  const helPts = []; const turns = (L.H - 10) / T.pitch; for (let i = 0; i <= turns * 18; i++) { const a = i / 18 * TAU; helPts.push(new THREE.Vector3(Math.cos(a) * 9.5, Math.sin(a) * 9.5, 12 + i / 18 * T.pitch)); }
  const helG = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helPts), Math.round(turns * 18), 1.3, 6, false); S.disp.push(helG);
  S.helix = new THREE.Mesh(helG, M.steel); S.helix.castShadow = true; tw.add(S.helix);
  const coreG = new THREE.CylinderGeometry(1.6, 1.6, L.H, 6); coreG.rotateX(PI / 2); coreG.translate(0, 0, L.H / 2 + 8); S.disp.push(coreG); tw.add(new THREE.Mesh(coreG, M.mast));
  const capG = new THREE.CylinderGeometry(22, 22, 16, 6); capG.rotateX(PI / 2); S.disp.push(capG);
  const cap = new THREE.Mesh(capG, M.dark); cap.position.z = L.H + 36; cap.castShadow = true; tw.add(cap);
  const ringG = new THREE.TorusGeometry(22.5, 1.4, 6, 6); S.disp.push(ringG); const ring = new THREE.Mesh(ringG, M.orange); ring.position.z = L.H + 30; tw.add(ring);
  const motG = new THREE.CylinderGeometry(26, 28, 22, 6); motG.rotateX(PI / 2); motG.translate(0, 0, 11); S.disp.push(motG); const mot = new THREE.Mesh(motG, M.dark); mot.castShadow = true; tw.add(mot);
  const ring2 = new THREE.Mesh(ringG, M.orange); ring2.position.z = 22; ring2.scale.set(1.18, 1.18, 1); tw.add(ring2);
  // embudo (cuenco) de recogida
  const F = T.funnel; const fG = lathe([[6, -F.rimZ + F.outZ - 2], [9, -F.rimZ + F.outZ + 4], [20, -14], [36, -5], [F.rimR, 0], [F.rimR + 2, 1.5]], 30); S.disp.push(fG);
  const fMat = new THREE.MeshStandardMaterial({ color: 0xcfd2d4, metalness: 1, roughness: 0.18, side: THREE.DoubleSide }); S.disp.push(fMat);
  const fun = new THREE.Mesh(fG, fMat); fun.position.set(F.x, F.y, F.rimZ); fun.castShadow = true; G0.add(fun);
  const legG = new THREE.CylinderGeometry(1.8, 1.8, F.rimZ, 6); legG.rotateX(PI / 2); legG.translate(0, 0, F.rimZ / 2); S.disp.push(legG);
  for (let k = 0; k < 3; k++) { const a = k * TAU / 3; const lg = new THREE.Mesh(legG, M.mast); lg.position.set(F.x + Math.cos(a) * (F.rimR - 3), F.y + Math.sin(a) * (F.rimR - 3), 0); G0.add(lg); }
  // cestas de los saltos
  for (const b of T.baskets) {
    const bG = lathe([[5, -24], [10, -20], [20, -9], [b.r, 0], [b.r + 1.5, 1.2]], 24); S.disp.push(bG); const bm = new THREE.Mesh(bG, fMat); bm.position.set(b.x, b.y, b.rimZ); bm.castShadow = true; G0.add(bm);
    const lgG = new THREE.CylinderGeometry(1.8, 1.8, b.rimZ - 12, 6); lgG.rotateX(PI / 2); lgG.translate(0, 0, (b.rimZ - 12) / 2); S.disp.push(lgG); const lg = new THREE.Mesh(lgG, M.mast); lg.position.set(b.x, b.y, 0); G0.add(lg);
  }
  // campanas
  S.bellMeshes = [];
  const bellG = lathe([[0.1, 15], [3, 15], [5, 13], [6, 9], [7.5, 3], [10, 0.5], [10.6, 0]], 20); bellG.translate(0, 0, -15); S.disp.push(bellG);
  for (const b of T.bells) {
    const P = T.paths[b.path], i = b.i; const U = [P.U[i * 3], P.U[i * 3 + 1], P.U[i * 3 + 2]]; const tl = Math.hypot(P.T[i * 3], P.T[i * 3 + 1]) || 1; const bh = [-P.T[i * 3 + 1] / tl, P.T[i * 3] / tl];
    const sd = b.side; const px = P.px[i] + bh[0] * sd * 15, py = P.py[i] + bh[1] * sd * 15, pz = P.pz[i] + 30;
    const mat = b.color >= 0 ? M.col[b.color] : M.brass; const g = new THREE.Group(); g.position.set(px, py, pz);
    const bell = new THREE.Mesh(bellG, mat); bell.castShadow = true; g.add(bell);
    const armA = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), M.mast); armA.userData.own = false; segMatrix(armA.matrix, [0, 0, 1], [P.px[i] - px + bh[0] * sd * 30 * 0, P.py[i] - py, -pz + 4], 2.2, 2.2); armA.matrixAutoUpdate = false; S.disp.push(armA.geometry);
    const postH = pz + 2; const postG2 = new THREE.CylinderGeometry(1.8, 1.8, postH, 6); postG2.rotateX(PI / 2); postG2.translate(0, 0, postH / 2); S.disp.push(postG2);
    const post = new THREE.Mesh(postG2, M.mast); post.position.set(px + bh[0] * sd * 12, py + bh[1] * sd * 12, 0); G0.add(post);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), M.mast); S.disp.push(top.geometry); segMatrix(top.matrix, [px + bh[0] * sd * 12, py + bh[1] * sd * 12, pz + 1], [px, py, pz + 1], 2.4, 2.4); top.matrixAutoUpdate = false; G0.add(top);
    G0.add(g); S.bellMeshes.push({ g, bell, t: 0, b });
    if (b.color >= 0) { const lab = labelSprite(S.mode === 'reto' && S.reto && S.reto.R.kind === 'order' ? tr('notes').split('|')[b.color] : '', '#' + COLS[b.color].toString(16).padStart(6, '0'), 16); if (lab.material.map) S.disp.push(lab.material.map); lab.material.userData = {}; S.disp.push(lab.material); lab.position.set(px, py, pz + 18); lab.visible = !!(S.reto && S.reto.R.kind === 'order'); G0.add(lab); }
  }
  // bifurcadores
  S.swMeshes = [];
  for (const w of T.switches) {
    const g = new THREE.Group(); g.position.set(w.x, w.y, w.z - 4); G0.add(g);
    const plateG = new THREE.CylinderGeometry(9, 9, 4, 6); plateG.rotateX(PI / 2); S.disp.push(plateG); const plate = new THREE.Mesh(plateG, M.dark); plate.position.z = -3; g.add(plate);
    const lev = new THREE.Group(); g.add(lev);
    const armG = new THREE.BoxGeometry(26, 3, 3); armG.translate(13, 0, 0); S.disp.push(armG); const arm = new THREE.Mesh(armG, M.orange); lev.add(arm);
    const knobG = new THREE.SphereGeometry(4, 12, 8); S.disp.push(knobG); const knob = new THREE.Mesh(knobG, M.orange); knob.position.x = 26; lev.add(knob);
    const hitG = new THREE.SphereGeometry(30, 8, 6); S.disp.push(hitG); const hm = new THREE.MeshBasicMaterial({ visible: false }); S.disp.push(hm); const hit = new THREE.Mesh(hitG, hm); hit.userData.sw = w.id; g.add(hit);
    const lab = labelSprite(String(w.key), '#ff9127', 17); S.disp.push(lab.material.map, lab.material); lab.position.set(0, 0, 26); g.add(lab);
    S.swMeshes.push({ g, lev, hit, w, ang: 0 });
  }
  if (S.semMesh) S.semMesh.visible = S.sem;
  updInfo();
  // marco de la cámara
  const c = S.cam; c.tgt.copy(S.center); c.target.copy(S.center); c.dist = S.size * 1.35 + 300;
}
function swAngle(w) { // dirección de la rama activa para la palanca
  const P = S.T.paths[w.out[w.state]]; const i = Math.min(P.n - 1, 12); return Math.atan2(P.py[i] - w.y, P.px[i] - w.x);
}
// ---------- canicas ----------
function makeSim(T) {
  S.sim = new Sim(T); S.marbleMeshes = []; S.trails = [];
}
function addMarbleMesh(m) {
  const mesh = new THREE.Mesh(S.sphereG, m.color >= 0 ? S.mats.col[m.color] : S.mats.chrome); mesh.castShadow = true; S.dynG.add(mesh);
  const N = 26, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const tm = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); tm.userData = {};
  const line = new THREE.Line(tg, tm); line.frustumCulled = false; line.userData.own = true; S.dynG.add(line);
  S.marbleMeshes[m.id] = mesh; S.trails[m.id] = { line, pts: [], N };
}
function setMarbleColor(m, c) { m.color = c; const mesh = S.marbleMeshes[m.id]; if (mesh) mesh.material = c >= 0 ? S.mats.col[c] : S.mats.chrome; }
function fillMarbles(n) {
  const T = S.T, sim = S.sim, F = T.paths[T.feeder];
  for (let k = sim.ms.length; k < n; k++) { const m = sim.add({ mode: 'wait', path: T.feeder, s: Math.max(0, F.L - k * 2.05 * MR), v: 0 }); addMarbleMesh(m); if (k * 2.05 * MR > F.L) { m.mode = 'funnel'; m.ft = 0.2 * k; m.fth = k; } }
}
// ---------- modos ----------
function startContemplar(seed, quiet) {
  hideCard(); S.reto = null; S.arc = null;
  const T = genTrack(seed, {}); if (!T) { return startContemplar(seed + 1, quiet); }
  S.seed = seed; LS.set('seed', seed); setTrack(T); makeSim(T); fillMarbles(S.nMarbles);
  S.sim.auto = true; S.ui.score.style.display = 'none'; S.ui.rp.style.display = 'none';
  if (!quiet) { S.mode = 'cont'; toast(tr('seed') + ' ' + seed); }
  updChips();
}
function rollDice() { if (S.mode !== 'cont' && S.mode !== 'menu') return; let s; do { s = 1 + Math.floor(Math.random() * 9999); } while (s === S.seed); const wasMenu = S.mode === 'menu'; startContemplar(s, wasMenu); if (!wasMenu) S.mode = 'cont'; flash(0.25); S.audio.whoosh(); }
function setMarbles(n) {
  if (S.mode !== 'cont' && S.mode !== 'menu') return; n = clamp(n, 1, 12); if (n === S.nMarbles) return; S.nMarbles = n;
  if (n > S.sim.ms.length) fillMarbles(n);
  else { while (S.sim.ms.length > n) { const m = S.sim.ms.pop(); const mesh = S.marbleMeshes.pop(); S.dynG.remove(mesh); const tr0 = S.trails.pop(); S.dynG.remove(tr0.line); tr0.line.geometry.dispose(); tr0.line.material.dispose(); } }
  updChips();
}
function restart() {
  hideCard();
  if (S.mode === 'cont' || S.mode === 'menu') startContemplar(S.seed, S.mode === 'menu');
  else if (S.mode === 'arc') startArcade(S.arc.level);
  else if (S.mode === 'reto') startReto(S.reto.idx, S.reto.val);
}
// --- Arcade ---
function startArcade(li) {
  hideMenu(); hideCard(); S.toastT = 0.01; S.reto = null; const L = ARC_LEVELS[li];
  const T = genTrack(L.seed, { switches: L.sw, targets: true, jumps: false, maxLoops: L.loops });
  S.mode = 'arc'; setTrack(T); makeSim(T); S.sim.auto = true;
  S.arc = { level: li, L, lives: 3, goal: L.goal, done: 0, combo: 1, maxCombo: 1, score: li === 0 ? 0 : (S.arc && S.arc.level === li - 1 && S.arc.carry != null ? S.arc.carry : 0), t: 0, wrong: 0, rng: mkRng(L.seed * 31 + 7), ncol: L.sw + 1, over: false, lvl: 0 };
  S.score = S.arc.score; S.shown = S.score;
  fillMarbles(L.marbles); for (const m of S.sim.ms) setMarbleColor(m, Math.floor(S.arc.rng() * S.arc.ncol));
  S.cam.mode = 'free'; S.cam.theta = -1.1; S.cam.phi = 0.78; S.cam.dist = S.size * 1.25 + 260;
  S.ui.score.style.display = ''; S.ui.rp.style.display = 'none'; updChips(); updScore(true); refreshTexts();
  present(tr('level') + ' ' + (li + 1), tr('ready'), tr('arc_help'));
}
function updScore(full) {
  const a = S.arc; if (!a) return; const ui = S.ui.score;
  const rec = LS.get('arc_rec', 0);
  if (full || !ui.firstChild) {
    ui.innerHTML = '<div class="row"><span>' + tr('level') + '</span><span class="val" data-k="lv"></span></div>'
      + '<div class="row"><span>' + tr('goal') + '</span><span class="val" data-k="goal"></span></div>'
      + '<div class="row"><span>' + tr('lives') + '</span><span class="dots" data-k="lives"></span></div>'
      + '<div class="row"><span>' + tr('score') + '</span><span class="cmb" data-k="cmb"></span></div><div class="big" data-k="sc"></div>'
      + '<div class="row"><span>' + tr('record') + '</span><span class="val" data-k="rec"></span></div>'
      + '<div class="row" style="margin-top:6px"><span>' + tr('next') + '</span><span class="dots" data-k="next"></span></div>'
      + '<div class="tgt" data-k="tgt"></div>';
  }
  const q = (k) => ui.querySelector('[data-k="' + k + '"]');
  q('lv').textContent = (a.level + 1) + ' / ' + ARC_LEVELS.length; q('goal').textContent = a.done + ' / ' + a.goal;
  q('lives').innerHTML = [0, 1, 2].map(i => '<span class="dot' + (i < a.lives ? '' : ' off') + '"></span>').join('');
  q('cmb').textContent = a.combo > 1 ? 'x' + a.combo + ' ' + tr('combo') : ''; q('sc').textContent = fmt6(S.shown); q('rec').textContent = fmt6(Math.max(rec, 0));
  // próximas canicas por orden de llegada al clasificador
  const order = S.sim.ms.filter(m => m.mode === 'rail' && m.path === S.T.main).sort((x, y) => y.s - x.s).concat(S.sim.ms.filter(m => m.mode === 'lift').sort((x, y) => y.z - x.z));
  q('next').innerHTML = order.slice(0, 4).map(m => '<span class="dot" style="background:radial-gradient(circle at 35% 30%,#fff,#' + COLS[m.color].toString(16).padStart(6, '0') + ' 40%,#000 95%)"></span>').join('');
  if (full) { const cn = tr('cols').split('|'); q('tgt').innerHTML = S.T.bells.filter(b => b.color >= 0).map(b => '<span class="tg"><span class="dot" style="background:#' + COLS[b.color].toString(16).padStart(6, '0') + '"></span>' + cn[b.color] + '</span>').join(''); }
}
function arcDeliver(m, P) {
  const a = S.arc; if (!a || a.over || P.color < 0) return;
  if (m.color === P.color) {
    a.done++; const pts = 100 * a.combo * (a.level + 1); a.score += pts; a.lvl += pts; a.combo = Math.min(8, a.combo + 1); a.maxCombo = Math.max(a.maxCombo, a.combo);
    S.audio.good(a.combo); popText('+' + pts + (a.combo > 2 ? '  x' + (a.combo - 1) : ''), m.pos, '#ffb066');
    burst(m.pos, COLS[m.color], 26, 1);
    if (a.done >= a.goal) { arcEnd(true); }
  } else {
    a.lives--; a.combo = 1; a.wrong++; S.audio.bad(); S.cam.shake = 14; toast(tr('wrong'), '#ff5a3c'); burst(m.pos, 0xff3322, 30, 1.3);
    if (a.lives <= 0) arcEnd(false);
  }
  S.score = a.score; updScore();
}
function arcEnd(win) {
  const a = S.arc; a.over = true; a.win = win;
  const lifeB = win ? a.lives * 500 : 0, comboB = (a.maxCombo - 1) * 150, timeB = win ? Math.max(0, Math.round((a.goal * 9 - a.t) * 20)) : 0;
  const base = a.lvl; a.score += lifeB + comboB + timeB; S.score = a.score; a.carry = a.score;
  const stars = win ? a.lives : 0;
  const st = LS.get('arc_stars', []); if (stars > (st[a.level] || 0)) { st[a.level] = stars; LS.set('arc_stars', st); }
  const rec = LS.get('arc_rec', 0); const nr = a.score > rec; if (nr) LS.set('arc_rec', a.score);
  const last = a.level === ARC_LEVELS.length - 1;
  if (win) { colofon(last); }
  setTimeout(() => {
    if (!S || S.mode !== 'arc' || S.arc !== a) return;
    const rows = [[tr('r_deliv') + ' (' + a.done + ')', base], [tr('r_combo') + ' (x' + a.maxCombo + ')', comboB], [tr('r_lives') + ' (' + (win ? a.lives : 0) + ')', lifeB], [tr('r_time'), timeB]];
    showCard(win ? (last ? tr('champion') : tr('lvl_ok')) : tr('lvl_ko'), tr('level') + ' ' + (a.level + 1), rows, a.score, stars, nr,
      [[tr('again'), () => startArcade(a.level), true], win && !last ? [tr('nextb'), () => { const c = a.score; startArcade(a.level + 1); S.arc.score = c; S.score = c; S.shown = c; updScore(); }] : null, [tr('exitb'), () => showMenu('arc'), true]]);
  }, win ? (last ? 5200 : 2600) : 1400);
}
// --- Retos ---
function startReto(idx, val) {
  hideMenu(); hideCard(); S.arc = null; const R = RETOS[idx];
  S.reto = { idx, R, val: val != null ? val : (R.p ? R.p.def : 0), cal: null, run: null, res: null, pick: -1 };
  S.mode = 'reto'; S.ui.score.style.display = 'none'; S.toastT = 0.01;
  try { S.reto.cal = retoCalib(R); } catch (e) { S.reto.cal = {}; }
  if (R.id === 7) { R.p.def = 6.5; if (val == null) S.reto.val = 6.5; }
  buildRetoTrack(); buildRetoPanel(); updChips(); refreshTexts();
  S.cam.mode = 'free'; S.cam.theta = -1.25; S.cam.phi = 0.55; S.cam.dist = S.size * 1.1 + 200;
  present(tr('reto') + ' ' + (idx + 1), tr(R.key), tr(R.key + 'd', S.reto.cal.lo, S.reto.cal.hi));
}
function buildRetoTrack() {
  const r = S.reto, R = r.R; let T;
  if (R.kind === 'route' || R.kind === 'order') { T = genTrack(R.seed, { switches: R.sw, targets: true, jumps: false, maxLoops: R.sw === 1 ? 1 : 2 }); }
  else if (R.id === 4) T = R.build(r.val, r.cal.nominal);
  else T = R.build(r.val);
  setTrack(T); makeSim(T); S.sim.auto = false; S.sim.liftOn = false; r.run = null;
}
function buildRetoPanel() {
  const r = S.reto, R = r.R, rp = S.ui.rp; rp.style.display = ''; rp.innerHTML = '';
  const ph = el('div', 'ph', '<span style="flex:1">' + tr('reto') + ' ' + (r.idx + 1) + ' · ' + tr(R.key) + '</span>', rp); tipOn(ph, tr('t_card'));
  const rb = el('button', 'sb', svg('reset', 16), ph); tipOn(rb, tr('t_resetpos')); rb.onclick = () => { S.audio.btn(); resetPanel(rp); };
  makeDrag(rp, ph);
  const bd = el('div', 'bd', '', rp); el('p', '', tr(R.key + 'd', r.cal.lo, r.cal.hi), bd);
  if (R.p) {
    const fmtv = (v) => (R.p.step < 1 ? (+v).toFixed(1) : v) + ' ' + R.p.unit;
    const lb = el('div', 'lbl', '<span>' + tr(R.p.k) + '</span><b>' + fmtv(r.val) + '</b>', bd);
    const inp = el('input', '', null, bd); inp.type = 'range'; inp.min = R.p.min; inp.max = R.p.max; inp.step = R.p.step; inp.value = r.val; tipOn(inp, tr('t_param'));
    inp.oninput = () => { r.val = +inp.value; lb.querySelector('b').textContent = fmtv(r.val); clearTimeout(r.tmo); r.tmo = setTimeout(() => { buildRetoTrack(); }, 120); };
    inp.onchange = () => S.audio.btn();
    r.inp = inp;
  }
  if (R.kind === 'race') {
    const pk = el('div', 'pick', '', bd);
    [['pick_a', 0], ['pick_b', 1]].forEach(([k, i]) => { const b = el('button', 'bigb' + (r.pick === i ? '' : ' sec'), tr(k), pk); tipOn(b, tr('t_pick')); b.onclick = () => { S.audio.btn(); r.pick = i; retoRelease(); }; });
  } else {
    const b = el('button', 'bigb', svg('play', 18) + tr('release'), bd); b.style.marginTop = '10px'; b.style.width = '100%'; tipOn(b, tr('t_release')); b.onclick = () => { S.audio.btn(); retoRelease(); };
  }
  r.resEl = el('div', 'res', '', bd);
  const stars = LS.get('reto_stars', [])[r.idx] || 0; el('div', '', starsHTML(stars, 18), bd).style.marginTop = '6px';
}
function retoRelease() {
  const r = S.reto; if (!r) return; const R = r.R; hideCard();
  if (r.tmo) { clearTimeout(r.tmo); r.tmo = null; buildRetoTrack(); }
  else { makeSim(S.T); S.sim.auto = false; S.sim.liftOn = false; }
  const T = S.T; r.res = null; r.resEl && (r.resEl.textContent = '');
  r.run = { t0: 0, spawned: 0, order: [], deliveries: 0, total: 0, fin: {} };
  if (R.kind === 'route' || R.kind === 'order') { r.run.total = R.colors.length; r.run.next = 0; S.sim.liftOn = false; }
  else if (R.kind === 'race') {
    const rc = T.race; const A = T.paths[rc.A], B = T.paths[rc.B];
    for (const [P, g] of [[A, rc.gA], [B, rc.gB]]) { const m = S.sim.add({ mode: 'rail', path: P.id, s: P.S[g + 2], v: 0 }); addMarbleMesh(m); }
    setMarbleColor(S.sim.ms[0], 0); setMarbleColor(S.sim.ms[1], 1); S.tsTarget = 0.3; S.slowT = 4;
  } else { const m = S.sim.add({ mode: 'rail', path: T.main, s: 0.5, v: T.v0 }); addMarbleMesh(m); }
  S.cam.follow = 0; S.paused = false; refreshTexts();
}
function retoTick() {
  const r = S.reto; if (!r || !r.run || r.res) return; const R = r.R, run = r.run, sim = S.sim;
  if ((R.kind === 'route' || R.kind === 'order') && run.next < R.colors.length && sim.t >= run.next * R.gap) {
    const m = sim.add({ mode: 'rail', path: S.T.main, s: 0.5, v: S.T.v0 }); addMarbleMesh(m); setMarbleColor(m, R.colors[run.next]); run.next++;
  }
  if (R.kind !== 'route' && R.kind !== 'order' && R.kind !== 'race') {
    const m = sim.ms[0]; if (m && m.mode === 'rail' && m.stillT > 1.2) retoResult(false, 'why_stall');
  }
  if (R.kind === 'race') {
    const rc = S.T.race;
    for (const m of sim.ms) { const fin = m.path === rc.A ? rc.fA : m.path === rc.B ? rc.fB : -1; if (fin >= 0 && run.fin[m.id] == null && m.s >= S.T.paths[m.path].S[fin]) run.fin[m.id] = sim.t; }
    if (run.fin[0] != null && run.fin[1] != null) { const w = run.fin[0] < run.fin[1] ? 0 : 1; const name = tr(w ? 'pick_b' : 'pick_a'); r.raceWinner = w; retoResult(w === r.pick, w === r.pick ? 'race_ok' : 'race_ko', name); }
  }
}
function retoEvent(e, m) {
  const r = S.reto; if (!r || !r.run || r.res) return; const R = r.R, run = r.run;
  if (R.kind === 'route' || R.kind === 'order') {
    if (e.type === 'funnel') { const P = S.T.paths[e.path]; if (P.color >= 0) { run.order.push(P.color); if (R.kind === 'route' && P.color === m.color) { run.deliveries++; S.audio.good(run.deliveries); burst(m.pos, COLS[m.color], 20, 1); } else if (R.kind === 'route') S.audio.bad(); }
      if (run.order.length >= run.total) {
        if (R.kind === 'route') { const n = run.deliveries, st = n >= 5 ? 3 : n >= 4 ? 2 : n >= 3 ? 1 : 0; retoResult(st > 0, 'route', n, st); }
        else { let n = 0; for (let i = 0; i < 3; i++) if (run.order[i] === i) n++; else break; const st = n >= 3 ? 3 : n === 2 ? 1 : 0; retoResult(st > 0, 'order', n, st); }
      } }
    if (e.type === 'derail') { run.order.push(-1); }
    return;
  }
  if (R.kind === 'race') return;
  if (e.type === 'derail') retoResult(false, 'why_derail');
  else if (e.type === 'miss') retoResult(false, 'why_miss');
  else if (e.type === 'funnel') retoResult(true, 'ok', null, null, { t: S.sim.t, catchD: run.catchD });
  else if (e.type === 'catch') run.catchD = e.d;
}
function retoResult(ok, why, a1, a2, res) {
  const r = S.reto; if (r.res) return; const R = r.R; let stars = 0, msg = '';
  if (why === 'route') { stars = a2; msg = tr('why_route', a1, R.colors.length); }
  else if (why === 'order') { stars = a2; msg = tr('why_order', a1); }
  else if (why === 'race_ok') { stars = 3; msg = tr('why_guess_ok', a1); }
  else if (why === 'race_ko') { stars = 0; msg = tr('why_guess_ko', a1); }
  else if (!ok) { msg = tr(why); }
  else {
    stars = retoStars(R, r.cal, r.val, Object.assign({ ok: true }, res));
    if (R.id === 4) msg = tr('catchd', Math.round(res.catchD || 0)); else msg = tr('t_arrive', res.t.toFixed(1));
    if (R.id === 5 && stars === 0) msg = tr('why_slowt', res.t.toFixed(1), 20);
    if (R.id === 7 && stars === 0) msg = tr('why_win', res.t.toFixed(1), r.cal.lo, r.cal.hi);
    if (stars > 0 && stars < 3) msg += ' ' + tr('best_hint');
  }
  const pass = stars > 0;
  r.res = { ok: pass, stars }; if (r.resEl) r.resEl.textContent = msg;
  const st = LS.get('reto_stars', []); if (stars > (st[r.idx] || 0)) { st[r.idx] = stars; LS.set('reto_stars', st); }
  if (pass) { S.audio.good(stars * 2); if (stars === 3) colofon(false, true); } else { S.audio.bad(); }
  setTimeout(() => {
    if (!S || S.mode !== 'reto' || S.reto !== r) return;
    showCard(pass ? tr('r_ok') : tr('r_ko'), tr('reto') + ' ' + (r.idx + 1) + ' · ' + tr(R.key), [[msg, null]], null, stars, false,
      [[tr('again'), () => { hideCard(); r.run = null; retoRelease(); }, true], pass && r.idx < RETOS.length - 1 ? [tr('nextb'), () => startReto(r.idx + 1)] : null, [tr('exitb'), () => showMenu('ret'), true]]);
  }, pass ? 1500 : 1100);
}
// ---------- presentación, tarjetas, efectos ----------
function present(l1, l2, l3) {
  const p = S.ui.pres; S.presT = 2.2; S.paused = false;
  p.innerHTML = '<div class="l1 pop">' + l1 + '</div><div class="l2 pop">' + l2 + '</div>' + (l3 ? '<div class="l3">' + l3 + '</div>' : '');
  S.audio.blip(false); S.presStage = 0;
}
function presTick(dt) {
  if (S.presT <= 0) return; const old = S.presT; S.presT -= dt; const p = S.ui.pres;
  if (old > 0.8 && S.presT <= 0.8) { const l2 = p.querySelector('.l2'); if (l2) { l2.textContent = tr('go'); l2.classList.remove('pop'); void l2.offsetWidth; l2.classList.add('pop'); } S.audio.blip(true); flash(0.18); }
  if (S.presT <= 0) p.innerHTML = '';
}
function showCard(title, sub, rows, total, stars, nr, btns) {
  const sh = S.ui.shade; sh.style.display = 'flex'; sh.innerHTML = '';
  const c = el('div', 'card pop', '', sh); el('h2', '', title, c); el('div', 'sub', sub, c);
  el('div', '', starsHTML(stars, 46), c);
  for (const [k, v] of rows) { const ln = el('div', 'ln', '<span>' + k + '</span>' + (v != null ? '<b data-v="' + v + '">0</b>' : ''), c); }
  if (total != null) { const t = el('div', 'tot', '<span>' + tr('total') + '</span><b data-v="' + total + '">0</b>', c); if (nr) el('div', 'nr', tr('newrec'), c); }
  const bts = el('div', 'bts', '', c);
  for (const b of btns) { if (!b) continue; const bb = el('button', 'bigb' + (b[2] ? ' sec' : ''), b[0], bts); tipOn(bb, b[0]); bb.onclick = () => { S.audio.btn(); hideCard(); b[1](); }; }
  S.countUp = { els: [...c.querySelectorAll('[data-v]')], t: 0 };
}
function hideCard() { if (S && S.ui) { S.ui.shade.style.display = 'none'; S.ui.shade.innerHTML = ''; S.countUp = null; } }
function toast(text, col) { const t = S.ui.toast; t.textContent = text; t.style.color = col || '#ffb066'; t.style.opacity = 1; t.style.transform = 'translate(-50%,0) scale(1)'; S.toastT = 1.4; }
function flash(a) { const f = S.ui.flash; f.style.transition = 'none'; f.style.opacity = a; void f.offsetWidth; f.style.transition = 'opacity .45s'; f.style.opacity = 0; }
function popText(text, pos, col) {
  const d = el('div', '', text, S.root); d.style.cssText = 'position:absolute;z-index:7;pointer-events:none;font:800 20px system-ui;color:' + col + ';text-shadow:0 2px 0 #000a;transition:transform 1s,opacity 1s;white-space:nowrap';
  S.fx.push({ d, p: new THREE.Vector3(pos[0], pos[1], pos[2] + 10), t: 1.1 });
}
function burst(p, col, n, sp) {
  const c = new THREE.Color(col);
  for (let k = 0, i = 0; k < S.spk.length && i < n; k++) { const s = S.spk[k]; if (s.life > 0) continue; i++; s.life = 0.5 + Math.random() * 0.5; s.p = [p[0], p[1], p[2]];
    const a = Math.random() * TAU, b = Math.random() * 1.2, v = (250 + Math.random() * 500) * (sp || 1); s.v = [Math.cos(a) * Math.cos(b) * v, Math.sin(a) * Math.cos(b) * v, Math.sin(b) * v + 200]; s.c = [c.r, c.g, c.b]; }
}
function confetti(center, n) {
  for (let k = 0, i = 0; k < S.cf.length && i < n; k++) { const f = S.cf[k]; if (f.life > 0) continue; i++; f.life = 2.5 + Math.random() * 1.5;
    f.p = [center.x + (Math.random() - 0.5) * 120, center.y + (Math.random() - 0.5) * 120, center.z + 80]; const a = Math.random() * TAU, v = 200 + Math.random() * 450;
    f.v = [Math.cos(a) * v, Math.sin(a) * v, 500 + Math.random() * 600]; f.r = [Math.random() * 6, Math.random() * 6, Math.random() * 6]; f.w = [Math.random() * 10 - 5, Math.random() * 10 - 5, Math.random() * 10 - 5];
    f.c.setHex([0xff9127, 0xffb066, 0x3d8bff, 0xe0457b, 0x9b6bff, 0xffffff][Math.floor(Math.random() * 6)]); }
}
function colofon(big, small) {
  const c = S.center.clone(); confetti(c, big ? 180 : small ? 70 : 120); flash(big ? 0.5 : 0.3); S.tsTarget = 0.35; S.slowT = big ? 2.5 : 1.2;
  if (big) { S.audio.fanfare(); S.cam.mode = 'cine'; S.cam.shot = 0; S.cam.cineT = 0; toast(tr('champion')); }
  else S.audio.good(6);
  S.bellMeshes.forEach((b, i) => setTimeout(() => { if (!S || !b.g) return; b.t = 1; S.audio.bell(NOTES[(b.b.color >= 0 ? b.b.color : i) % 4], 0.8); }, i * 160));
}
// ---------- controles ----------
function togglePause() { S.paused = !S.paused; const b = S.ui.bPause; b.innerHTML = svg(S.paused ? 'play' : 'pause') + '<span>' + tr(S.paused ? 'b_play' : 'b_pause') + '</span>'; setOn(b, S.paused); }
function toggleSem() { S.sem = !S.sem; LS.set('sem', S.sem); setOn(S.ui.bSem, S.sem); if (S.semMesh) S.semMesh.visible = S.sem; updLegend(); }
function toggleSlow() { S.slow = !S.slow; setOn(S.ui.bSlow, S.slow); }
function toggleSnd() { S.audio.setSfx(!S.audio.sfxOn); const b = S.ui.bSnd; b.innerHTML = svg(S.audio.sfxOn ? 'snd' : 'sndoff') + '<span>' + tr('b_snd') + '</span>'; setOn(b, S.audio.sfxOn); }
function toggleMus() { S.audio.init(); S.audio.setMus(!S.audio.musOn); setOn(S.ui.bMus, S.audio.musOn); }
function toggleKeys() { S.keysOn = !S.keysOn; LS.set('keys', S.keysOn); S.ui.kc.style.display = S.keysOn ? '' : 'none'; setOn(S.ui.bKeys, S.keysOn); }
function toggleFull() { try { if (document.fullscreenElement) document.exitFullscreen(); else S.root.requestFullscreen(); } catch (e) { } }
function nextCam() { const c = S.cam; c.mode = { free: 'cine', cine: 'board', board: 'free' }[c.mode]; c.cineT = 0; refreshTexts(); toast(tr({ free: 'cam_free', cine: 'cam_cine', board: 'cam_board' }[c.mode])); }
function flipSwitch(id) {
  const w = S.T && S.T.switches[id]; if (!w) return; if (S.mode === 'cont' || S.mode === 'menu') return;
  w.state = 1 - w.state; S.audio.clack(500); S.audio.btn(); const sm = S.swMeshes[id]; if (sm) sm.kick = 1;
}
function doKey(k) {
  if (!S) return; S.audio.init();
  const lk = k.length === 1 ? k.toLowerCase() : k;
  if (lk === 'Escape') { if (S.ui.shade.style.display !== 'none') { hideCard(); return; } close(); return; }
  if (lk === ' ') togglePause(); else if (lk === 'r') restart(); else if (lk === 'c') nextCam(); else if (lk === 'v') { S.cam.follow = (S.cam.follow + 1) % Math.max(1, S.sim.ms.length); }
  else if (lk === 'd') rollDice(); else if (lk === '+' || lk === '=') setMarbles(S.nMarbles + 1); else if (lk === '-') setMarbles(S.nMarbles - 1);
  else if (lk === '1' || lk === '2' || lk === '3') flipSwitch(+lk - 1);
  else if (lk === 's') toggleSem(); else if (lk === 'l') toggleSlow(); else if (lk === 'h') toggleKeys(); else if (lk === 'f') toggleFull();
  else if (lk === 'm') toggleMus(); else if (lk === 'n') toggleSnd();
  else if (lk === 'Enter') { if (S.mode === 'reto' && S.reto.R.kind !== 'race') retoRelease(); }
}
function onKey(e) {
  if (!S) return; if (e.target && (e.target.tagName === 'INPUT' && e.target.type !== 'range')) return;
  const k = e.key; if ([' ', 'Enter', 'Escape'].includes(k) || /^[a-zA-Z0-9+\-=]$/.test(k)) { e.preventDefault(); doKey(k === '-' || k === '_' ? '-' : k); }
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pickSwitch(e) {
  if (!S.swMeshes || !S.swMeshes.length) return -1; const r = S.renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, S.camera);
  const hits = ray.intersectObjects(S.swMeshes.map(s => s.hit), false); return hits.length ? hits[0].object.userData.sw : -1;
}
function onDown(e) {
  S.audio.init(); S.ui.lmenu.style.display = 'none'; const c = S.cam;
  if (e.pointerType === 'touch') { S.touches = S.touches || new Map(); S.touches.set(e.pointerId, [e.clientX, e.clientY]); }
  if (e.button === 0) { const id = pickSwitch(e); if (id >= 0) { flipSwitch(id); return; } }
  if (e.button === 1) { const now = performance.now(); if (now - (S.lastMid || 0) < 350) { frameAll(); S.lastMid = 0; return; } S.lastMid = now; }
  S.drag = { b: e.button, x: e.clientX, y: e.clientY, touch: e.pointerType === 'touch' };
  if (c.mode !== 'free' && (e.button === 2 || e.button === 1 || e.pointerType === 'touch' || e.button === 0)) { c.mode = 'free'; refreshTexts(); c.theta = Math.atan2(S.camera.position.y - c.target.y, S.camera.position.x - c.target.x); c.dist = S.camera.position.distanceTo(c.target); c.phi = Math.asin(clamp((S.camera.position.z - c.target.z) / c.dist, -0.2, 1.4)); c.tgt.copy(c.target); }
  e.preventDefault();
}
function onMove(e) {
  if (!S) return; const c = S.cam;
  if (S.touches && S.touches.has(e.pointerId)) {
    const prev = S.touches.get(e.pointerId); S.touches.set(e.pointerId, [e.clientX, e.clientY]);
    if (S.touches.size === 2) { const [a, b] = [...S.touches.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (S.pinch) c.dist = clamp(c.dist * S.pinch / d, 120, 4000); S.pinch = d; return; }
  }
  if (!S.drag) { if (e.target === S.renderer.domElement) { const id = pickSwitch(e); S.renderer.domElement.style.cursor = id >= 0 ? 'pointer' : ''; if (id >= 0) { const r = S.renderer.domElement.getBoundingClientRect(); showTip(tr('t_sw', id + 1), { left: e.clientX - 10, bottom: e.clientY + 14, width: 20, top: e.clientY }); } } return; }
  const dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y; S.drag.x = e.clientX; S.drag.y = e.clientY;
  if (S.drag.b === 2 || S.drag.touch || S.drag.b === 0) { c.theta -= dx * 0.006; c.phi = clamp(c.phi + dy * 0.005, -0.15, 1.45); }
  else if (S.drag.b === 1) { const k = c.dist * 0.0012; const ct = Math.cos(c.theta), stt = Math.sin(c.theta); c.tgt.x += (stt * dx - ct * Math.sin(c.phi) * dy * 0) * k; c.tgt.y += (-ct * dx) * k; c.tgt.z += dy * k; c.tgt.x += 0; }
}
function onUp(e) { if (!S) return; S.drag = null; if (S.touches) { S.touches.delete(e.pointerId); if (S.touches.size < 2) S.pinch = null; } }
function onWheel(e) { e.preventDefault(); const c = S.cam; if (c.mode !== 'free') { c.mode = 'free'; refreshTexts(); } c.dist = clamp(c.dist * Math.exp(e.deltaY * 0.0012), 120, 4000); }
function frameAll() { const c = S.cam; c.mode = 'free'; c.tgt.copy(S.center); c.dist = S.size * 1.35 + 300; c.phi = 0.62; refreshTexts(); }
function resize() { if (!S) return; const w = S.root.clientWidth, h = S.root.clientHeight; S.renderer.setSize(w, h); S.camera.aspect = w / h; S.camera.updateProjectionMatrix(); }
// ---------- cámara ----------
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3();
function followed() { const ms = S.sim ? S.sim.ms : []; if (!ms.length) return null; let m = ms[S.cam.follow % ms.length];
  if (S.cam.mode !== 'free' && ((m.mode !== 'rail' && m.mode !== 'air' && m.mode !== 'basket') || m.path === S.T.feeder)) { let best = null; for (const o of ms) if (o.mode === 'rail' && o.path === S.T.main && (!best || o.s < best.s)) best = o; if (!best) for (const o of ms) if (o.mode === 'rail' && o.path !== S.T.feeder) { best = o; break; } if (best) { S.cam.follow = best.id; m = best; } }
  return m; }
function updCamera(dt) {
  const c = S.cam, cam = S.camera; const k = 1 - Math.exp(-dt * 3.2);
  if (c.mode === 'free') {
    c.target.lerp(c.tgt, 1 - Math.exp(-dt * 8));
    _a.set(Math.cos(c.phi) * Math.cos(c.theta), Math.cos(c.phi) * Math.sin(c.theta), Math.sin(c.phi)).multiplyScalar(c.dist).add(c.target);
    cam.position.lerp(_a, 1 - Math.exp(-dt * 10)); _up.set(0, 0, 1); cam.up.lerp(_up, 0.2); cam.lookAt(c.target);
  } else if (c.mode === 'cine') {
    c.cineT += dt; if (S.mode === 'menu') c.shot = 0; if (c.cineT > 8) { c.cineT = 0; c.shot = (c.shot + 1) % 3; if (c.shot === 1) c.follow = (c.follow + 1) % Math.max(1, S.sim.ms.length); }
    const m = followed(); const ctr = S.center; let pos, look;
    if (c.shot === 0 || !m) { const a = performance.now() * 0.00008 + c.theta, r = S.size * 0.95 + 200; pos = _a.set(ctr.x + Math.cos(a) * r, ctr.y + Math.sin(a) * r, ctr.z + S.size * 0.42 + Math.sin(a * 2.3) * 60); look = _b.copy(ctr); }
    else if (c.shot === 1) { const p = m.pos; const v = m.mode === 'rail' ? S.T.paths[m.path] : null; let tx = 1, ty = 0; if (v) { tx = v.T[m.idx * 3]; ty = v.T[m.idx * 3 + 1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; } c.chT = c.chT || new THREE.Vector3(tx, ty, 0); c.chT.lerp(_b.set(tx, ty, 0), 1 - Math.exp(-dt * 1.5)); pos = _a.set(p[0] - c.chT.x * 130 + c.chT.y * 60, p[1] - c.chT.y * 130 - c.chT.x * 60, p[2] + 85); look = _b.set(p[0] + c.chT.x * 40, p[1] + c.chT.y * 40, p[2]); }
    else { const L = S.T.lift; const a = performance.now() * 0.00012; pos = _a.set(L.x + Math.cos(a) * 170, L.y + Math.sin(a) * 170, 40); look = _b.set(L.x, L.y, L.H * 0.65); }
    cam.position.lerp(pos, k); c.target.lerp(look, k); _up.set(0, 0, 1); cam.up.lerp(_up, 0.1); cam.lookAt(c.target);
  } else { // a bordo
    const m = followed(); if (!m) return; const p = m.pos;
    if (m.mode === 'rail' || m.mode === 'wait') {
      const P = S.T.paths[m.path], i = m.idx, j = Math.min(P.n - 1, i + 14);
      const U = [P.U[i * 3], P.U[i * 3 + 1], P.U[i * 3 + 2]], jj = Math.min(P.n - 1, i + 22);
      _a.set(p[0] + U[0] * 7.5 + P.T[i * 3] * 13, p[1] + U[1] * 7.5 + P.T[i * 3 + 1] * 13, p[2] + U[2] * 7.5 + P.T[i * 3 + 2] * 13);
      _b.set(P.px[jj] + U[0] * 7, P.py[jj] + U[1] * 7, P.pz[jj] + U[2] * 7); _up.set(U[0], U[1], U[2]);
    } else { _a.set(p[0] - 40, p[1] - 40, p[2] + 40); _b.set(p[0], p[1], p[2]); _up.set(0, 0, 1); }
    if (m.mode === 'rail' && c.wasRail) { cam.position.copy(_a); c.target.lerp(_b, 1 - Math.exp(-dt * 20)); } else { cam.position.lerp(_a, 1 - Math.exp(-dt * 8)); c.target.lerp(_b, 1 - Math.exp(-dt * 8)); }
    c.wasRail = m.mode === 'rail'; cam.up.lerp(_up, 1 - Math.exp(-dt * 6)).normalize(); cam.lookAt(c.target);
  }
  if (c.shake > 0) { cam.position.x += (Math.random() - 0.5) * c.shake; cam.position.y += (Math.random() - 0.5) * c.shake; cam.position.z += (Math.random() - 0.5) * c.shake; c.shake *= Math.exp(-dt * 7); if (c.shake < 0.2) c.shake = 0; }
  cam.fov = c.mode === 'board' ? 70 : 40; cam.near = c.mode === 'board' ? 1.5 : 4; cam.updateProjectionMatrix();
}
// ---------- bucle ----------
function frame(now) {
  if (!S) return; S.raf = requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - S.last) / 1000); S.last = now;
  presTick(dt);
  // cámara lenta (efecto breve o modo L)
  if (S.slowT > 0) { S.slowT -= dt; if (S.slowT <= 0) S.tsTarget = 1; }
  const want = S.slow ? 0.3 : S.tsTarget;
  if (S.ui.kc) S.ui.kc.style.visibility = S.ui.menu.style.display !== 'none' ? 'hidden' : ''; S.timeScale += (want - S.timeScale) * (1 - Math.exp(-dt * 6));
  const frozen = S.paused || S.presT > 0.8 || (S.arc && S.arc.over && !S.arc.win) || S.ui.shade.style.display !== 'none' && S.mode !== 'menu';
  const sim = S.sim;
  if (sim && !frozen) {
    S.acc += dt * S.timeScale; let n = 0;
    while (S.acc >= DT && n < 14) { sim.step(); S.acc -= DT; n++; handleEvents(); if (S.reto) retoTick(); }
    if (n >= 14) S.acc = 0;
    if (S.arc && !S.arc.over) S.arc.t += dt * S.timeScale;
  }
  S.audio.setHum(!!sim && !frozen && sim.liftOn && S.mode !== 'reto');
  // música
  S.beatT += dt; if (S.beatT > 0.42) { S.beatT = 0; S.beat++; S.audio.musicTick(S.beat); }
  updVisuals(dt, frozen);
  updCamera(dt);
  S.renderer.render(S.scene, S.camera);
  S.lastInfo = S.renderer.info.render;
}
function handleEvents() {
  const sim = S.sim; const evs = sim.events; if (!evs.length) return;
  for (const e of evs) {
    const m = sim.ms[e.m];
    if (e.type === 'bell') { const bm = S.bellMeshes[e.bell]; if (bm) { bm.t = 1; const c = bm.b.color; S.audio.bell(c >= 0 ? NOTES[c] : 330 + (e.bell % 3) * 55, 0.9); burst([bm.g.position.x, bm.g.position.y, bm.g.position.z - 8], c >= 0 ? COLS[c] : 0xffd27a, 10, 0.4); } }
    else if (e.type === 'clack') { const now = performance.now(); if (now - (S.lastClack || 0) > 70) { S.lastClack = now; S.audio.clack(e.v); } }
    else if (e.type === 'derail') { S.audio.spark(); burst(m.pos, 0xffa040, 40, 1); if (S.mode !== 'menu') toast(tr('derailed'), '#ff6a3c'); S.cam.shake = 8; }
    else if (e.type === 'bounce') { S.audio.thud(e.v); burst([e.x, e.y, 2], 0xffb066, 12, 0.6); }
    else if (e.type === 'funnel') { S.audio.rattle(); if (S.arc) arcDeliver(m, S.T.paths[e.path]); }
    else if (e.type === 'catch') { S.audio.rattle(); S.audio.clack(600); }
    else if (e.type === 'looptop') {
      const f = followed(); if (m === f && (S.cam.mode === 'board' || S.cam.mode === 'cine') && S.mode !== 'arc') { S.tsTarget = 0.3; S.slowT = 0.55; S.audio.whoosh(); }
      if (S.mode === 'reto' && S.reto && (S.reto.R.id === 1 || S.reto.R.id === 2)) { popText(tr('crowned'), m.pos, '#ffb066'); S.audio.whoosh(); }
    }
    else if (e.type === 'switch') { const w = S.T.switches[e.sw]; if (S.mode === 'cont' || S.mode === 'menu') { w.state = 1 - w.state; const sm = S.swMeshes[e.sw]; if (sm) sm.kick = 1; } S.audio.clack(300); }
    else if (e.type === 'top') { if (S.arc) { setMarbleColor(m, Math.floor(S.arc.rng() * S.arc.ncol)); burst(m.pos, COLS[m.color], 14, 0.4); } }
    else if (e.type === 'lift') S.audio.clack(200);
    if (S.reto) retoEvent(e, m);
  }
  evs.length = 0;
}
function updVisuals(dt, frozen) {
  const sim = S.sim; if (!sim) return; const T = S.T;
  let sum = 0, vmax = 0;
  for (const m of sim.ms) {
    const mesh = S.marbleMeshes[m.id]; if (!mesh) continue;
    mesh.position.set(m.pos[0], m.pos[1], m.pos[2]);
    const sp = m.mode === 'rail' ? Math.abs(m.v) : m.mode === 'air' ? Math.hypot(m.vel[0], m.vel[1], m.vel[2]) : 0;
    if (!frozen) { mesh.rotation.x += sp * dt * 0.15 * S.timeScale; mesh.rotation.z += sp * dt * 0.05 * S.timeScale; }
    mesh.visible = !(m.mode === 'floor' && m.ft > 1.3);
    if (m.mode === 'rail' || m.mode === 'air') { sum += sp; vmax = Math.max(vmax, sp); }
    // estela
    const tr0 = S.trails[m.id]; const pts = tr0.pts;
    if (!frozen) { const q0 = pts[0]; if (q0 && Math.hypot(q0[0] - m.pos[0], q0[1] - m.pos[1], q0[2] - m.pos[2]) > 60) pts.length = 0; pts.unshift([m.pos[0], m.pos[1], m.pos[2]]); if (pts.length > tr0.N) pts.pop(); }
    const pa = tr0.line.geometry.attributes.position, ca = tr0.line.geometry.attributes.color; const col = new THREE.Color(m.color >= 0 ? COLS[m.color] : 0xbfd8ff);
    const fast = clamp((sp - 250) / 900, 0, 1);
    for (let i = 0; i < tr0.N; i++) { const q = pts[Math.min(i, pts.length - 1)] || [m.pos[0], m.pos[1], m.pos[2]]; pa.setXYZ(i, q[0], q[1], q[2]); const f = (1 - i / tr0.N) * fast * 0.9; ca.setXYZ(i, col.r * f, col.g * f, col.b * f); }
    pa.needsUpdate = true; ca.needsUpdate = true; tr0.line.visible = m.mode !== 'lift' && m.mode !== 'wait';
  }
  if (!frozen) S.audio.setRoll(sum, vmax); else S.audio.setRoll(0, 0);
  // ascensor
  if (S.helix && !frozen && sim.liftOn) S.helix.rotation.z += dt * S.timeScale * TAU * T.liftSpeed / T.pitch;
  // campanas
  for (const b of S.bellMeshes) { if (b.t > 0) { b.t = Math.max(0, b.t - dt * 1.2); b.bell.rotation.x = Math.sin((1 - b.t) * 18) * b.t * 0.45; const s = 1 + b.t * 0.12; b.bell.scale.set(s, s, s); } }
  // bifurcadores
  for (const sm of S.swMeshes) { const a = swAngle(sm.w); let d = a - sm.ang; while (d > PI) d -= TAU; while (d < -PI) d += TAU; sm.ang += d * (1 - Math.exp(-dt * 14)); sm.lev.rotation.z = sm.ang; if (sm.kick) { sm.kick = Math.max(0, sm.kick - dt * 3); const s = 1 + sm.kick * 0.35; sm.lev.scale.set(s, s, s); } }
  // chispas
  const pa = S.sparks.geometry.attributes.position, ca = S.sparks.geometry.attributes.color;
  for (let i = 0; i < S.spk.length; i++) { const s = S.spk[i]; if (s.life > 0) { s.life -= dt; s.v[2] -= 2500 * dt; for (let k = 0; k < 3; k++) s.p[k] += s.v[k] * dt; if (s.p[2] < 0) { s.p[2] = 0; s.v[2] *= -0.3; } } const f = Math.max(0, Math.min(1, s.life * 2)); pa.setXYZ(i, s.p[0], s.p[1], s.life > 0 ? s.p[2] : -999); ca.setXYZ(i, s.c[0] * f, s.c[1] * f, s.c[2] * f); }
  pa.needsUpdate = true; ca.needsUpdate = true;
  // confeti
  let nc = 0; for (const f of S.cf) { if (f.life <= 0) continue; f.life -= dt; f.v[2] -= 900 * dt; f.v[0] *= 0.985; f.v[1] *= 0.985; f.v[2] = Math.max(f.v[2], -260); for (let k = 0; k < 3; k++) { f.p[k] += f.v[k] * dt; f.r[k] += f.w[k] * dt; } if (f.p[2] < 1) { f.p[2] = 1; f.v = [0, 0, 0]; f.w = [0, 0, 0]; }
    _q.setFromEuler(new THREE.Euler(f.r[0], f.r[1], f.r[2])); _m4.compose(_v1.set(f.p[0], f.p[1], f.p[2]), _q, _s.set(1, 1, 1)); S.conf.setMatrixAt(nc, _m4); S.conf.setColorAt(nc, f.c); nc++; }
  S.conf.count = nc; S.conf.instanceMatrix.needsUpdate = true; if (S.conf.instanceColor) S.conf.instanceColor.needsUpdate = true;
  // textos flotantes
  for (let i = S.fx.length - 1; i >= 0; i--) { const f = S.fx[i]; f.t -= dt; f.p.z += dt * 40; const v = f.p.clone().project(S.camera); const W = S.root.clientWidth, H = S.root.clientHeight; f.d.style.left = ((v.x + 1) / 2 * W - 30) + 'px'; f.d.style.top = ((1 - v.y) / 2 * H - 20) + 'px'; f.d.style.opacity = Math.min(1, f.t * 2); if (f.t <= 0) { f.d.remove(); S.fx.splice(i, 1); } }
  if (S.toastT > 0) { S.toastT -= dt; if (S.toastT <= 0) { S.ui.toast.style.opacity = 0; S.ui.toast.style.transform = 'translate(-50%,-30px)'; } }
  // marcador
  if (S.arc) { const d = S.score - S.shown; if (Math.abs(d) > 0.5) { S.shown += d * (1 - Math.exp(-dt * 6)) + Math.sign(d) * 0.5; } else S.shown = S.score; S.uiT = (S.uiT || 0) + dt; if (S.uiT > 0.12) { S.uiT = 0; updScore(); } }
  if (S.countUp) { S.countUp.t += dt; const u = Math.min(1, S.countUp.t / 1.2); for (const e of S.countUp.els) e.textContent = fmt6(+e.dataset.v * (1 - Math.pow(1 - u, 3))); if (u >= 1) S.countUp = null; }
}
function testHooks() {
  return {
    S: () => S, step(n) { for (let i = 0; i < n; i++) { S.sim.step(); handleEvents(); if (S.reto) retoTick(); } if (S.arc && !S.arc.over) S.arc.t += n * DT; },
    key: (k) => doKey(k), startArcade, startReto, startContemplar, showMenu, retoRelease, flipSwitch, setLang, info: () => S.lastInfo,
    hideMenu, presSkip() { S.presT = 0; S.ui.pres.innerHTML = ''; }, setVal(v) { S.reto.val = v; buildRetoTrack(); buildRetoPanel(); },
  };
}
return { open, close };
