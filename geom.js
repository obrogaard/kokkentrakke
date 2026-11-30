// Geometri for koekkenstigen. Alle maal i mm. Z op, Y ud mod foden, vaeggen ligger bag stigen (negativ Y).
(function (root) {
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;
  const add = (a, b) => a.map((x, i) => x + b[i]), sub = (a, b) => a.map((x, i) => x - b[i]), mul = (a, s) => a.map(x => x * s);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.sqrt(dot(a, a)), nrm = a => mul(a, 1 / len(a));
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  function stadPts(L, Hh, yc, zc, n) {
    n = n || 16;
    const R = Hh / 2, L2 = Math.max(0, L / 2 - R), o = [];
    for (let k = 0; k <= n; k++) { const a = -Math.PI / 2 + k / n * Math.PI; o.push([yc + L2 + R * Math.cos(a), zc + R * Math.sin(a)]); }
    for (let k = 0; k <= n; k++) { const a = Math.PI / 2 + k / n * Math.PI; o.push([yc - L2 + R * Math.cos(a), zc + R * Math.sin(a)]); }
    return o;
  }

  function solve(P, calc) {
    if (calc === "A") P.A = +deg(Math.atan((P.B - P.T) / (2 * P.H))).toFixed(2);
    else if (calc === "T") P.T = Math.round(P.B - 2 * P.H * Math.tan(rad(P.A)));
    else P.B = Math.round(P.T + 2 * P.H * Math.tan(rad(P.A)));
    P.RV = Math.min(P.RV, P.S / 2);
    P.TG = Math.max(P.TG, P.RV);
    if (P.TDauto) P.TD = Math.floor(((P.D - 2 * P.TG - P.TT) / Math.sin(rad(P.HA)) + P.TT) * 2) / 2;
  }

  function geom(P) {
    const { H, S, D, N, TD, TT, B, T, HUS } = P;
    const RUN = H / Math.tan(rad(P.HA)), RISE = H / (N + 1);
    const sides = [];
    for (const sx of [-1, 1]) {
      const p0 = [sx * (B / 2 - S / 2), RUN, 0], p1 = [sx * (T / 2 - S / 2), 0, H];
      const u = nrm(sub(p1, p0)), w = nrm(sub([1, 0, 0], mul(u, u[0]))), v = crs(u, w);
      const Q = add(p0, mul(w, -sx * S / 2));
      const xf = (y, z) => Q[0] - (w[1] * (y - Q[1]) + w[2] * (z - Q[2])) / w[0];
      const at = (c, z) => { const t = (z - c[2]) / u[2]; return add(add(p0, c), mul(u, t)); };
      // hjoerner i tvaersnit (w = tykkelse, v = bredde)
      const corner = (a, b) => add(mul(w, a * S / 2), mul(v, b * D / 2));
      // vange-koordinater paa indersiden: a langs vangen, b fra bagkant
      const ab = p => { const r = sub(p, p0); return [dot(r, u), dot(r, v) + D / 2]; };
      sides.push({ sx, p0, p1, u, w, v, Q, xf, at, corner, ab });
    }
    const L = sides[0];
    // laengder af vangen (yderste kanter)
    let aMin = 1e9, aMax = -1e9, edges = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const c = L.corner(a, b), t0 = (0 - c[2]) / L.u[2], t1 = (H - c[2]) / L.u[2];
      edges.push({ a, b, t0, t1, len: t1 - t0 });
      aMin = Math.min(aMin, t0); aMax = Math.max(aMax, t1);
    }
    const vangeL = aMax - aMin;
    const elev = deg(Math.asin(L.u[2]));
    const trin = [];
    let gods = 1e9, bag = 1e9, husMax = 0;
    for (let i = 1; i <= N; i++) {
      const zc = i * RISE - TT / 2, yc = RUN * (1 - zc / H);
      const sp = stadPts(TD, TT, yc, zc);
      const xFaceL = sp.map(([y, z]) => sides[0].xf(y, z)), xFaceR = sp.map(([y, z]) => sides[1].xf(y, z));
      const xL = Math.min(...xFaceL) - HUS, xR = Math.max(...xFaceR) + HUS;
      husMax = Math.max(husMax, Math.max(...xFaceL) - xL, xR - Math.min(...xFaceR));
      const t = { i, zc, yc, ztop: zc + TT / 2, sp, xL, xR, len: xR - xL, lommer: [] };
      for (const sd of sides) {
        const xe = sd.sx < 0 ? xL : xR;
        let dMax = 0;
        for (const [y, z] of sp) {
          const xfp = sd.xf(y, z);
          dMax = Math.max(dMax, Math.abs(xe - xfp));
          for (const x of [xfp, xe]) gods = Math.min(gods, D / 2 - Math.abs(dot(sub([x, y, z], sd.p0), sd.v)));
        }
        bag = Math.min(bag, S - dMax);
        const c = sd.ab([sd.xf(yc, zc), yc, zc]);
        t.lommer.push({ sx: sd.sx, a: c[0] - aMin, b: c[1], dMin: HUS, dMax });
      }
      trin.push(t);
    }
    // top: stang og beslag
    const hw = (D / 2) / Math.sin(rad(P.HA));
    const yb = z => RUN * (1 - z / H) - hw;
    const xcAt = (sx, z) => sx * ((B - (B - T) * z / H) / 2 - S / 2);
    const RD = P.RD, zr = H - P.RZ, Rw = 21.5;
    const yr = P.TOP === "rul" ? yb(zr + RD / 2 + Rw) - Rw - 4 : yb(zr) - RD / 2 - 9;
    const yw = yr - RD / 2 - 30;
    const nBeslag = Math.max(2, Math.ceil(P.SL / 750) + 1);
    return {
      RUN, RISE, sides, trin, vangeL, aMin, aMax, edges, elev, gods, bag, husMax,
      hw, yb, xcAt, zr, yr, yw, Rw, nBeslag,
      hulVinkel: deg(Math.acos(Math.abs(L.w[0]))), fodFraVaeg: RUN - hw - yw
    };
  }

  const api = { geom, solve, stadPts, rad, deg, add, sub, mul, dot, len, nrm, crs };
  if (typeof module !== "undefined") module.exports = api; else root.STIGE = api;
})(this);
