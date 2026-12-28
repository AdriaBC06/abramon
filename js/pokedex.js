"use strict";
(async () => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const llano = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const num = n => n.toLocaleString("es-ES", { useGrouping: "always" });
  const pct = p => (p >= 99.95 ? "100" : p >= 10 ? p.toFixed(0) : p >= 1 ? p.toFixed(1) : p.toFixed(2)).replace(".", ",") + " %";
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };
  const leer = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const ESP = { h: "Historia", e: "Evento", p: "Secreto" };
  const RAR = ["Común", "Poco común", "Raro", "Ultra raro", "Alfa"];
  const BOLA = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle class="w" cx="12" cy="12" r="10" fill="none"/><path class="r" d="M2 12a10 10 0 0 1 20 0z"/><g fill="none" stroke="#fff" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M2 12h7m6 0h7"/><circle cx="12" cy="12" r="3"/></g></svg>';

  let D;
  try {
    const r = await fetch("datos/pokedex.json?v=fc3bfb98");
    if (!r.ok) throw 0;
    D = await r.json();
  } catch {
    $("#lista").innerHTML = '<div class="vacio">No se han podido cargar los datos. Recarga la página.</div>';
    return;
  }
  const F = D.fichas, B = D.biomas, C = D.conjuntos;
  const mundo = B.map((b, i) => i).filter(i => B[i][1] !== "Nether"), nether = B.map((b, i) => i).filter(i => B[i][1] === "Nether");
  F.forEach((e, i) => { e.id = i; e.c = e.k + (e.f ? "-" + e.f : ""); e.nom = e.m + (e.m2 ? " " + e.m2 : ""); e.b = llano(e.nom + " " + e.n + " " + String(e.n).padStart(4, "0")); });
  const porClave = new Map(F.map(e => [e.c, e])), familia = {};
  F.forEach(e => (familia[e.k] ??= []).push(e));
  const REG = Object.fromEntries(D.regiones.map(r => [r.id, r]));
  // regiones en cuyo logro cuenta cada especie (sin la Nacional)
  const cuentaEn = {};
  D.regiones.forEach(r => r.total && r.id !== "nacional" && r.lista.forEach(([i, c]) => { if (c) cuentaEn[F[i].k] = r; }));

  // ---- capturados
  let tengo = new Set((leer("abramon-dex") || "").split(",").filter(c => porClave.has(c)));
  const especie = k => familia[k].some(e => tengo.has(e.c));       // en el juego, cualquier forma registra la especie
  const lotengo = e => e.f ? tengo.has(e.c) : especie(e.k);
  let previo = null;
  function marcar(e) {
    previo = new Set(tengo);
    let txt;
    if (lotengo(e)) {
      (e.f ? [e] : familia[e.k]).forEach(x => tengo.delete(x.c));
      txt = `${e.nom} quitado de tu lista`;
    } else {
      const nueva = !especie(e.k);
      tengo.add(e.c);
      const r = cuentaEn[e.k];
      txt = e.f ? `${e.nom} registrado` + (nueva && r ? `: ${e.m} suma en ${r.nombre} y en la Nacional` : "") : `¡${e.nom} registrado!`;
    }
    guardar("abramon-dex", [...tengo].join(","));
    aviso(txt); refrescar();
  }
  let reloj;
  function aviso(t) {
    $("#toast span").textContent = t; $("#toast").hidden = false;
    clearTimeout(reloj); reloj = setTimeout(() => { $("#toast").hidden = true; }, 5000);
  }
  $("#toast button").onclick = () => { if (previo) { tengo = previo; previo = null; guardar("abramon-dex", [...tengo].join(",")); refrescar(); } $("#toast").hidden = true; };

  // ---- estado de la página
  let reg = REG[leer("abramon-reg")] || REG.nacional, estado = "", abierta = null;
  $("#regs").innerHTML = D.regiones.map(r => `<button type="button" role="tab" data-r="${r.id}">${esc(r.nombre)}<small></small></button>`).join("");
  $("#f-t").innerHTML += Object.entries(D.tipos).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
  const grupos = ["Superficie", "Agua y costa", "Cuevas", "Nether"];
  $("#f-b").innerHTML += grupos.map(g => `<optgroup label="${g}">` + B.map((b, i) => b[1] === g ? `<option value="${i}">${esc(b[0])}</option>` : "").join("") + "</optgroup>").join("");
  // lo que suelta cada uno, con su mejor probabilidad; s: esa solo se da en algunos de los sitios donde aparece
  F.forEach(e => {
    e.su = new Map(e.dr.map(d => [d[0], { p: d[4] }]));
    e.ap.forEach(a => (a.d || []).forEach(d => { if (!(e.su.get(d[0])?.p >= d[4])) e.su.set(d[0], { p: d[4], s: 1 }); }));
  });
  const sueltan = new Set(F.flatMap(e => [...e.su.keys()])), OB = D.objetos.map(llano);
  $("#objs").innerHTML = [...new Set([...sueltan].map(i => D.objetos[i]))].sort((a, b) => a.localeCompare(b, "es")).map(o => `<option value="${esc(o)}"></option>`).join("");
  // objetos que casan con lo escrito: el del nombre exacto o, si no hay, todos los que lo contienen
  function objetos(t) {
    const l = [...sueltan], ex = l.filter(i => OB[i] === t);
    return new Set(ex.length ? ex : l.filter(i => t.split(/\s+/).every(x => OB[i].includes(x))));
  }

  const sprite = (el, i) => { el.style.backgroundPosition = `${-(i % 32) * 96}px ${-Math.floor(i / 32) * 96}px`; };
  const objeto = (el, i) => { el.style.backgroundImage = "url(img/sueltan.webp)"; el.style.backgroundSize = `${24 * 32}px auto`; el.style.backgroundPosition = `${-(i % 24) * 32}px ${-Math.floor(i / 24) * 32}px`; };
  const pintarImg = z => { z.querySelectorAll("[data-sp]").forEach(x => sprite(x, +x.dataset.sp)); z.querySelectorAll("[data-ob]").forEach(x => objeto(x, +x.dataset.ob)); z.querySelectorAll("[data-w]").forEach(x => { x.style.width = x.dataset.w + "%"; }); };

  function contar(r) { const v = new Set(); r.lista.forEach(([i, c]) => { if (c && especie(F[i].k)) v.add(F[i].k); }); return v.size; }
  function lista() {
    const q = llano($("#f-q").value.trim()).replace(/^#/, ""), t = $("#f-t").value, b = $("#f-b").value;
    let o = llano($("#f-o").value.trim()), nom = q;
    if (!o && q.length > 2 && !F.some(e => e.b.includes(q)) && objetos(q).size) { o = q; nom = ""; }   // un objeto escrito en el buscador de nombres
    let l = reg.lista.map(([i, c]) => ({ e: F[i], c }));
    if (reg.id === "nacional" && (b || o || q)) {   // al buscar, la Nacional enseña también las formas regionales
      l = F.map(e => ({ e, c: e.blk ? 0 : 1 }));
    }
    l = l.filter(({ e }) => (!nom || e.b.includes(nom)) && (!t || e.t.includes(t)) && (!estado || (estado === "si") === lotengo(e)));
    if (b !== "") l = l.filter(x => { const a = x.e.ap.filter(a => C[a.s].includes(+b)); if (a.length) x.r = Math.min(...a.map(a => a.b + (a.t === 1 ? 10 : 0))); return a.length; }).sort((x, y) => x.r - y.r);
    $("#nota-o").hidden = !o;
    if (o) {
      const obs = objetos(o);
      l.forEach(x => obs.forEach(i => { const s = x.e.su.get(i); if (s && !(x.d?.p >= s.p)) x.d = { ...s, o: obs.size > 1 ? D.objetos[i] : "" }; }));
      // los que aún no se pueden conseguir, al final
      l = l.filter(x => x.d).sort((x, y) => !!x.e.blk - !!y.e.blk || y.d.p - x.d.p || x.e.n - y.e.n);
      const nombres = [...new Set([...obs].map(i => D.objetos[i]))];
      $("#nota-o").textContent = !obs.size ? "Ningún Pokémon suelta un objeto con ese nombre."
        : `${l.length} ${l.length === 1 ? "Pokémon suelta" : "Pokémon sueltan"} ${nombres.length === 1 ? nombres[0] : `alguno de estos ${nombres.length} objetos: ${nombres.slice(0, 6).join(", ")}${nombres.length > 6 ? "…" : ""}`}${reg.id === "nacional" ? "" : ` en ${reg.nombre}`}. De más a menos probable, por combate ganado.`;
    }
    return l;
  }
  function tarjeta({ e, c, r, d }) {
    const cl = ["pk", lotengo(e) && "si", !c && !e.blk && reg.total && "no", e.esp ? "esp" : e.blk && "blk", abierta === e && "act"].filter(Boolean).join(" ");
    const ex = d ? (d.o ? d.o + " · " : "") + pct(d.p) + (d.s ? " en algunos sitios" : "") + (e.blk && !e.esp ? " · no disponible" : "") : r !== undefined ? (r >= 10 ? RAR[r - 10] + ", Poké Snack" : RAR[r]) : e.esp ? ESP[e.esp] : e.blk || "";
    return `<div class="${cl}" data-c="${e.c}"><button class="bola" type="button" aria-pressed="${lotengo(e)}" aria-label="Tengo a ${esc(e.nom)}">${BOLA}</button>`
      + `<a href="#${reg.id}/${e.c}"><span class="nu">${String(e.n).padStart(4, "0")}</span><span class="sp" data-sp="${e.i}"></span><span class="no2">${esc(e.m)}</span>`
      + (e.m2 ? `<span class="fo">${esc(e.m2)}</span>` : "") + (ex ? `<span class="ex">${esc(ex)}</span>` : "")
      + `<span class="pts">${e.t.map(t => `<i class="t-${t}"></i>`).join("")}</span></a>${!c && !e.blk && reg.total ? '<span class="est" title="No cuenta para el logro de esta región">★</span>' : ""}</div>`;
  }
  const NOTAS = {
    alola: "Con borde discontinuo y ★: formas de Alola que salen en la Pokédex del juego, pero no cuentan para el logro de Alola. Al registrarlas cuentas su especie en la región de origen (Raichu de Alola suma en Kanto).",
    galar: "Con borde discontinuo y ★: formas de Galar, que no cuentan para el logro de Galar (cuentan en la región de origen de su especie). Al final están Wyrdeer, Kleavor y los demás nuevos de Hisui: en el juego salen en la Pokédex de Hisui, pero cuentan para este logro.",
    hisui: "Hisui no tiene logro propio. Wyrdeer, Kleavor, Ursaluna, Basculegion, Sneasler y Overqwil cuentan para el de Galar; las formas de Hisui, en la región de origen de su especie.",
    paldea: "Tauros y Wooper de Paldea salen en la Pokédex del juego, pero no cuentan para el logro de Paldea: Tauros suma en Kanto y Wooper en Johto.",
    nacional: "Aquí cuenta cada especie una vez, con la forma que sea. Para ver las formas regionales, entra en su región o búscalas por nombre."
  };
  function pintarLista() {
    const l = lista();
    $("#lista").innerHTML = l.length ? l.map(tarjeta).join("") : '<div class="vacio">Ningún Pokémon cumple esos filtros en esta región. Prueba con la Nacional o quita alguno.</div>';
    pintarImg($("#lista"));
    $("#nota").hidden = !NOTAS[reg.id]; $("#nota").textContent = NOTAS[reg.id] || "";
  }
  function pintarProg() {
    document.querySelectorAll("#regs button").forEach(b => {
      const r = REG[b.dataset.r]; b.setAttribute("aria-selected", r === reg);
      b.querySelector("small").textContent = r.total ? `${contar(r)}/${r.total}` : `${r.lista.filter(([i]) => lotengo(F[i])).length}/${r.lista.length}`;
    });
    const n = reg.total ? contar(reg) : reg.lista.filter(([i]) => lotengo(F[i])).length, tot = reg.total || reg.lista.length;
    $("#p-n").textContent = `${n} de ${tot}`; $("#p-t").textContent = reg.total ? `${Math.floor(n * 100 / tot)} % del logro` : "sin logro propio";
    $("#p-b").innerHTML = `<i></i>` + reg.pasos.slice(0, -1).map(() => "<u></u>").join("");
    $("#p-b i").style.width = n * 100 / tot + "%";
    document.querySelectorAll("#p-b u").forEach((u, i) => { u.style.left = reg.pasos[i][0] * 100 / tot + "%"; });
    const s = reg.pasos.find(p => p[0] > n);
    $("#p-s").textContent = !reg.total ? "Es la Pokédex de Hisui del juego." : s ? `Siguiente premio a los ${s[0]}: ${num(s[1])} ₽. Te faltan ${s[0] - n}.` : "¡Completada! Reclama los premios en el librito de misiones.";
  }

  // ---- ficha
  function biomas(i, max = 7) {
    const s = C[i], d = new Set(s), en = x => x.every(v => d.has(v));
    if (s.length === B.length) return '<span>Cualquier bioma, también en el Nether</span>';
    const fuera = mundo.filter(v => !d.has(v)), todoN = en(nether), hayN = nether.some(v => d.has(v));
    const fin = todoN ? "<span>Cualquier bioma del Nether</span>" : "";
    if (!fuera.length && (todoN || !hayN)) return "<span>Cualquier bioma del mundo normal</span>" + fin;
    if (fuera.length <= 8 && (todoN || !hayN)) return `<span>Cualquier bioma del mundo normal menos: ${fuera.map(v => esc(B[v][0])).join(", ")}</span>` + fin;
    const l = todoN ? s.filter(v => B[v][1] !== "Nether") : s;
    const boton = v => `<button type="button" data-bio="${v}" title="Ver quién más aparece aquí">${esc(B[v][0])}</button>`;
    return l.slice(0, max).map(boton).join("") + (l.length > max ? `<button type="button" class="mas" data-mas="${i}">y ${l.length - max} más</button>` : "") + fin;
  }
  const drops = l => l.map(([o, base, a, b, p]) => `<div class="drop"><span class="ob" data-ob="${o}"></span><span><button type="button" class="obj" data-obj="${o}" title="Ver qué Pokémon lo sueltan">${esc(D.objetos[o])}</button><small>${b > 1 ? (a === b ? `${a} unidades` : `de ${a} a ${b} unidades`) : "1 unidad"}</small></span><b>${pct(p)}</b><span class="barra"><i data-w="${Math.max(p, 1)}"></i></span></div>`).join("");
  const mayus = s => s ? s[0].toUpperCase() + s.slice(1) : s;
  function aparicion(a) {
    const nv = a.lv ? (a.lv[0] === a.lv[1] ? `nivel ${a.lv[0]}` : `niveles ${a.lv[0]}–${a.lv[1]}`) : "";
    const extra = [...a.c, ...(a.v && a.v.length <= 6 ? [a.v.length > 1 ? "variantes: " + a.v.join(", ").toLowerCase() : a.v[0]] : [])];
    return `<div class="ap"><div class="c"><b class="rar r${a.b}">${RAR[a.b]}</b><b>${esc(a.p)}</b><span>${nv}</span></div><div class="bio">${biomas(a.s)}</div>`
      + (extra.length ? `<ul>${extra.map(x => `<li>${esc(mayus(x))}</li>`).join("")}</ul>` : "")
      + (a.d ? `<details><summary>Aquí suelta otra cosa</summary>${drops(a.d)}</details>` : "") + "</div>";
  }
  const bloque = (t, l, abierto) => l.length ? (abierto ? l.slice(0, 5).map(aparicion).join("") + (l.length > 5 ? `<details><summary>${l.length - 5} sitios más</summary>${l.slice(5).map(aparicion).join("")}</details>` : "")
    : `<details><summary>${t} (${l.length})</summary>${l.map(aparicion).join("")}</details>`) : "";
  const enlace = (e, txt) => `<a class="evo" href="#${reg.id}/${e.c}"><span class="sp" data-sp="${e.i}"></span><span><b>${esc(e.nom)}</b><small>${txt}</small></span></a>`;
  const evoTxt = (t, s) => esc(t) + (s >= 0 ? `, en: ${C[s].slice(0, 5).map(v => esc(B[v][0])).join(", ")}${C[s].length > 5 ? ` y ${C[s].length - 5} biomas más` : ""}` : "");
  // ---- movimientos (en un archivo aparte, que se carga después para no retrasar la lista)
  let M = null, forma = 0;
  const verMov = { n: leer("abramon-mov-n") !== "0", t: leer("abramon-mov-t") === "1", h: leer("abramon-mov-h") === "1" };   // qué lista está abierta se recuerda entre fichas
  const fila = (i, nv) => {
    const [n, t, cat, pot, prec, pp, desc, con] = M.movs[i], cn = M.concurso[con];
    return `<details class="mv${nv === undefined ? " mt" : ""}"><summary>${nv === undefined ? "" : `<span class="nv">${nv || "Evo."}</span>`}<span class="mn">${esc(n)}<small class="con c${con}">${esc(cn)}</small></span><span class="tipo t-${t}">${esc(D.tipos[t])}</span><span class="v">${pot || "—"}</span><span class="v">${prec || "—"}</span></summary>`
      + `<p>${esc(desc)}</p><p class="suave">${esc(cat)} · ${pp} PP · En concursos: ${esc(cn)}</p></details>`;
  };
  const lista2 = (k, titulo, filas, nota) => `<details class="movs" data-mov="${k}"${verMov[k] ? " open" : ""}><summary>${titulo} (${filas.length})</summary>${nota}`
    + (filas.length ? `<div class="mv cab3${k === "n" ? "" : " mt"}" aria-hidden="true">${k === "n" ? "<span>Nivel</span>" : ""}<span>Movimiento</span><span>Tipo</span><span class="v">Pot.</span><span class="v">Prec.</span></div>${filas.join("")}` : "<p>Ninguno.</p>") + "</details>";
  function movimientos(e) {
    if (!M) return "<p>Cargando…</p>";
    if (M.error) return "<p>No se han podido cargar. Recarga la página.</p>";
    const a = M.fichas[e.id], otras = a[3], [nivel, mt, huevo] = forma ? otras[forma].slice(1) : a;
    return (otras ? `<select class="campo" id="mov-f" aria-label="Forma">${otras.map((o, i) => `<option value="${i}"${i === forma ? " selected" : ""}>${esc(i ? o[0] : o)}</option>`).join("")}</select>` : "")
      + '<p class="suave">Pulsa un movimiento para ver qué hace. Debajo del nombre está su categoría en los <a href="guia-concursos.html">concursos</a>.</p>'
      + lista2("n", "Por nivel", nivel.map(([n, i]) => fila(i, n)), "")
      + lista2("t", "Por MT", mt.map(i => fila(i)), '<p class="suave">Todas las que puede aprender. En el servidor las MT van rotando en la tienda Discos y MT, y no todas salen a la venta.</p>')
      + lista2("h", "Movimientos huevo", huevo.map(i => fila(i)), huevo.length ? '<p class="suave">La cría nace con los que conozca cualquiera de sus padres. Más en la <a href="guia-crianza.html">guía de crianza</a>.</p>' : "");
  }
  function regiones(e) {
    const r = cuentaEn[e.k];
    if (e.esp) return `<p>No hace falta para el 100 % de los logros: ${esc(e.m)} cuenta por encima.</p>`;
    if (e.blk) return '<p>Cuenta por encima del 100 % de los logros. Hoy no se puede conseguir: llegará más adelante.</p>';
    return `<div class="regsf"><span>Nacional</span>${r ? `<span>${esc(r.nombre)}</span>` : ""}` + (e.f && e.f !== "whitestriped" ? `<span class="no">★ ${esc({ alola: "Alola", galar: "Galar", hisui: "Hisui", paldea: "Paldea" }[e.f])}: no cuenta</span>` : "") + "</div>"
      + (e.f ? `<p class="suave">Registrar esta forma registra la especie ${esc(e.m)}. Si ya tenías la otra, no suma dos veces.</p>` : "");
  }
  function ficha() {
    const e = abierta, z = $("#ficha");
    if (!e) return;
    const N = e.ap.filter(a => a.t === 0).sort((x, y) => x.b - y.b || x.c.length - y.c.length), S = e.ap.filter(a => a.t === 1), A = e.ap.filter(a => a.t === 2), otras = familia[e.k].filter(x => x !== e);
    const nom = ["PS", "Ataque", "Defensa", "At. esp.", "Def. esp.", "Velocidad"], ml = e.ml;
    z.innerHTML = `<div class="top"><div class="marco"><span class="sp" data-sp="${e.i}"></span></div><div><span class="suave">N.º ${String(e.n).padStart(4, "0")}</span><h2 tabindex="-1">${esc(e.nom)}</h2><div class="tipos">${e.t.map(t => `<span class="tipo t-${t}">${esc(D.tipos[t])}</span>`).join("")}</div>`
      + `<button type="button" class="boton marcar" aria-pressed="${lotengo(e)}">${lotengo(e) ? "Lo tienes" : "Marcar como capturado"}</button></div><button type="button" class="cerrar" aria-label="Cerrar la ficha">×</button></div><div class="cu">`
      + (e.esp ? `<div class="aviso oro"><b>${ESP[e.esp]}.</b> ${e.esp === "h" ? "Se ha dado en la historia del servidor." : e.esp === "p" ? "Se puede conseguir, pero cómo te toca descubrirlo a ti." : "Se ha dado en un evento o en una misión por tiempo limitado."}</div>` : e.blk ? `<div class="aviso oro"><b>${esc(e.blk)}.</b> Bloqueado de momento: no aparece ni se puede conseguir en el servidor.</div>` : "")
      + (e.igual ? `<p class="aviso">Por fuera es igual que ${esc(e.m)}. Cambia en qué evoluciona: guarda su origen.</p>` : "")
      + (e.dt ? `<p>${esc(e.dt)}</p>` : "")
      + "<h3>Dónde encontrarlo</h3>"
      + (e.co.length ? `<ul>${e.co.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "")
      + (N.length ? bloque("", N, true) : e.blk && !e.esp ? "<p>Hoy no aparece.</p>" : e.esp ? (e.esp === "p" ? "<p>En la ciudad y sus alrededores no lo verás.</p>" : "<p>No aparece salvaje.</p>") : "<p>No aparece salvaje por su cuenta" + (S.length || A.length ? " (mira abajo)." : e.pr.length ? ": se consigue evolucionando." : ".") + "</p>")
      + bloque("Con Poké Snack", S) + bloque("Alfa, los grandes y fuertes", A)
      + "<h3>Qué suelta al derrotarlo</h3>" + (e.dr.length ? drops(e.dr) + '<p class="suave">Probabilidad de que caiga al menos uno en cada combate ganado.</p>' : "<p>No suelta nada.</p>")
      + (e.pr.length || e.ev.length ? "<h3>Evolución</h3>" + e.pr.map(i => enlace(F[i], "Evoluciona a " + esc(e.m) + ": " + F[i].ev.filter(v => v[0] === e.id).slice(0, 2).map(v => evoTxt(v[1], v[2])).join(" · o "))).join("")
        + e.ev.map(([i, t, s]) => enlace(F[i], evoTxt(t, s))).join("") : "")
      + (otras.length ? "<h3>Otras formas</h3>" + otras.map(x => enlace(x, x.t.map(t => esc(D.tipos[t])).join(" y "))).join("") : "")
      + `<h3>Movimientos</h3><div id="movs">${movimientos(e)}</div>`
      + "<h3>Logros de la Pokédex</h3>" + regiones(e)
      + "<h3>Estadísticas base</h3>" + e.st.map((v, i) => `<div class="stat"><span>${nom[i]}</span><b>${v}</b><span class="barra"><i data-w="${Math.min(100, v / 2)}"></i></span></div>`).join("")
      + `<h3>Datos</h3><dl class="datos"><div><dt>Habilidades</dt><dd>${e.ha.map(([h, o]) => esc(h) + (o ? " (oculta)" : "")).join("<br>")}</dd></div><div><dt>Grupo huevo</dt><dd>${e.hu.map(esc).join(", ") || "—"}</dd></div>`
      + `<div><dt>Ratio de captura</dt><dd>${e.cr} de 255</dd></div><div><dt>Sexo</dt><dd>${ml < 0 ? "Sin sexo" : ml === 1 ? "Siempre macho" : ml === 0 ? "Siempre hembra" : `${String(ml * 100).replace(".", ",")} % macho`}</dd></div>`
      + `<div><dt>Altura</dt><dd>${String(e.al / 10).replace(".", ",")} m</dd></div><div><dt>Peso</dt><dd>${String(e.pe / 10).replace(".", ",")} kg</dd></div></dl></div>`;
    pintarImg(z);
  }
  function refrescar() { const y = $("#ficha").scrollTop; pintarProg(); if (estado) pintarLista(); else document.querySelectorAll(".pk").forEach(p => { const s = lotengo(porClave.get(p.dataset.c)); p.classList.toggle("si", s); p.querySelector(".bola").setAttribute("aria-pressed", s); }); ficha(); $("#ficha").scrollTop = y; }

  const movil = matchMedia("(max-width: 1000px)");
  function ruta(inicial) {
    const [r, c] = decodeURIComponent(location.hash.slice(1)).split("/");
    const nr = REG[r] || reg, ne = porClave.get(c) || (r && !REG[r] && porClave.get(r)) || null;
    if (nr !== reg || inicial) { reg = nr; guardar("abramon-reg", reg.id); pintarLista(); }
    const antes = abierta;
    abierta = ne || (movil.matches ? null : F[reg.lista[0][0]]);
    if (abierta !== antes) forma = 0;
    document.querySelectorAll(".pk.act").forEach(p => p.classList.remove("act"));
    if (abierta) document.querySelector(`.pk[data-c="${CSS.escape(abierta.c)}"]`)?.classList.add("act");
    pintarProg(); ficha(); $("#ficha").scrollTop = 0;
    $("#ficha").classList.toggle("abierta", !!ne); document.body.classList.toggle("fija", !!ne && movil.matches);
    if (ne && movil.matches) $("#ficha h2").focus();
  }
  const cerrar = () => { history.pushState(null, "", "#" + reg.id); ruta(); };
  addEventListener("hashchange", () => ruta());
  addEventListener("popstate", () => ruta());
  addEventListener("keydown", ev => { if (ev.key === "Escape" && movil.matches && $("#ficha").classList.contains("abierta")) cerrar(); });
  $("#regs").onclick = ev => { const b = ev.target.closest("button"); if (b) location.hash = b.dataset.r; };
  $("#lista").onclick = ev => { const b = ev.target.closest(".bola"); if (b) marcar(porClave.get(b.parentNode.dataset.c)); };
  $("#ficha").onclick = ev => {
    const t = ev.target.closest("button");
    if (!t) return;
    if (t.classList.contains("marcar")) marcar(abierta);
    else if (t.classList.contains("cerrar")) cerrar();
    else if (t.dataset.mas) t.parentNode.innerHTML = biomas(+t.dataset.mas, 999);
    else if (t.dataset.obj) { $("#f-o").value = D.objetos[t.dataset.obj]; $("#f-q").value = $("#f-b").value = ""; pintarLista(); if (movil.matches) cerrar(); $("#nota-o").scrollIntoView({ block: "start" }); }
    else if (t.dataset.bio) { $("#f-b").value = t.dataset.bio; $("#f-q").value = $("#f-o").value = ""; pintarLista(); if (movil.matches) cerrar(); $("#lista").scrollIntoView({ block: "start" }); }
  };
  $("#ficha").onchange = ev => { if (ev.target.id === "mov-f") { forma = +ev.target.value; $("#movs").innerHTML = movimientos(abierta); $("#mov-f").focus(); } };
  $("#ficha").addEventListener("toggle", ev => { const k = ev.target.dataset.mov; if (k) { verMov[k] = ev.target.open; guardar("abramon-mov-" + k, ev.target.open ? "1" : "0"); } }, true);
  let espera;
  $("#f-q").oninput = $("#f-o").oninput = () => { clearTimeout(espera); espera = setTimeout(pintarLista, 120); };
  for (const s of ["#f-t", "#f-b"]) $(s).onchange = pintarLista;
  $("#f-e").onclick = ev => { const b = ev.target.closest("button"); if (!b) return; estado = b.dataset.e; document.querySelectorAll("#f-e button").forEach(x => x.setAttribute("aria-pressed", x === b)); pintarLista(); };
  // ---- copia de la lista
  $("#copia").onclick = () => { $("#dlg-t").value = [...tengo].join(","); $("#dlg-m").textContent = `${tengo.size} registrados.`; $("#dlg").showModal(); };
  $("#dlg-x").onclick = () => $("#dlg").close();
  $("#dlg-c").onclick = async () => { $("#dlg-t").select(); try { await navigator.clipboard.writeText($("#dlg-t").value); $("#dlg-m").textContent = "Copiado."; } catch { $("#dlg-m").textContent = "Selecciona el texto y cópialo a mano."; } };
  $("#dlg-i").onclick = () => {
    const l = $("#dlg-t").value.split(/[\s,]+/).filter(Boolean), v = l.filter(c => porClave.has(c));
    if (!v.length) { $("#dlg-m").textContent = "Ese texto no es una lista de capturados. La tuya no ha cambiado."; return; }
    previo = new Set(tengo); tengo = new Set(v); guardar("abramon-dex", v.join(",")); $("#dlg").close(); aviso(`Lista cargada: ${v.length} registrados`); pintarLista(); refrescar();
  };
  ruta(true);
  try {
    const r = await fetch("datos/movimientos.json?v=fc3bfb98");
    if (!r.ok) throw 0;
    M = await r.json();
  } catch { M = { error: true }; }
  if (abierta) $("#movs").innerHTML = movimientos(abierta);
})();
