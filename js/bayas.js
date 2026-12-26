"use strict";
(() => {
  const q = document.querySelector("#qbaya"), nada = document.querySelector("#nobaya"), llano = t => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const grupos = [...document.querySelectorAll(".gbayas")].map(g => [g, [...g.querySelectorAll(".baya")].map(b => [b, llano(b.querySelector("summary").textContent)])]);
  const filtrar = () => {
    const t = llano(q.value.trim()); let n = 0;
    for (const [g, l] of grupos) { let k = 0; for (const [b, x] of l) { b.hidden = !x.includes(t); k += !b.hidden; } g.hidden = !k; n += k; }
    nada.hidden = n > 0;
  };
  const abrir = () => { const b = location.hash.startsWith("#baya-") && document.getElementById(location.hash.slice(1)); if (b) { q.value = ""; filtrar(); b.open = true; b.scrollIntoView(); } };
  q.oninput = filtrar; addEventListener("hashchange", abrir); abrir();
})();
