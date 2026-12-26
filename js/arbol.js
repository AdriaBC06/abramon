"use strict";
(() => {
  const svg = document.querySelector("#arbol"), panel = document.querySelector("#camino"), nodos = new Map([...svg.querySelectorAll(".nodo")].map(n => [n.dataset.b, n])), lineas = [...svg.querySelectorAll(".linea")];
  const vacio = panel.innerHTML, nombre = k => nodos.get(k).dataset.n, ico = k => `<a class="ib" href="guia-bayas.html#baya-${k}"><img src="img/bayas/${k}.png" width="32" height="32" alt="">${nombre(k)}</a>`;
  let elegida = "";
  const elegir = k => {
    elegida = k === elegida ? "" : k;
    svg.classList.toggle("elige", !!elegida);
    svg.querySelectorAll(".on, .da").forEach(e => e.classList.remove("on", "da"));
    if (!elegida) { panel.innerHTML = vacio; return; }
    const pasos = nodos.get(k).dataset.via.split(" ").filter(Boolean).map(p => p.split("+")), ve = new Set([k]);
    for (const [a, b, s] of pasos) {
      [a, b, s].forEach(x => ve.add(x));
      lineas.filter(l => l.dataset.a === s && (l.dataset.de === a || l.dataset.de === b)).forEach(l => l.classList.add("on"));
    }
    ve.forEach(x => nodos.get(x).classList.add("on"));
    const da = new Set(lineas.filter(l => l.dataset.de === k).map(l => { l.classList.add("da"); return l.dataset.a; }));
    da.forEach(x => nodos.get(x).classList.add("da"));
    panel.innerHTML = `<h2>${ico(k)}</h2>` + (pasos.length ? `<ol class="pasos">${pasos.map(([a, b, s]) => `<li><div class="cruce">${ico(a)}<b>+</b>${ico(b)}<b>→</b><span class="sale">${ico(s)}</span></div></li>`).join("")}</ol>` : "<p>Crece silvestre: no hace falta cruzarla.</p>")
      + (da.size ? `<p>Sirve para conseguir: ${[...da].map(ico).join(" ")}</p>` : "");
  };
  for (const [k, n] of nodos) { n.addEventListener("click", () => elegir(k)); n.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(k); } }); }
  const inicial = location.hash.slice(1); if (nodos.has(inicial)) elegir(inicial);
})();
