"use strict";
// Visor 3D de la Tienda de Robots (WebGL a pelo, sin librerías). Los datos los hace scripts/web_robots.py.
window.visorRobots = async (caja, alElegir) => {
  const RAD = Math.PI / 180;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  let D;
  try { const r = await fetch("datos/robots.json?v=65a8cadc"); if (!r.ok) throw 0; D = await r.json(); }
  catch { caja.innerHTML = '<p class="aviso">No se han podido cargar los modelos 3D. Recarga la página.</p>'; return null; }
  if (!caja.isConnected) return null;
  caja.innerHTML = `<div class="v3d"><canvas tabindex="0" role="img"></canvas><button type="button" class="v3g" aria-pressed="true">Girar solo</button></div>
    <p class="v3n"><b></b> <span></span></p><div class="v3c" role="group" aria-label="Color del robot"></div>
    <small class="v3l">Arrastra para girarlo. Modelos de Lovely Robot: <a href="https://www.curseforge.com/minecraft/mc-mods/lovelyrobot" rel="noopener">mod original de lilacx02</a>,
    <a href="https://www.curseforge.com/minecraft-bedrock/addons/lovelyrobots" rel="noopener">Lovely Robots de Virtualblack867 y D Flog Flag</a> y
    <a href="https://github.com/heria-zone/lovelylib" rel="noopener">LovelyLib de MSymbios / Heria Zone</a> (LGPL-3.0, arte con licencia MIT), adaptados para verlos en la web.</small>`;
  const $ = s => caja.querySelector(s), lienzo = $("canvas"), girar = $(".v3g");
  const gl = lienzo.getContext("webgl", { antialias: false, alpha: true });
  if (!gl) { caja.innerHTML = '<p class="aviso">Tu navegador no puede mostrar modelos 3D (le falta WebGL).</p>'; return null; }

  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, `attribute vec3 p; attribute vec2 u; attribute vec3 n; uniform mat4 m; uniform vec2 g; varying vec2 w; varying float l;
      void main() { w = u; vec3 r = vec3(g.x * n.x + g.y * n.z, n.y, g.x * n.z - g.y * n.x); l = 0.56 + 0.44 * max(dot(r, normalize(vec3(-0.4, 0.8, 0.5))), 0.0); gl_Position = m * vec4(p, 1.0); }`],
    [gl.FRAGMENT_SHADER, `precision mediump float; varying vec2 w; varying float l; uniform sampler2D t;
      void main() { vec4 c = texture2D(t, w); if (c.a < 0.1) discard; gl_FragColor = vec4(min(c.rgb * l, 1.0), 1.0); }`]]) {
    const s2 = gl.createShader(t); gl.shaderSource(s2, s); gl.compileShader(s2); gl.attachShader(prog, s2);
  }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  [["p", 3, 0], ["u", 2, 12], ["n", 3, 20]].forEach(([k, n, o]) => { const a = gl.getAttribLocation(prog, k); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 32, o); });
  const uM = gl.getUniformLocation(prog, "m"), uG = gl.getUniformLocation(prog, "g");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);

  // ---- matrices de 3×4 por filas
  const por = (a, b) => { const r = new Array(12); for (let i = 0; i < 12; i += 4) for (let j = 0; j < 4; j++) r[i + j] = a[i] * b[j] + a[i + 1] * b[4 + j] + a[i + 2] * b[8 + j] + (j === 3 ? a[i + 3] : 0); return r; };
  /** Gira (Z·Y·X, en grados) y escala alrededor de un pivote. */
  function giro(p, g, s = [1, 1, 1]) {
    const [a, b, c] = g.map(v => v * RAD), A = Math.cos(a), B = Math.sin(a), C = Math.cos(b), E = Math.sin(b), F = Math.cos(c), G = Math.sin(c);
    const m = [F * C * s[0], (F * E * B - G * A) * s[1], (F * E * A + G * B) * s[2], 0, G * C * s[0], (G * E * B + F * A) * s[1], (G * E * A - F * B) * s[2], 0, -E * s[0], C * B * s[1], C * A * s[2], 0];
    for (let i = 0; i < 3; i++) m[i * 4 + 3] = p[i] - m[i * 4] * p[0] - m[i * 4 + 1] * p[1] - m[i * 4 + 2] * p[2];
    return m;
  }
  /** Vértices de un hueso en reposo: posición, textura y normal; dos triángulos por cara. */
  function caras(h) {
    const out = [];
    for (const c of h.c || []) {
      const i = c.i || 0, a = [], b = [];
      for (let k = 0; k < 3; k++) { const e = c.t[k] + 2 * i ? 0 : .01; a[k] = c.o[k] - i - e; b[k] = c.o[k] + c.t[k] + i + e; }   // las láminas, con un pelo de grosor
      const [x, y, z] = a, [X, Y, Z] = b, m = c.g && giro(c.p, c.g);
      // esquinas vistas desde fuera: arriba izquierda, arriba derecha, abajo derecha, abajo izquierda (el frente mira a -Z)
      [[[X, Y, Z], [X, Y, z], [X, y, z], [X, y, Z], [1, 0, 0]], [[x, Y, z], [x, Y, Z], [x, y, Z], [x, y, z], [-1, 0, 0]],
        [[X, Y, z], [x, Y, z], [x, y, z], [X, y, z], [0, 0, -1]], [[x, Y, Z], [X, Y, Z], [X, y, Z], [x, y, Z], [0, 0, 1]],
        [[X, Y, Z], [x, Y, Z], [x, Y, z], [X, Y, z], [0, 1, 0]], [[X, y, z], [x, y, z], [x, y, Z], [X, y, Z], [0, -1, 0]]].forEach((f, n) => {
        const t = c.u[n]; if (!t || !t[2] || !t[3]) return;
        const e = .02 * Math.sign(t[2]), g = .02 * Math.sign(t[3]), u = t[0] + e, U = t[0] + t[2] - e, w = t[1] + g, W = t[1] + t[3] - g, q = [[u, w], [U, w], [U, W], [u, W]], N = m ? girar3(m, f[4], 0) : f[4];
        for (const v of [0, 1, 2, 0, 2, 3]) out.push([m ? girar3(m, f[v], 1) : f[v], q[v], N]);
      });
    }
    return out;
  }
  const girar3 = (m, v, w) => [0, 4, 8].map(i => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2] + m[i + 3] * w);
  function valor(c, t, base) {
    if (!c) return base;
    if (c.o) { return c.o.map(o => { if (typeof o === "number") return o; const g = t * (o[3] || D.frecuencia) * RAD; return o[0] + o[1] * Math.cos(g) + o[2] * Math.sin(g); }); }
    const k = c.k, s = t % D.ciclo; let i = k.findIndex(x => x[0] > s);
    if (i === 0) return k[0].slice(1);
    if (i < 0) return k[k.length - 1].slice(1);
    const a = k[i - 1], b = k[i], f = (s - a[0]) / (b[0] - a[0]);
    return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * f);
  }

  let R = null, color = 0, listo = false, vert, total = 0, centro = 16, radio = 12, medio = 17, yaw = 0, pitch = .2, suelto = !matchMedia("(prefers-reduced-motion: reduce)").matches, dedo = null, antes = 0, turno = 0;
  const quieto = !suelto;
  /** Rellena los vértices con la postura del instante t. */
  function postura(t) {
    const M = []; let o = 0;
    R.huesos.forEach((h, n) => {
      const g = h.g || [0, 0, 0], r = valor(h.r, t, [0, 0, 0]);
      let m = giro(h.p, g.map((v, i) => v + r[i]), valor(h.s, t, [1, 1, 1]));
      if (h.d >= 0) m = por(M[h.d], m);
      M[n] = m;
      const fila = color / R.colores.length;
      for (const [p, u, N] of h.v) {
        for (let i = 0; i < 12; i += 4) { vert[o++] = m[i] * p[0] + m[i + 1] * p[1] + m[i + 2] * p[2] + m[i + 3]; }
        vert[o++] = u[0] / R.tex[0]; vert[o++] = u[1] / R.tex[1] / R.colores.length + fila;
        const a = [0, 4, 8].map(i => m[i] * N[0] + m[i + 1] * N[1] + m[i + 2] * N[2]), l = Math.hypot(...a) || 1;
        for (const v of a) vert[o++] = v / l;
      }
    });
  }
  function pintar(ms) {
    if (!lienzo.isConnected) { gl.getExtension("WEBGL_lose_context")?.loseContext(); return; }
    requestAnimationFrame(pintar);
    const dt = Math.min(.1, (ms - antes) / 1000); antes = ms;
    if (!listo) return;
    if (suelto && !dedo) yaw += dt * .6;
    const e = Math.min(3, Math.max(2, devicePixelRatio || 1)),   // sin MSAA (se cuela el píxel vecino de la textura): se pinta al doble
      w = Math.round(lienzo.clientWidth * e), h = Math.round(lienzo.clientHeight * e);
    if (!w || !h) return;
    if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    postura(quieto ? 0 : ms / 1000);
    gl.bufferData(gl.ARRAY_BUFFER, vert, gl.DYNAMIC_DRAW);
    // cámara: el frente del robot (-Z) mira hacia nosotros con yaw 0
    const f = 1 / Math.tan(15 * RAD), a = yaw + Math.PI, c = Math.cos(a), s = Math.sin(a), C = Math.cos(pitch), S = Math.sin(pitch);
    const alto = medio * C + radio * Math.abs(S), lejos = Math.max(alto, radio * h / w) * f * 1.06 + radio;
    const X = [c, 0, s], Y = [S * s, C, -S * c], Z = [-C * s, S, C * c], k = f * h / w, n = 1, L = lejos * 3, q = (L + n) / (n - L), r = 2 * L * n / (n - L);
    const T = [0, -C * centro, -S * centro - lejos];
    gl.uniformMatrix4fv(uM, false, [0, 1, 2].flatMap(i => [k * X[i], f * Y[i], q * Z[i], -Z[i]]).concat([0, f * T[1], q * T[2] + r, -T[2]]));
    gl.uniform2f(uG, c, s);
    gl.drawArrays(gl.TRIANGLES, 0, total);
  }

  function ponerColor(i) {
    color = i;
    $(".v3n span").textContent = R.colores.length > 1 ? R.colores[i][0] : "Color único";
    caja.querySelectorAll(".v3c button").forEach((b, j) => b.setAttribute("aria-pressed", j === i));
  }
  function elegir(nombre) {
    if (!D.robots[nombre]) return;
    R = D.robots[nombre]; listo = false; const mio = ++turno;
    R.huesos.forEach(h => { h.v = h.v || caras(h); });
    total = R.huesos.reduce((s, h) => s + h.v.length, 0); vert = new Float32Array(total * 8);
    $(".v3n b").textContent = nombre; lienzo.setAttribute("aria-label", `${nombre} en 3D. Gíralo con las flechas.`);
    $(".v3c").innerHTML = R.colores.length > 1 ? R.colores.map(c => `<button type="button" title="${esc(c[0])}" aria-label="${esc(c[0])}"></button>`).join("") : "";
    caja.querySelectorAll(".v3c button").forEach((b, i) => { b.style.backgroundColor = "#" + R.colores[i][1]; b.onclick = () => ponerColor(i); });
    ponerColor(0); postura(0);
    let y = 1e9, Y = -1e9; radio = 0;
    for (let i = 0; i < vert.length; i += 8) { y = Math.min(y, vert[i + 1]); Y = Math.max(Y, vert[i + 1]); radio = Math.max(radio, Math.hypot(vert[i], vert[i + 2])); }
    centro = (y + Y) / 2; medio = (Y - y) / 2; yaw = -.45; pitch = .2;
    const im = new Image();
    im.onload = () => { if (mio !== turno) return; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); listo = true; };
    im.src = `img/robots/${R.id}.webp`;
    alElegir?.(nombre);
  }
  const auto = v => { suelto = v; girar.setAttribute("aria-pressed", v); };
  auto(suelto); girar.onclick = () => auto(!suelto);
  const mover = (x, y) => { yaw += x; pitch = Math.max(-.6, Math.min(1.1, pitch + y)); };
  lienzo.onpointerdown = ev => { dedo = [ev.clientX, ev.clientY]; lienzo.setPointerCapture(ev.pointerId); auto(false); };
  lienzo.onpointermove = ev => { if (dedo) { mover((ev.clientX - dedo[0]) * .011, (ev.clientY - dedo[1]) * .008); dedo = [ev.clientX, ev.clientY]; } };
  lienzo.onpointerup = lienzo.onpointercancel = () => { dedo = null; };
  lienzo.onkeydown = ev => { const m = { ArrowLeft: [-.2, 0], ArrowRight: [.2, 0], ArrowUp: [0, -.15], ArrowDown: [0, .15] }[ev.key]; if (m) { ev.preventDefault(); auto(false); mover(...m); } };
  requestAnimationFrame(pintar);
  return { elegir, nombres: Object.keys(D.robots) };
};
