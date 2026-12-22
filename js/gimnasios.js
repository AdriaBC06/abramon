"use strict";
// la fecha manda: si ya ha pasado, deja de poner «Próximamente» aunque la web no se haya vuelto a generar
document.querySelectorAll("[data-abre]").forEach(g => {
  if (Date.now() < Date.parse(g.dataset.abre)) return;
  g.classList.remove("cerrado"); g.querySelector(".pronto").textContent = "Ya abierto";
});
