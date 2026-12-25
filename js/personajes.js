"use strict";
/* Amistad y romance: al elegir un vecino, el mapa enseña dónde está. */
(async () => {
  const $ = s => document.querySelector(s);
  let D;
  try { const r = await fetch("datos/personajes.json?v=37d1271b"); if (!r.ok) throw 0; D = await r.json(); }
  catch { $("#mt").textContent = "No se ha podido cargar el mapa. Recarga la página."; return; }
  const { mundo, punto, encuadrar, entero } = crearMapa(D.sitios);
  const V = D.vecinos, cartas = Object.fromEntries([...document.querySelectorAll(".vecino")].map(a => [a.hash.slice(1), a]));
  for (const [id, v] of Object.entries(V)) {
    v.b = punto(v.p, "cara", v.n);
    v.b.style.backgroundImage = `url(img/vecinos/${id}.png)`;
    v.b.onclick = () => { location.hash = id; };
  }
  function elegir(ini) {
    const id = location.hash.slice(1), v = Object.hasOwn(V, id) ? V[id] : null;
    for (const [i, x] of Object.entries(V)) { x.b.classList.toggle("on", x === v); if (x === v) cartas[i].setAttribute("aria-current", "true"); else cartas[i].removeAttribute("aria-current"); }
    mundo.classList.toggle("elegida", !!v); $("#todos").hidden = !v;
    if (!v) { entero(); $("#mt").textContent = "Pulsa en un vecino, en la lista o en el mapa."; return; }
    encuadrar([v.p], 3.5);
    $("#mt").textContent = `${v.n}: ${v.d}.`;
    // en el móvil el mapa está arriba, lejos de la lista
    const r = $("#mapa").getBoundingClientRect();
    if (r.top < 0 || r.bottom > innerHeight) $("#ver").scrollIntoView({ block: "start", behavior: ini || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }
  // pulsar otra vez el mismo vecino vuelve a centrar el mapa
  document.querySelectorAll(".vecino").forEach(a => a.addEventListener("click", () => { if (a.hash === location.hash) elegir(); }));
  addEventListener("hashchange", () => elegir());
  elegir(true);
})();
