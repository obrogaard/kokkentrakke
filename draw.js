// Arbejdstegning A3 (420 x 297 mm) som SVG-tekst. Ren funktion: tegning(P, G, meta) -> svg.
(function (root) {
  const SC = [2, 5, 10, 15, 20, 25, 30, 40];
  const f1 = x => (Math.round(x * 10) / 10).toLocaleString("da-DK");
  const f0 = x => Math.round(x).toLocaleString("da-DK");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function pick(size, room) { for (const s of SC) if (size / s <= room) return s; return SC[SC.length - 1]; }

  function tegning(P, G, meta) {
    const out = [];
    const S = (s) => out.push(s);
    const line = (x1, y1, x2, y2, w, dash) => S(`<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}" stroke="#000" stroke-width="${w || 0.35}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`);
    const poly = (pts, w, dash, fill) => S(`<polygon points="${pts.map(p => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ")}" fill="${fill || "none"}" stroke="#000" stroke-width="${w || 0.35}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`);
    const pline = (pts, w, dash) => S(`<polyline points="${pts.map(p => p[0].toFixed(2) + "," + p[1].toFixed(2)).join(" ")}" fill="none" stroke="#000" stroke-width="${w || 0.35}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`);
    const circ = (x, y, r, w, dash) => S(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r.toFixed(2)}" fill="none" stroke="#000" stroke-width="${w || 0.35}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`);
    const txt = (x, y, s, size, anchor, rot, weight) => S(`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${size || 2.5}" text-anchor="${anchor || "start"}"${weight ? ` font-weight="${weight}"` : ""}${rot ? ` transform="rotate(${rot.toFixed(2)} ${x.toFixed(2)} ${y.toFixed(2)})"` : ""}>${esc(s)}</text>`);
    function arrow(x, y, dx, dy) {
      const l = 1.8, wd = 0.55, bx = x - dx * l, by = y - dy * l;
      S(`<polygon points="${x.toFixed(2)},${y.toFixed(2)} ${(bx - dy * wd).toFixed(2)},${(by + dx * wd).toFixed(2)} ${(bx + dy * wd).toFixed(2)},${(by - dx * wd).toFixed(2)}" fill="#000"/>`);
    }
    // maal mellem to punkter (arkkoordinater), forskudt off mm til venstre for p->q
    function dim(p, q, off, label, ts) {
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
      if (L < 0.01) return;
      const ux = dx / L, uy = dy / L, nx = uy, ny = -ux;
      const a = [p[0] + nx * off, p[1] + ny * off], b = [q[0] + nx * off, q[1] + ny * off];
      const sg = Math.sign(off) || 1;
      line(p[0] + nx * sg * 1, p[1] + ny * sg * 1, a[0] + nx * sg * 1.5, a[1] + ny * sg * 1.5, 0.13);
      line(q[0] + nx * sg * 1, q[1] + ny * sg * 1, b[0] + nx * sg * 1.5, b[1] + ny * sg * 1.5, 0.13);
      line(a[0], a[1], b[0], b[1], 0.13);
      arrow(a[0], a[1], -ux, -uy); arrow(b[0], b[1], ux, uy);
      let ang = Math.atan2(uy, ux) * 180 / Math.PI;
      let tn = [nx, ny];
      if (ang > 90.5 || ang < -89.5) { ang += 180; }
      // tekst paa den side der vender "op" i laeseretningen
      const r = ang * Math.PI / 180, upx = Math.sin(r), upy = -Math.cos(r);
      const m = [(a[0] + b[0]) / 2 + upx * 0.9, (a[1] + b[1]) / 2 + upy * 0.9];
      txt(m[0], m[1], label, ts || 2.5, "middle", ang);
    }
    const view = (ox, oy, k) => (h, v) => [ox + h * k, oy - v * k];

    // --- ramme og titelblok ---
    S(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" width="420mm" height="297mm" font-family="Arial, Helvetica, sans-serif">`);
    S(`<rect x="0" y="0" width="420" height="297" fill="#fff"/>`);
    S(`<rect x="10" y="10" width="400" height="277" fill="none" stroke="#000" stroke-width="0.5"/>`);

    const sidesL = G.sides[0], sidesR = G.sides[1];
    // ---------- FORFRA ----------
    const sF = pick(Math.max(P.H + 150, P.SL), 150);
    const kF = 1 / sF, floorY = 180, cxF = 68;
    const F = view(cxF, floorY, kF);
    for (const sd of G.sides) {
      const cIn = sd.corner(-sd.sx, 0), cOut = sd.corner(sd.sx, 0);
      const a0 = sd.at(cOut, 0), a1 = sd.at(cOut, P.H), b0 = sd.at(cIn, 0), b1 = sd.at(cIn, P.H);
      poly([F(a0[0], 0), F(a1[0], P.H), F(b1[0], P.H), F(b0[0], 0)], 0.35);
    }
    for (const t of G.trin) {
      const xl = sidesL.xf(t.yc, t.zc), xr = sidesR.xf(t.yc, t.zc);
      poly([F(xl, t.zc - P.TT / 2), F(xr, t.zc - P.TT / 2), F(xr, t.zc + P.TT / 2), F(xl, t.zc + P.TT / 2)], 0.3);
      poly([F(t.xL, t.zc - P.TT / 2), F(xl, t.zc - P.TT / 2), F(xl, t.zc + P.TT / 2), F(t.xL, t.zc + P.TT / 2)], 0.15, "1 0.7");
      poly([F(xr, t.zc - P.TT / 2), F(t.xR, t.zc - P.TT / 2), F(t.xR, t.zc + P.TT / 2), F(xr, t.zc + P.TT / 2)], 0.15, "1 0.7");
      line(...F(t.xL, t.zc - P.TT / 2), ...F(t.xL, t.zc + P.TT / 2), 0.15, "1 0.7");
      line(...F(t.xR, t.zc - P.TT / 2), ...F(t.xR, t.zc + P.TT / 2), 0.15, "1 0.7");
    }
    poly([F(-P.SL / 2, G.zr - P.RD / 2), F(P.SL / 2, G.zr - P.RD / 2), F(P.SL / 2, G.zr + P.RD / 2), F(-P.SL / 2, G.zr + P.RD / 2)], 0.25);
    line(...F(-P.SL / 2 - 40, 0), ...F(P.SL / 2 + 40, 0), 0.25);
    const bl = sidesL.at(sidesL.corner(-1, 0), 0)[0], br = sidesR.at(sidesR.corner(1, 0), 0)[0];
    const tl = sidesL.at(sidesL.corner(-1, 0), P.H)[0], tr = sidesR.at(sidesR.corner(1, 0), P.H)[0];
    dim(F(br, 0), F(bl, 0), 7, f0(P.B));
    dim(F(tl, P.H), F(tr, P.H), 5, f0(P.T));
    dim(F(P.SL / 2, G.zr + P.RD / 2), F(-P.SL / 2, G.zr + P.RD / 2), -13, "Stang " + f0(P.SL));
    // trin-kaede i venstre side
    let prev = 0; const xd = Math.min(bl, -P.SL / 2) ;
    for (const t of G.trin) { dim(F(xd, prev), F(xd, t.ztop), 4, f0(t.ztop - prev), 2.2); prev = t.ztop; }
    dim(F(xd, prev), F(xd, P.H), 4, f0(P.H - prev), 2.2);
    dim(F(xd, 0), F(xd, P.H), 12, f0(P.H));
    txt(cxF, 192, `FORFRA  1:${sF}`, 3.5, "middle", 0, "bold");
    txt(cxF, 196.5, `Sidevinkel ${f1(P.A)}°`, 2.5, "middle");

    // ---------- FRA SIDEN ----------
    const kS = kF, wallX = 140;
    const SV = view(wallX - G.yw * kS, floorY, kS);
    line(...SV(G.yw, 0), ...SV(G.yw, P.H + 150), 0.35);
    for (let z = 0; z < P.H + 150; z += 100) line(...SV(G.yw, z), ...SV(G.yw - 60, z + 60), 0.13);
    line(...SV(G.yw - 60, 0), ...SV(G.RUN + 300, 0), 0.25);
    const c0 = sidesR.corner(0, -1), c1 = sidesR.corner(0, 1);
    const q = [sidesR.at(c0, 0), sidesR.at(c1, 0), sidesR.at(c1, P.H), sidesR.at(c0, P.H)];
    poly(q.map(p => SV(p[1], p[2])), 0.35);
    for (const t of G.trin) poly(t.sp.map(([y, z]) => SV(y, z)), 0.3);
    circ(...SV(G.yr, G.zr), P.RD / 2 * kS, 0.3);
    if (P.TOP === "rul") { circ(...SV(G.yr, G.zr + P.RD / 2 + G.Rw), G.Rw * kS, 0.25); }
    dim(SV(G.yw, 0), SV(q[0][1], 0), -6, f0(q[0][1] - G.yw));
    dim(SV(G.yw, 0), SV(G.yw, G.zr), -4, f0(G.zr));
    txt(...SV(q[1][1] + 25, 70), `${f1(P.HA)}°`, 2.5);
    S(`<path d="M ${SV(q[1][1] - 260, 0).join(" ")} A ${(260 * kS).toFixed(2)} ${(260 * kS).toFixed(2)} 0 0 1 ${SV(q[1][1] - 260 * Math.cos(P.HA * Math.PI / 180), 260 * Math.sin(P.HA * Math.PI / 180)).join(" ")}" fill="none" stroke="#000" stroke-width="0.13"/>`);
    txt(wallX + 30, 192, `FRA SIDEN  1:${sF}`, 3.5, "middle", 0, "bold");
    txt(wallX + 30, 196.5, `Stang Ø${f0(P.RD)}, ${P.TOP === "rul" ? "rullevogn Ø43" : "krog"}`, 2.5, "middle");

    // ---------- VANGE UDFOLDET ----------
    const sV = pick(G.vangeL, 280), kV = 1 / sV, oxV = 22, oyV = 238;
    const V = view(oxV, oyV, kV);
    const ab = p => { const c = sidesL.ab(p); return [c[0] - G.aMin, c[1]]; };
    const inA = -sidesL.sx;
    const vb = [ab(sidesL.at(sidesL.corner(inA, -1), 0)), ab(sidesL.at(sidesL.corner(inA, 1), 0)), ab(sidesL.at(sidesL.corner(inA, 1), P.H)), ab(sidesL.at(sidesL.corner(inA, -1), P.H))];
    poly(vb.map(p => V(p[0], p[1])), 0.35);
    if (P.RV > 0) { line(...V(vb[0][0], P.RV), ...V(vb[3][0], P.RV), 0.13, "3 1"); line(...V(vb[1][0], P.D - P.RV), ...V(vb[2][0], P.D - P.RV), 0.13, "3 1"); }
    const { stadPts } = root.STIGE || require("./geom.js");
    for (const t of G.trin) {
      poly(t.sp.map(([y, z]) => ab([sidesL.xf(y, z), y, z])).map(p => V(p[0], p[1])), 0.3);
      const l = t.lommer[0]; const c = V(l.a, l.b);
      line(c[0] - 1.2, c[1], c[0] + 1.2, c[1], 0.1); line(c[0], c[1] - 1.2, c[0], c[1] + 1.2, 0.1);
      txt(c[0], V(l.a, P.D)[1] - 1.5, String(t.i), 2.2, "middle");
    }
    dim(V(0, 0), V(G.vangeL, 0), -7, f0(G.vangeL));
    dim(V(G.vangeL, 0), V(G.vangeL, P.D), -5, f0(P.D));
    dim(V(0, 0), V(G.trin[0].lommer[0].a, 0), -3.5, f0(G.trin[0].lommer[0].a), 2.2);
    txt(oxV, oyV - P.D * kV - 9, `VANGE, VENSTRE (SET INDEFRA)  1:${sV}`, 3.5, "start", 0, "bold");
    txt(oxV, oyV - P.D * kV - 4.5, `Højre vange spejlvendt. Snit i begge ender vandret: ${f1(90 - G.elev)}° fra vinkelret. Lomme-mål i tabellen.`, 2.5);

    // ---------- TRIN ----------
    const sP = 2, kP = 1 / sP;
    const PR = view(258, 52, kP);
    poly(root.STIGE ? root.STIGE.stadPts(P.TD, P.TT, 0, 0, 20).map(([y, z]) => PR(y, z)) : stadPts(P.TD, P.TT, 0, 0, 20).map(([y, z]) => PR(y, z)), 0.35);
    dim(PR(-P.TD / 2, -P.TT / 2), PR(P.TD / 2, -P.TT / 2), -5, f1(P.TD));
    dim(PR(P.TD / 2, -P.TT / 2), PR(P.TD / 2, P.TT / 2), -4, f1(P.TT));
    txt(...PR(P.TD / 2 + 4, P.TT / 2 + 6), `R${f1(P.TT / 2)}`, 2.5);
    txt(258, 22, `TRIN, PROFIL  1:${sP}`, 3.5, "middle", 0, "bold");
    const t1 = G.trin[0], sPl = pick(t1.len, 110), kPl = 1 / sPl;
    const PL = view(300 - (t1.len / 2) * kPl + 50, 92, kPl);
    const hx = t1.len / 2;
    poly([PL(-hx, -P.TD / 2), PL(hx, -P.TD / 2), PL(hx, P.TD / 2), PL(-hx, P.TD / 2)], 0.35);
    line(...PL(-hx, -P.TD / 2 + P.TT / 2), ...PL(hx, -P.TD / 2 + P.TT / 2), 0.13, "3 1");
    line(...PL(-hx, P.TD / 2 - P.TT / 2), ...PL(hx, P.TD / 2 - P.TT / 2), 0.13, "3 1");
    dim(PL(-hx, -P.TD / 2), PL(hx, -P.TD / 2), -5, `L (se tabel), trin 1: ${f1(t1.len)}`);
    txt(...PL(0, 0), "Enderne skæres vinkelret", 2.3, "middle");
    dim(PL(hx, -P.TD / 2), PL(hx, P.TD / 2), -4, f1(P.TD));
    txt(300 + 50 - 0, 70, `TRIN, SET OVENFRA  1:${sPl}`, 3.5, "middle", 0, "bold");

    // ---------- TABEL ----------
    const tx = 238, ty = 112, rh = 4.4, cols = [0, 8, 32, 56, 80, 104, 128];
    const hd = ["Trin", "Overkant", "Længde L", "Lomme a", "Lomme b", "Dybde min", "Dybde max"];
    txt(tx, ty - 3, "TRIN OG LOMMER (mm)", 3.5, "start", 0, "bold");
    line(tx, ty, tx + 154, ty, 0.25);
    hd.forEach((h, i) => txt(tx + cols[i] + (i ? 24 : 0), ty + 3.3, h, 2.4, i ? "end" : "start", 0, "bold"));
    G.trin.forEach((t, r) => {
      const y = ty + rh * (r + 1) + 3.3, l = t.lommer[0];
      const row = [String(t.i), f0(t.ztop), f1(t.len), f1(l.a), f1(l.b), f1(l.dMin), f1(l.dMax)];
      row.forEach((c, i) => txt(tx + cols[i] + (i ? 24 : 0), y, c, 2.4, i ? "end" : "start"));
      line(tx, ty + rh * (r + 1) + 0.8, tx + 154, ty + rh * (r + 1) + 0.8, 0.08);
    });
    const yEnd = ty + rh * (G.trin.length + 1) + 0.8;
    line(tx, yEnd, tx + 154, yEnd, 0.25);
    const notes = [
      `a = langs vangen fra nederste spids. b = fra bagkant (mod væggen). Mål til lommens midte på indersiden.`,
      `Hele trinenden går ind i en skrå, aflang lomme: ${f1(P.TD)} × ${f0(P.TT)} R${f1(P.TT / 2)}, min. ${f1(P.HUS)} mm dyb (max ${f1(G.husMax)} mm pga. skråning).`,
      `Lommerne fræses vandret (følger trinet): ${f1(G.hulVinkel)}° til vangens flade. Trinene får kun et vinkelret kapsnit.`,
      `Gods: lomme til vangekant min. ${f1(G.gods)} mm, bag lomme ${f1(G.bag)} mm. Vangekanter R${f1(P.RV)}.`
    ];
    notes.forEach((n, i) => txt(tx, yEnd + 5 + i * 4, n, 2.3));

    // ---------- TITELBLOK ----------
    const bx = 290, by = 247;
    S(`<rect x="${bx}" y="${by}" width="120" height="40" fill="none" stroke="#000" stroke-width="0.5"/>`);
    for (const yy of [by + 12, by + 20, by + 28]) line(bx, yy, bx + 120, yy, 0.2);
    line(bx + 60, by + 12, bx + 60, by + 40, 0.2);
    txt(bx + 3, by + 8, meta.titel || "Køkkenstige", 5.5, "start", 0, "bold");
    const cell = (x, y, k, v) => { txt(x + 2, y + 3, k, 1.9); txt(x + 2, y + 7, v, 3); };
    cell(bx, by + 12, "Træsort", meta.trae);
    cell(bx + 60, by + 12, "Antal trin / højde", `${P.N} trin / ${f0(P.H)} mm`);
    cell(bx, by + 20, "Tegnet af", meta.tegner || "");
    cell(bx + 60, by + 20, "Dato", meta.dato || "");
    cell(bx, by + 28, "Målestok", `1:${sF} · 1:${sV} · 1:${sP} · 1:${sPl}`);
    cell(bx + 60, by + 28, "Format / mål", "A3 · mm");
    S(`</svg>`);
    return out.join("\n");
  }
  const api = { tegning };
  if (typeof module !== "undefined") module.exports = api; else root.TEGNING = api;
})(this);
