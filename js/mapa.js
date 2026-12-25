"use strict";
/* Mapa de la ciudad con zoom y arrastre (tiendas.js y personajes.js). `sitios`: [x %, y %, nombre]. */
function crearMapa(sitios) {
  const $ = s => document.querySelector(s);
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
  function encuadrar(l, max = 3) {
    if (!l.length) return;
    const xs = l.map(p => p[0]), ys = l.map(p => p[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
    z = Math.min(max, Math.max(1, 80 / Math.max(b - a, d - c, 1)));
    const w = mapa.clientWidth; px = w / 2 - (a + b) / 200 * w * z; py = w / 2 - (c + d) / 200 * w * z; mover();
  }
  const punto = (p, cl, txt) => { const b = document.createElement("button"); b.type = "button"; b.className = cl; b.style.left = p[0] + "%"; b.style.top = p[1] + "%"; b.setAttribute("aria-label", txt); b.title = txt; mundo.append(b); return b; };
  const ICONO = n => n.startsWith("Gimnasio") ? n.match(/\d+/)[0] : n.startsWith("Liga") ? "L" : n.startsWith("Pokémon Center") ? "+" : n.startsWith("Arena") ? "A" : "";
  sitios.forEach(p => { const n = ICONO(p[2]), b = punto(p, "sitio" + (n ? n === "+" ? " pc" : " gim" : ""), p[2]); b.textContent = n; b.onclick = () => { $("#mt").textContent = p[2]; }; });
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
  mover();
  return { mundo, punto, encuadrar, entero: () => { z = 1; mover(); } };
}
