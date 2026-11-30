{
const { geom, solve, stadPts, rad } = STIGE;
const TRAE = {
  eg: { navn: "Eg", farve: 0xc49a6c, pris: 22000 },
  ask: { navn: "Ask", farve: 0xe3cfa8, pris: 16000 },
  douglas: { navn: "Douglas", farve: 0xd59a6a, pris: 9000 },
  boeg: { navn: "Bøg", farve: 0xd8b48a, pris: 14000 },
  zebrano: { navn: "Zebrano", farve: 0xc9a46a, pris: 60000 }
};
let P = { H: 2500, HA: 72, B: 500, T: 400, A: 1.15, S: 32, D: 100, N: 9, TD: 120, TT: 28, TG: 10, RV: 6, TDauto: true, TOP: "rul", RZ: 80, RD: 25, HUS: 12, SL: 2000, TRAE: "eg" };
let PR = { spild: 35, rul: 0, krog: 0, stang: 0, vaeg: 0, ende: 0, skruer: 0, olie: 0, cnc: 2, snedker: 8, time: 450, moms: 25 };
for (const k of Object.keys(TRAE)) PR["t_" + k] = TRAE[k].pris;
let meta = { titel: "Køkkenstige", tegner: "Ole Brogaard" };
let calc = "A";
try { const s = JSON.parse(localStorage.getItem("stige6") || "null"); if (s) { Object.assign(P, s.P); Object.assign(PR, s.PR); Object.assign(meta, s.meta); calc = s.calc || calc; } } catch (e) {}

const DEF = {
  form: [["H", "Højde", 1500, 3500, 10, "mm"], ["HA", "Hældning", 60, 85, 0.5, "°"], ["B", "Bund (udv.)", 250, 900, 1, "mm"], ["T", "Top (udv.)", 250, 900, 1, "mm"], ["A", "Sidevinkel", -6, 6, 0.05, "°"], ["SL", "Skinne længde", 500, 6000, 10, "mm"]],
  more: [["N", "Antal trin", 3, 14, 1, "stk"], ["S", "Vange tyk", 20, 50, 1, "mm"], ["D", "Vange bred", 60, 160, 1, "mm"], ["RV", "Vange runding R", 0, 25, 0.5, "mm"], ["TD", "Trin dybde", 40, 200, 0.5, "mm"], ["TG", "Gods lomme til vangekant", 0, 30, 0.5, "mm"], ["TT", "Trin tyk", 18, 45, 1, "mm"], ["HUS", "Lommedybde min.", 2, 25, 0.5, "mm"], ["RZ", "Stang under vangetop", 30, 250, 1, "mm"], ["RD", "Stang Ø", 16, 40, 1, "mm"]]
};
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const f1 = x => (Math.round(x * 10) / 10).toLocaleString("da-DK"), f0 = x => Math.round(x).toLocaleString("da-DK");
const kr = x => Math.round(x).toLocaleString("da-DK") + " kr";
function rowHTML([k, l, mn, mx, st, u]) { return `<div class="row"><label for="r_${k}">${l}</label><input type="range" id="r_${k}" min="${mn}" max="${mx}" step="${st}"><input type="number" id="n_${k}" min="${mn}" max="${mx}" step="${st}" aria-label="${l} i ${u}"></div>`; }
$("form").innerHTML = DEF.form.map(rowHTML).join("");
$("more").innerHTML = `<div class="row"><span>Trin dybde</span><button id="tda" style="grid-column:2/4"></button></div>` + DEF.more.map(rowHTML).join("");
$("trae").innerHTML = Object.entries(TRAE).map(([k, t]) => `<button data-w="${k}">${t.navn}</button>`).join("");
const all = [...DEF.form, ...DEF.more];
function syncInputs() {
  for (const [k] of all) {
    const r = $("r_" + k), n = $("n_" + k); r.value = P[k]; n.value = P[k];
    const ro = k === calc || (k === "TD" && P.TDauto); n.readOnly = ro; r.style.opacity = ro ? 0.45 : 1; r.dataset.ro = ro ? 1 : "";
  }
  for (const b of document.querySelectorAll("#seg button")) b.setAttribute("aria-pressed", b.dataset.k === calc);
  for (const b of document.querySelectorAll("#topseg button")) b.setAttribute("aria-pressed", b.dataset.t === P.TOP);
  for (const b of document.querySelectorAll("#trae button")) b.setAttribute("aria-pressed", b.dataset.w === P.TRAE);
  $("s_trae").textContent = TRAE[P.TRAE].navn;
  $("tda").setAttribute("aria-pressed", P.TDauto); $("tda").textContent = P.TDauto ? "Auto: passer i vangen" : "Manuel";
}
for (const [k] of all) {
  const r = $("r_" + k), n = $("n_" + k);
  const set = v => { if (k === calc || (k === "TD" && P.TDauto) || isNaN(v)) return; P[k] = v; update(); };
  r.addEventListener("input", () => { if (r.dataset.ro) { r.value = P[k]; return; } set(+r.value); });
  n.addEventListener("change", () => set(+n.value));
}
$("tda").addEventListener("click", () => { P.TDauto = !P.TDauto; update(); });
for (const b of document.querySelectorAll("#seg button")) b.addEventListener("click", () => { calc = b.dataset.k; update(); });
for (const b of document.querySelectorAll("#topseg button")) b.addEventListener("click", () => { P.TOP = b.dataset.t; update(); });
for (const b of document.querySelectorAll("#trae button")) b.addEventListener("click", () => { P.TRAE = b.dataset.w; update(); });

// ---------- 3D ----------
const fig = $("fig");
const sc = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 50);
const r = new THREE.WebGLRenderer({ antialias: true, alpha: true });
r.setPixelRatio(Math.min(devicePixelRatio, 2)); fig.appendChild(r.domElement);
sc.add(new THREE.HemisphereLight(0xffffff, 0x8a7a66, 0.85));
const dl = new THREE.DirectionalLight(0xffffff, 0.75); dl.position.set(2, 3, 3); sc.add(dl);
const dl2 = new THREE.DirectionalLight(0xffffff, 0.3); dl2.position.set(-2, 1, -1); sc.add(dl2);
const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; root.scale.set(0.001, -0.001, 0.001); sc.add(root);
const mV = new THREE.MeshLambertMaterial({ color: 0x7a5234, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide });
const mT = new THREE.MeshLambertMaterial({ color: 0xd2ab78, side: THREE.DoubleSide });
const mA = new THREE.MeshLambertMaterial({ color: 0xe8641c, side: THREE.DoubleSide });
const mS = new THREE.MeshStandardMaterial({ color: 0xb9bec5, metalness: 0.6, roughness: 0.35 });
const mR = new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.6 });
const mK = new THREE.MeshStandardMaterial({ color: 0xc8cacc, roughness: 0.5 });
const lm = new THREE.LineBasicMaterial({ color: 0x2a1d12 });
const fl = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ color: 0xF3ECE2, transparent: true, opacity: 0.10 })); fl.rotation.x = -Math.PI / 2; sc.add(fl);
const wl = new THREE.Mesh(new THREE.PlaneGeometry(3, 4), new THREE.MeshBasicMaterial({ color: 0xF3ECE2, transparent: true, opacity: 0.06, side: THREE.DoubleSide })); sc.add(wl);
const oc = new THREE.OrbitControls(cam, r.domElement); oc.enableDamping = true;
function size() { const w = fig.clientWidth, h = fig.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(fig); size();
function put(geo, m, ea) { const me = new THREE.Mesh(geo, m); if (m === mV) me.renderOrder = 2; root.add(me); root.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, ea || 20), lm)); }
const meshOnly = (g, m) => { root.add(new THREE.Mesh(g, m)); };
function sweep(a, b) {
  const p = [], n = a.length, avg = q => q.reduce((s, x) => s.map((v, i) => v + x[i] / n), [0, 0, 0]), ca = avg(a), cb = avg(b);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.push(...a[i], ...a[j], ...b[j], ...a[i], ...b[j], ...b[i], ...ca, ...a[j], ...a[i], ...cb, ...b[i], ...b[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
}
function stadium(L, Hh) {
  const R = Hh / 2, L2 = Math.max(0, L / 2 - R), s = new THREE.Shape();
  s.moveTo(-L2, -R); s.lineTo(L2, -R); s.absarc(L2, 0, R, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-L2, R); s.absarc(-L2, 0, R, Math.PI / 2, Math.PI * 1.5, false); return s;
}
let G;
function build3d() {
  for (const c of [...root.children]) { root.remove(c); c.geometry && c.geometry.dispose(); }
  const { H, S, D, TT } = P;
  mT.color.setHex(TRAE[P.TRAE].farve); mV.color.setHex(TRAE[P.TRAE].farve).multiplyScalar(0.7);
  for (const sd of G.sides) {
    const rv = Math.min(P.RV, S / 2), cs = [];
    for (const [qa, qb, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]])
      for (let k = 0; k <= 8; k++) { const a = rad(a0 + k * 90 / 8); cs.push(STIGE.add(STIGE.mul(sd.w, qa * (S / 2 - rv) + rv * Math.cos(a)), STIGE.mul(sd.v, qb * (D / 2 - rv) + rv * Math.sin(a)))); }
    put(sweep(cs.map(c => sd.at(c, 0)), cs.map(c => sd.at(c, H))), mV);
  }
  for (const t of G.trin) put(sweep(t.sp.map(([y, z]) => [t.xL, y, z]), t.sp.map(([y, z]) => [t.xR, y, z])), mT, 30);
  const { RD } = P, zr = G.zr, yr = G.yr, yw = G.yw, Rw = G.Rw;
  const rail = new THREE.CylinderGeometry(RD / 2, RD / 2, P.SL, 32); rail.rotateZ(Math.PI / 2); rail.translate(0, yr, zr); meshOnly(rail, mS);
  const n = G.nBeslag;
  for (let i = 0; i < n; i++) {
    const bx = -P.SL / 2 + 100 + i * (P.SL - 200) / (n - 1);
    const arm = new THREE.CylinderGeometry(7, 7, yr - yw, 16); arm.rotateX(Math.PI / 2); arm.translate(bx, (yr + yw) / 2, zr); meshOnly(arm, mS);
    const ros = new THREE.CylinderGeometry(22, 22, 6, 32); ros.rotateX(Math.PI / 2); ros.translate(bx, yw + 3, zr); meshOnly(ros, mS);
  }
  for (const sx of [-1, 1]) {
    if (P.TOP === "rul") {
      const zw = zr + RD / 2 + Rw, xc = G.xcAt(sx, zw);
      const whg = new THREE.CylinderGeometry(Rw, Rw, 16, 40); whg.translate(xc, yr, zw); meshOnly(whg, mR);
      const lo = new THREE.CylinderGeometry(9, 9, 14, 24); lo.translate(xc, yr, zr - RD / 2 - 10); meshOnly(lo, mR);
      const ax = new THREE.CylinderGeometry(4, 4, 30, 12); ax.translate(xc, yr, zw); meshOnly(ax, mS);
      const z0 = zr - RD / 2 - 22, z1 = zw + 16;
      for (const yo of [-17, 17]) { const pl = new THREE.BoxGeometry(40, 4, z1 - z0); pl.translate(xc, yr + yo, (z0 + z1) / 2); meshOnly(pl, mS); }
      const y0 = yr + 19, y1 = G.yb(zw) + 14; const bl = new THREE.BoxGeometry(30, y1 - y0, 40); bl.translate(xc, (y0 + y1) / 2, zw); meshOnly(bl, mS);
    } else {
      const xc = G.xcAt(sx, zr), rr = RD / 2 + 5, pts = [new THREE.Vector3(xc, G.yb(zr - 40) + 6, zr - 40)];
      for (let k = 0; k <= 14; k++) { const a = rad(-20 + k * 215 / 14); pts.push(new THREE.Vector3(xc, yr + rr * Math.cos(a), zr + rr * Math.sin(a))); }
      meshOnly(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 5, 10, false), mK);
      const pl = new THREE.BoxGeometry(30, 6, 90); pl.translate(xc, G.yb(zr - 30) + 3, zr - 30); meshOnly(pl, mK);
    }
  }
  G.top = [G.xcAt(-1, zr), yr, zr];
  G.tap = [G.trin[Math.ceil(P.N / 2) - 1].xL + 6, G.trin[Math.ceil(P.N / 2) - 1].yc, G.trin[Math.ceil(P.N / 2) - 1].zc];
  fl.position.set(0, 0, (G.RUN + yw) / 2000); wl.position.set(0, H / 2000, yw / 1000); wl.scale.set(1, H / 2800 + 0.1, 1);
}
const v3 = (x, y, z) => new THREE.Vector3(x / 1000, z / 1000, y / 1000);
function hel() { const c = v3(0, G.RUN / 2, P.H / 2); oc.target.copy(c); cam.position.set(c.x + P.H / 1000 * 1.7, c.y + 0.6, c.z + P.H / 1000 * 2.1); oc.update(); }
function zoomTap() { const t = v3(...G.tap); oc.target.copy(t); cam.position.set(t.x + 0.36, t.y + 0.18, t.z + 0.12); oc.update(); }
function zoomTop() { const t = v3(...G.top); oc.target.copy(t); cam.position.set(t.x + 0.55, t.y + 0.15, t.z + 0.45); oc.update(); }

// ---------- resultat ----------
function resultat() {
  const res = [["Fod (bagkant) fra væg", f0(G.fodFraVaeg) + " mm"], ["Stang, center over gulv", f0(G.zr) + " mm"], ["Trinhøjde", f0(G.RISE) + " mm"], ["Bund / top (udv.)", f0(P.B) + " / " + f0(P.T) + " mm"], ["Sidevinkel", f1(P.A) + "°"],
    ["Lommernes vinkel til vangen", f1(G.hulVinkel) + "°"], ["Lommedybde", `${f1(P.HUS)}–${f1(G.husMax)} mm`], ["Trin (halvrund)", `${f1(P.TD)} × ${f0(P.TT)} mm, R${f1(P.TT / 2)}`],
    ["Gods lomme til vangekant", `<span class="${G.gods < P.RV + 2 ? "bad" : "good"}">${f1(G.gods)} mm</span>`], ["Gods bag lomme", `<span class="${G.bag < 10 ? "bad" : "good"}">${f1(G.bag)} mm</span>`]];
  let warn = "";
  if (P.TOP === "rul" && Math.abs(90 - P.HA - 10) > 1.5) warn += `<tr><td colspan="2" class="bad">Kirchner-rullevognen er lavet til 10° fra lodret (hældning 80°). Du har ${f1(90 - P.HA)}°.</td></tr>`;
  if (P.T < 2 * P.S + 60 || P.B < 2 * P.S + 60) warn += `<tr><td colspan="2" class="bad">Stigen er for smal til trinene.</td></tr>`;
  if (G.husMax >= P.S) warn += `<tr><td colspan="2" class="bad">Lommen går gennem vangen.</td></tr>`;
  $("res").innerHTML = res.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join("") + warn;
}

// ---------- stykliste ----------
const PRDEF = [["spild", "Spild på træ", "%"], ["rul", "Rullevogn, pr. stk", "kr"], ["krog", "Krog, pr. stk", "kr"], ["stang", "Stang, pr. m", "kr"], ["vaeg", "Vægbeslag, pr. stk", "kr"], ["ende", "Endestop, pr. stk", "kr"], ["skruer", "Skruer og småting", "kr"], ["olie", "Overfladebehandling", "kr"], ["cnc", "CNC-tid", "timer"], ["snedker", "Snedkertid", "timer"], ["time", "Timepris", "kr"], ["moms", "Moms", "%"]];
$("priser").innerHTML = Object.entries(TRAE).map(([k, t]) => `<div class="prow"><label for="p_t_${k}">${t.navn}, pr. m³</label><input type="number" id="p_t_${k}" min="0" step="100"><span>kr</span></div>`).join("") +
  PRDEF.map(([k, l, u]) => `<div class="prow"><label for="p_${k}">${l}</label><input type="number" id="p_${k}" min="0" step="1"><span>${u}</span></div>`).join("");
for (const k of Object.keys(PR)) { const el = $("p_" + k); if (!el) continue; el.addEventListener("change", () => { const v = +el.value; if (!isNaN(v) && v >= 0) { PR[k] = v; update(); } }); }
function syncPriser() { for (const k of Object.keys(PR)) { const el = $("p_" + k); if (el) el.value = PR[k]; } }
let rows = [];
function stykliste() {
  const tr = TRAE[P.TRAE], m3 = (a, b, c) => a * b * c / 1e9;
  rows = [];
  const vV = m3(G.vangeL, P.S, P.D);
  rows.push({ g: "Træ", pos: "1", navn: "Vange (venstre + højre, spejlvendt)", ant: 2, mal: `${f0(G.vangeL)} × ${f0(P.D)} × ${f0(P.S)}`, mat: tr.navn, m3: vV * 2 });
  G.trin.forEach(t => { const L = t.len; rows.push({ g: "Træ", pos: "2." + t.i, navn: `Trin ${t.i}`, ant: 1, mal: `${f1(L)} × ${f1(P.TD)} × ${f0(P.TT)}`, mat: tr.navn, m3: m3(L, P.TD, P.TT) }); });
  const m3sum = rows.reduce((s, x) => s + x.m3, 0), traePris = m3sum * (1 + PR.spild / 100) * PR["t_" + P.TRAE];
  rows.forEach(x => x.pris = x.m3 * (1 + PR.spild / 100) * PR["t_" + P.TRAE]);
  const b = (pos, navn, ant, mal, enh) => rows.push({ g: "Beslag", pos, navn, ant, mal, mat: "", pris: ant * enh });
  if (P.TOP === "rul") b("3", "Rullevogn med Ø43-hjul (Kirchner)", 2, "til indfræsning", PR.rul);
  else b("3", "Einhängehaken, Häfele 819.11.945", 2, "plast, sølv", PR.krog);
  b("4", `Stang Ø${f0(P.RD)}`, 1, `${f0(P.SL)} mm`, PR.stang * P.SL / 1000);
  b("5", "Vægbeslag til stang", G.nBeslag, "", PR.vaeg);
  b("6", "Endestop / endekappe", 2, "", PR.ende);
  b("7", "Skruer og småting", 1, "sæt", PR.skruer);
  b("8", "Overfladebehandling", 1, "", PR.olie);
  const beslag = rows.filter(x => x.g === "Beslag").reduce((s, x) => s + x.pris, 0);
  const arb = (PR.cnc + PR.snedker) * PR.time, sub = traePris + beslag + arb, moms = sub * PR.moms / 100;
  $("stk").innerHTML = `<thead><tr><th>Pos</th><th>Emne</th><th>Antal</th><th>Færdigmål (mm)</th><th>Materiale</th><th>m³</th><th>Pris</th></tr></thead><tbody>` +
    rows.map(x => `<tr><td data-l="Pos">${esc(x.pos)}</td><td data-l="Emne">${esc(x.navn)}</td><td data-l="Antal">${x.ant}</td><td data-l="Mål">${esc(x.mal)}</td><td data-l="Materiale">${esc(x.mat)}</td><td data-l="m³">${x.m3 ? x.m3.toFixed(4).replace(".", ",") : ""}</td><td data-l="Pris">${kr(x.pris)}</td></tr>`).join("") + `</tbody>`;
  $("sum").innerHTML = [["Træ i alt", `${m3sum.toFixed(3).replace(".", ",")} m³ + ${f0(PR.spild)} % spild`, kr(traePris)], ["Beslag", "", kr(beslag)], ["Arbejde", `${f1(PR.cnc + PR.snedker)} timer × ${kr(PR.time)}`, kr(arb)], ["I alt uden moms", "", kr(sub)], ["Moms", f0(PR.moms) + " %", kr(moms)], ["I alt med moms", "", kr(sub + moms)]]
    .map(([a, b, c], i) => `<tr${i >= 3 ? ' class="tot"' : ""}><td>${a}</td><td>${b}</td><td>${c}</td></tr>`).join("");
  $("bigtot").textContent = kr(sub + moms);
}

// ---------- tegning ----------
$("m_titel").value = meta.titel; $("m_tegner").value = meta.tegner;
for (const k of ["titel", "tegner"]) $("m_" + k).addEventListener("input", () => { meta[k] = $("m_" + k).value.slice(0, 60); update(); });
let svg = "";
function tegning() {
  const d = new Date(), dato = `${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${d.getFullYear()}`;
  svg = TEGNING.tegning(P, G, { titel: meta.titel, tegner: meta.tegner, trae: TRAE[P.TRAE].navn, dato });
  $("sheet").innerHTML = svg.replace('width="420mm" height="297mm"', 'width="100%"');
  visZoom();
}
// ---------- zoom paa tegningen ----------
const ZOOM = [1, 1.5, 2, 3, 4, 6];
let zi = 0;
function visZoom() {
  const sh = $("sheet"), sv = sh.querySelector("svg"); if (!sv) return;
  sv.style.width = ZOOM[zi] * 100 + "%";
  sh.classList.toggle("zoomed", zi > 0);
  $("zl").textContent = Math.round(ZOOM[zi] * 100) + " %";
}
function saetZoom(ny, fx, fy) {
  ny = Math.max(0, Math.min(ZOOM.length - 1, ny)); if (ny === zi) return;
  const sh = $("sheet"), r = sh.getBoundingClientRect();
  const px = fx == null ? sh.clientWidth / 2 : fx - r.left, py = fy == null ? sh.clientHeight / 2 : fy - r.top;
  const rx = (sh.scrollLeft + px) / sh.scrollWidth, ry = (sh.scrollTop + py) / Math.max(1, sh.scrollHeight);
  zi = ny; visZoom();
  sh.scrollLeft = rx * sh.scrollWidth - px; sh.scrollTop = ry * sh.scrollHeight - py;
}
$("z_ind").addEventListener("click", () => saetZoom(zi + 1));
$("z_ud").addEventListener("click", () => saetZoom(zi - 1));
$("z_fit").addEventListener("click", () => saetZoom(0));
$("sheet").addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); saetZoom(zi + (e.deltaY < 0 ? 1 : -1), e.clientX, e.clientY); }, { passive: false });
$("sheet").addEventListener("dblclick", e => saetZoom(zi < ZOOM.length - 1 ? zi + 2 : 0, e.clientX, e.clientY));
{
  let drag = null; const sh = $("sheet");
  sh.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || zi === 0) return; drag = { x: e.clientX, y: e.clientY, l: sh.scrollLeft, t: sh.scrollTop }; sh.classList.add("drag"); sh.setPointerCapture(e.pointerId); });
  sh.addEventListener("pointermove", e => { if (!drag) return; sh.scrollLeft = drag.l - (e.clientX - drag.x); sh.scrollTop = drag.t - (e.clientY - drag.y); });
  const slut = () => { drag = null; sh.classList.remove("drag"); };
  sh.addEventListener("pointerup", slut); sh.addEventListener("pointercancel", slut);
}

// ---------- kopier ----------
function kopier(txt, el) { try { navigator.clipboard.writeText(txt).then(() => { el.textContent = "Kopieret"; setTimeout(() => el.textContent = el.dataset.lbl, 1500); }, () => { el.textContent = "Kunne ikke kopiere"; }); } catch (e) { el.textContent = "Kunne ikke kopiere"; } }
for (const b of document.querySelectorAll("[data-lbl]")) b.textContent = b.dataset.lbl;
$("cp_stk").addEventListener("click", e => kopier(["Pos\tEmne\tAntal\tFærdigmål (mm)\tMateriale\tm³\tPris"].concat(rows.map(x => [x.pos, x.navn, x.ant, x.mal, x.mat, x.m3 ? x.m3.toFixed(4).replace(".", ",") : "", Math.round(x.pris)].join("\t"))).join("\n"), e.currentTarget));
$("cp_svg").addEventListener("click", e => kopier(svg, e.currentTarget));
function besked(tekst, url, navn) {
  const n = $("dlnote"); n.textContent = tekst;
  if (url) { n.append(" "); const a = document.createElement("a"); a.href = url; a.download = navn; a.target = "_blank"; a.rel = "noopener"; a.textContent = "Åbn " + navn; n.append(a); }
  n.hidden = false;
}
function hent(navn, blob) {
  try {
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = navn; document.body.appendChild(a); a.click(); a.remove();
    besked("Filen er hentet. Kom den ikke frem?", url, navn);
  } catch (e) { besked("Kunne ikke hente filen: " + e.message); }
}
const filnavn = ext => `koekkenstige_${TRAE[P.TRAE].navn.toLowerCase()}_${P.H}.${ext}`;
const csv = () => "\ufeff" + ["Pos;Emne;Antal;Færdigmål (mm);Materiale;m³;Pris (kr)"].concat(rows.map(x => [x.pos, x.navn, x.ant, x.mal, x.mat, x.m3 ? x.m3.toFixed(4).replace(".", ",") : "", Math.round(x.pris)].join(";"))).join("\r\n");
$("dl_csv").addEventListener("click", () => hent(filnavn("csv"), new Blob([csv()], { type: "text/csv;charset=utf-8" })));
$("dl_svg").addEventListener("click", () => hent(filnavn("svg"), new Blob([svg], { type: "image/svg+xml" })));
$("pr_teg").addEventListener("click", () => { try { window.print(); } catch (e) { besked("Print virker ikke her. Hent PDF'en og print den."); } });
function lib(src) { return new Promise((ok, fejl) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = fejl; document.head.appendChild(s); }); }
$("dl_pdf").addEventListener("click", async e => {
  const b = e.currentTarget; b.textContent = "Laver PDF…";
  try {
    if (!window.jspdf) await lib("lib/jspdf.umd.min.js");
    if (!window.svg2pdf) await lib("lib/svg2pdf.umd.min.js");
    const doc = new window.jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a3" });
    const el = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
    const box = document.createElement("div"); box.style.cssText = "position:absolute;left:-99999px;top:0;width:420px"; box.appendChild(document.importNode(el, true)); document.body.appendChild(box);
    await doc.svg(box.firstChild, { x: 0, y: 0, width: 420, height: 297 });
    box.remove();
    hent(filnavn("pdf"), doc.output("blob"));
  } catch (err) { besked("Kunne ikke lave PDF'en (" + (err && err.message || err) + ")."); }
  b.textContent = b.dataset.lbl;
});
$("cp_mal").addEventListener("click", e => kopier(JSON.stringify({ P, calc, meta }), e.currentTarget));

// ---------- visninger ----------
const VIEWS = ["model", "tegning", "stykliste"];
function show() {
  const h = (location.hash || "").slice(1), v = VIEWS.includes(h) ? h : "model";
  document.body.dataset.view = v;
  for (const id of VIEWS) { $("v_" + id).hidden = id !== v; }
  for (const a of document.querySelectorAll(".tabs a")) a.setAttribute("aria-current", a.getAttribute("href") === "#" + v ? "page" : "false");
  if (v === "model") requestAnimationFrame(size);
}
addEventListener("hashchange", show); show();
// klap-kort: husk hvilke der er aabne
let fold = {};
try { fold = JSON.parse(localStorage.getItem("stige_fold") || "{}"); } catch (e) {}
for (const d of document.querySelectorAll("details.fold")) {
  if (d.id in fold) d.open = !!fold[d.id];
  d.addEventListener("toggle", () => {
    fold[d.id] = d.open;
    try { localStorage.setItem("stige_fold", JSON.stringify(fold)); } catch (e) {}
    if (d.id === "k_3d" && d.open) requestAnimationFrame(size);
  });
}

$("gb").addEventListener("click", () => { const on = $("gb").getAttribute("aria-pressed") !== "true"; mV.opacity = on ? 0.4 : 1; mV.depthWrite = !on; $("gb").setAttribute("aria-pressed", on); });
$("zb").addEventListener("click", zoomTap); $("tb").addEventListener("click", zoomTop); $("rb").addEventListener("click", hel);

let first = true;
function update() {
  solve(P, calc); syncInputs(); G = geom(P);
  build3d(); resultat(); stykliste(); tegning();
  if (first) { hel(); first = false; }
  try { localStorage.setItem("stige6", JSON.stringify({ P, PR, meta, calc })); } catch (e) {}
}
syncPriser(); update();
(function a() { requestAnimationFrame(a); oc.update(); r.render(sc, cam); })();
}
