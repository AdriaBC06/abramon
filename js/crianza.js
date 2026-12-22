"use strict";
(() => {
  const f = document.querySelector("#calc"), r = document.querySelector("#res"), n = x => x.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 0 });
  const calcular = () => {
    const i = +f.iris.value, m = (f.masuda.checked ? 4 : 1) * (f.incienso.checked ? 4 : 1) * (f.brillo.checked ? 2 : 1) * 2 ** +f.padres.value * (i === 9 ? 2 : 1 + i / 10), p = m / 8192;
    r.firstChild.textContent = `1 entre ${n(1 / p)}`;
    r.lastChild.textContent = `Con 25 huevos tienes un ${((1 - (1 - p) ** 25) * 100).toFixed(1).replace(".", ",")} % de que salga al menos uno.`;
  };
  f.oninput = calcular; f.onsubmit = e => e.preventDefault(); calcular();
})();
