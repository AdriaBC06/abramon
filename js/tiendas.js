"use strict";
(async () => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const llano = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const num = n => n.toLocaleString("es-ES", { useGrouping: "always" });
  const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  let D;
  try { const r = await fetch("datos/tiendas.json?v=65a8cadc"); if (!r.ok) throw 0; D = await r.json(); }
  catch { $("#tl").innerHTML = "<p>No se han podido cargar las tiendas. Recarga la página.</p>"; return; }
  const T = D.tiendas, porId = Object.fromEntries(T.map(t => [t.id, t]));
  T.forEach(t => { t.b = llano(t.m); t.a.forEach((a, i) => { a.i = i; a.b = llano(a.m); }); });
  const PLANTA = p => p === 5 ? "azotea" : p ? `planta ${p}.ª` : "planta baja";
  let actual = null;

  // ---- mapa
  const mundo = $("#mundo"), mapa = $("#mapa");
  let z = 1, px = 0, py = 0;
  function mover() {
    const w = mapa.clientWidth, m = w * (z - 1);
    px = Math.min(0, Math.max(-m, px)); py = Math.min(0, Math.max(-m, py));
    mundo.style.width = z * 100 + "%"; mundo.style.transform = `translate(${px}px,${py}px)`;
    mapa.classList.toggle("cerca", z > 1);
  }
  function acercar(nz, x = mapa.clientWidth / 2, y = mapa.clientHeight / 2) {
    nz = Math.min(5, Math.max(1, nz)); px = x - (x - px) * nz / z; py = y - (y - py) * nz / z; z = nz; mover();
  }
  function encuadrar(l) {
    if (!l.length) return;
    const xs = l.map(p => p[0]), ys = l.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
    z = Math.min(3, Math.max(1, 80 / Math.max(b - a, d - c, 1)));
    const w = mapa.clientWidth; px = w / 2 - (a + b) / 200 * w * z; py = w / 2 - (c + d) / 200 * w * z; mover();
  }
  const punto = (p, cl, txt) => { const b = document.createElement("button"); b.type = "button"; b.className = cl; b.style.left = p[0] + "%"; b.style.top = p[1] + "%"; b.setAttribute("aria-label", txt); b.title = txt; mundo.append(b); return b; };
  const ICONO = n => n.startsWith("Gimnasio") ? n.match(/\d+/)[0] : n.startsWith("Liga") ? "L" : n.startsWith("Pokémon Center") ? "+" : n.startsWith("Arena") ? "A" : "";
  D.sitios.forEach(p => { const n = ICONO(p[2]), b = punto(p, "sitio" + (n ? n === "+" ? " pc" : " gim" : ""), p[2]); b.textContent = n; b.onclick = () => { $("#mt").textContent = p[2]; }; });
  T.forEach(t => { t.pt = t.id === "compraventa" || t.id === "combate_devoluciones" ? [] : t.l.map(p => { const b = punto(p, "local", t.m + (p[2] ? `, Grandes Almacenes, ${PLANTA(p[2])}` : "")); b.onclick = () => { location.hash = t.id; }; return b; }); });
  $("#sitios").onchange = ev => mundo.classList.toggle("sinsitios", !ev.target.checked);
  document.querySelectorAll("[data-z]").forEach(b => { b.onclick = () => acercar(z * (b.dataset.z > 0 ? 1.6 : 1 / 1.6)); });
  mapa.ondblclick = ev => { if (ev.target.closest("button")) return; const r = mapa.getBoundingClientRect(); acercar(z * 1.8, ev.clientX - r.left, ev.clientY - r.top); };
  const dedos = new Map();
  let movido = 0;
  mapa.onpointerdown = ev => { if (!dedos.size) movido = 0; dedos.set(ev.pointerId, [ev.clientX, ev.clientY]); };
  addEventListener("pointermove", ev => {
    const a = dedos.get(ev.pointerId); if (!a) return;
    const b = [ev.clientX, ev.clientY];
    if (dedos.size === 1 && z > 1) { px += b[0] - a[0]; py += b[1] - a[1]; mover(); movido += Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); }
    else if (dedos.size === 2) {
      const o = [...dedos].find(([k]) => k !== ev.pointerId)[1], r = mapa.getBoundingClientRect(), d = p => Math.hypot(p[0] - o[0], p[1] - o[1]);
      acercar(z * d(b) / Math.max(1, d(a)), (b[0] + o[0]) / 2 - r.left, (b[1] + o[1]) / 2 - r.top); movido = 99;
    }
    dedos.set(ev.pointerId, b);
  });
  for (const e of ["pointerup", "pointercancel"]) addEventListener(e, ev => dedos.delete(ev.pointerId));
  mapa.addEventListener("click", ev => { if (movido > 8) { ev.stopPropagation(); ev.preventDefault(); } movido = 0; }, true);
  addEventListener("resize", mover);

  // ---- lista y ficha
  const icono = (t, i) => `<span class="ob" data-t="${t.id}" data-i="${i}"></span>`;
  function pintar(zona) {
    zona.querySelectorAll("[data-t]").forEach(e => { const i = +e.dataset.i, c = D.columnas; e.style.backgroundImage = `url(img/tiendas/${e.dataset.t}.webp)`; e.style.backgroundSize = c * 36 + "px auto"; e.style.backgroundPosition = `${-(i % c) * 36}px ${-Math.floor(i / c) * 36}px`; });
  }
  const limite = (t, a) => a.u ? "uno por jugador, para siempre" : a.l ? `${t.v ? "hasta" : "máx."} ${a.l} al día` : "";
  const art = (t, a, con) => `<li>${icono(t, a.i)}<span class="an"><b>${esc(a.m)}</b>${con ? `<a href="#${t.id}">${esc(t.m)}</a>` : ""}${limite(t, a) ? `<small>${limite(t, a)}</small>` : ""}${a.d ? `<details><summary>Descripción</summary>${esc(a.d)}</details>` : ""}${t.id === "robots" && !con ? `<button type="button" class="ver3d" data-r="${esc(a.m)}">Ver en 3D</button>` : ""}</span><span class="pr">${num(a.p)} ₽</span></li>`;
  function lista() {
    const q = llano($("#q").value.trim());
    if (q.length >= 2) {
      const tt = T.filter(t => t.b.includes(q)), aa = T.flatMap(t => t.a.filter(a => a.b.includes(q)).map(a => [t, a])).sort((x, y) => x[1].b.indexOf(q) - y[1].b.indexOf(q));
      $("#tl").innerHTML = (tt.length ? `<h2>Tiendas</h2><div class="tgr">${tt.map(boton).join("")}</div>` : "")
        + (aa.length ? `<h2>Objetos (${aa.length})</h2><ul class="arts">${aa.slice(0, 80).map(([t, a]) => art(t, a, true)).join("")}</ul>${aa.length > 80 ? "<p>Hay más: escribe algo más concreto.</p>" : ""}` : "")
        || "<p>Ninguna tienda vende eso.</p>";
      $("#tl").hidden = false; $("#tf").hidden = true;
    } else {
      $("#tl").innerHTML = [...new Set(T.map(t => t.g))].map(g => `<h2>${g}</h2><div class="tgr">${T.filter(t => t.g === g).map(boton).join("")}</div>`).join("");
      $("#tl").hidden = !!actual; $("#tf").hidden = !actual;
    }
    pintar($("#tl"));
  }
  const boton = t => `<a class="tb" href="#${t.id}">${icono(t, 0)}<span><b>${esc(t.m)}</b><small>${plural(t.a.length, "artículo", "artículos")} · ${plural(t.l.length, "local", "locales")}</small></span></a>`;
  function ficha() {
    const t = actual, f = $("#tf");
    T.forEach(x => x.pt.forEach(b => b.classList.remove("on")));
    mundo.classList.toggle("elegida", !!t);
    if (!t) { $("#mt").textContent = "Cada punto es un local. Púlsalo para ver qué vende."; z = 1; mover(); return; }
    const pts = t.pt.length ? t.pt : porId[t.j].pt; pts.forEach(b => b.classList.add("on"));
    encuadrar(t.l);
    const alm = t.l.filter(p => p[2]);
    const donde = `${t.m}: ${plural(t.l.length, "local", "locales")}` + (alm.length ? t.l.length === 1 ? `, en los Grandes Almacenes (${PLANTA(alm[0][2])})` : `, uno en los Grandes Almacenes (${PLANTA(alm[0][2])})` : "") + ".";
    $("#mt").textContent = donde;
    const rot = t.a.filter(a => a.r), fijos = t.a.filter(a => !a.r);
    f.innerHTML = `<a class="volver" href="#">← Todas las tiendas</a><h2 tabindex="-1">${esc(t.m)}</h2><p class="suave">${esc(donde.slice(t.m.length + 2))}</p>`
      + (t.n ? `<p class="aviso">${esc(t.n)}</p>` : "")
      + (t.j ? `<p><a class="boton" href="#${t.j}">${t.v ? "Ver lo que vende" : "Ver lo que te compra"}</a></p>` : "")
      + (rot.length ? `<details><summary>Las ${D.mt.length} MT que pueden salir</summary><div class="tabla"><table><tr><th>MT</th><th>Tipo</th><th class="n">Precio</th></tr>${D.mt.map(m => `<tr><td>${esc(m[0])}</td><td>${m[1]}</td><td class="n">${num(m[2])} ₽</td></tr>`).join("")}</table></div></details><h3>Siempre a la venta</h3>` : "")
      + (fijos.length > 40 ? '<input class="campo claro" id="qa" type="search" placeholder="Buscar en esta tienda" aria-label="Buscar en esta tienda" autocomplete="off">' : "")
      + (t.id === "robots" ? '<div id="visor" class="visor"><p>Cargando los modelos 3D…</p></div>' : "")
      + `<ul class="arts">${fijos.map(a => art(t, a)).join("")}</ul>`;
    pintar(f);
    if (t.id === "robots") robots(f);
    const qa = $("#qa"); if (qa) qa.oninput = () => { const v = llano(qa.value.trim()); f.querySelectorAll(".arts li").forEach((li, i) => { li.hidden = !fijos[i].b.includes(v); }); };
  }
  async function robots(f) {
    const caja = f.querySelector("#visor"), bs = [...f.querySelectorAll(".ver3d")];
    const v = await visorRobots(caja, m => bs.forEach(b => b.setAttribute("aria-pressed", b.dataset.r === m)));
    if (!v) { bs.forEach(b => b.remove()); return; }
    bs.forEach(b => { if (!v.nombres.includes(b.dataset.r)) b.remove(); b.onclick = () => { v.elegir(b.dataset.r); caja.scrollIntoView({ block: "nearest" }); }; });
    v.elegir(v.nombres[0]);
  }
  function ruta(ini) {
    actual = porId[location.hash.slice(1)] || null;
    $("#q").value = ""; lista(); ficha();
    if (!ini) { const y = $(".tcuerpo").getBoundingClientRect().top; if (y < 0) $(".tcuerpo").scrollIntoView(); if (actual) $("#tf h2").focus({ preventScroll: true }); }
  }
  let e; $("#q").oninput = () => { clearTimeout(e); e = setTimeout(lista, 120); };
  addEventListener("hashchange", () => ruta());
  mover(); ruta(true);
})();
