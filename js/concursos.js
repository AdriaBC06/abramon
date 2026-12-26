"use strict";
(async () => {
  const caja = document.querySelector("#bmov"), f = caja.querySelector("form"), res = caja.querySelector("#bres");
  const esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), llano = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  let d;
  try { const r = await fetch("datos/movimientos.json?v=326ed8b3"); if (!r.ok) throw 0; d = await r.json(); }
  catch { res.innerHTML = "<p>No se ha podido cargar el buscador. Tienes la lista completa debajo.</p>"; return; }
  d.concurso.forEach((c, i) => f.cat.add(new Option(c, i)));
  Object.entries(d.tipos).filter(([t]) => d.movs.some(m => m[1] === t)).sort((a, b) => a[1].localeCompare(b[1], "es")).forEach(([t, n]) => f.tipo.add(new Option(n, t)));
  const movs = d.movs.map(m => [llano(m[0]), m]).sort((a, b) => a[1][0].localeCompare(b[1][0], "es"));
  const pintar = () => {
    const q = llano(f.q.value.trim());
    if (!q && !f.cat.value && !f.tipo.value) { res.innerHTML = '<p class="suave">Escribe un ataque o elige una categoría o un tipo.</p>'; return; }
    const l = movs.filter(([n, m]) => n.includes(q) && (!f.cat.value || m[7] === +f.cat.value) && (!f.tipo.value || m[1] === f.tipo.value)).map(x => x[1]);
    res.innerHTML = l.length ? `<p class="suave">${l.length} movimiento${l.length > 1 ? "s" : ""}</p><div class="tabla"><table><tr><th>Movimiento</th><th>Categoría</th><th>Tipo</th><th>Clase</th></tr>`
      + l.map(m => `<tr><td><b>${esc(m[0])}</b></td><td><span class="con c${m[7]}">${esc(d.concurso[m[7]])}</span></td><td>${esc(d.tipos[m[1]])}</td><td>${m[2] === "Estado" ? "Estado" : "Ataque"}</td></tr>`).join("") + "</table></div>"
      : "<p>Ningún movimiento coincide.</p>";
  };
  f.oninput = pintar; f.onsubmit = e => e.preventDefault(); pintar();
})();
