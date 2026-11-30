/* Gymteca · herramientas (calculadoras de gymteca.com). Sin dependencias ni recursos externos.
   Las mismas funciones sirven al navegador y a Node: el HTML con el resultado por defecto se escribe con ellas,
   y las pruebas (Node) las comparan con la lógica de la app. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GymtecaHerr = factory();
}(this, function () {
  'use strict';

  // ── Utilidades ──────────────────────────────────────────────
  var KG_LB = 2.2046226218;
  function r2(n) { return Math.round(n * 100) / 100; }
  function fmt(n) { return String(r2(n)).replace('.', ','); }
  function fmt1(n) { return String(Math.round(n * 10) / 10).replace('.', ','); }
  // Número con coma o punto decimal. Devuelve NaN si no es un número positivo o cero bien escrito.
  function parseNum(s) {
    s = String(s == null ? '' : s).replace(/\s+/g, '');
    if (!/^\d+([.,]\d+)?$/.test(s)) return NaN;
    return parseFloat(s.replace(',', '.'));
  }
  function otro(u) { return u === 'lb' ? 'kg' : 'lb'; }
  // Equivalencia entre unidades, como texto: lb enteras (o con un decimal si son pocas), kg con un decimal
  function conv(v, u) {
    if (u === 'kg') { var l = v * KG_LB; return (l >= 10 ? String(Math.round(l)) : fmt1(l)) + ' lb'; }
    return fmt1(v / KG_LB) + ' kg';
  }
  function txt(v, u) { return fmt(v) + ' ' + u; }
  function txtConv(v, u) { return txt(v, u) + ' (' + conv(v, u) + ')'; }

  // ── 1RM (Epley), como la app: src/js/app/records-y-resumen.js, prE1rm y prKg ──
  var MAX_REPS_EPLEY = 30;
  function e1rm(w, r) {
    w = +w; r = +r;
    return w > 0 && r >= 1 && isFinite(w) && isFinite(r) ? w * (1 + Math.min(r, MAX_REPS_EPLEY) / 30) : 0;
  }
  function paso(u) { return u === 'lb' ? 1 : 0.5; }       // redondeo: 0,5 kg como la app; 1 lb
  function redondea(v, u) { var s = paso(u); return Math.round(v / s) * s; }
  var PCTS = [95, 90, 85, 80, 75, 70, 65, 60, 55, 50];
  function repsAlPorcentaje(p) { return Math.max(1, Math.min(MAX_REPS_EPLEY, Math.round(30 * (100 / p - 1)))); }
  function calc1rm(w, r, u) {
    var raw = e1rm(w, r), est = redondea(raw, u);
    return {
      w: w, r: r, u: u, raw: raw, est: est, capado: r > MAX_REPS_EPLEY,
      filas: PCTS.map(function (p) { return { p: p, w: redondea(est * p / 100, u), r: repsAlPorcentaje(p) }; })
    };
  }
  function html1rmResumen(x) {
    var s = '<p class="res-big"><strong>' + txtConv(x.est, x.u) + '</strong> <span>de 1RM estimado</span></p>' +
      '<p>Con ' + txt(x.w, x.u) + ' × ' + x.r + (x.r === 1 ? ' repetición' : ' repeticiones') + ': ' + fmt(x.w) + ' × (1 + ' + Math.min(x.r, MAX_REPS_EPLEY) + ' / 30) = ' + fmt(x.raw) + ' → ' + txt(x.est, x.u) + ' (redondeado a ' + (x.u === 'lb' ? '1 lb' : '0,5 kg') + ').</p>';
    if (x.capado) s += '<p>Epley cuenta como máximo ' + MAX_REPS_EPLEY + ' repeticiones: con más, la estimación es la de ' + MAX_REPS_EPLEY + '.</p>';
    return s;
  }
  function html1rmTabla(x) {
    var t = '<table class="facts tabla-res"><caption class="sr">Porcentajes del 1RM estimado con su peso y repeticiones orientativas</caption><thead><tr><th scope="col">% del 1RM</th><th scope="col">Peso</th><th scope="col">Repeticiones orientativas</th></tr></thead><tbody>';
    x.filas.forEach(function (f) { t += '<tr><th scope="row">' + f.p + ' %</th><td>' + txt(f.w, x.u) + '</td><td>' + f.r + '</td></tr>'; });
    return t + '</tbody></table>';
  }

  // ── Discos de barra ─────────────────────────────────────────
  var DISCOS = {
    kg: { todos: [25, 20, 15, 10, 5, 2.5, 1.25, 1, 0.5], marcados: [25, 20, 15, 10, 5, 2.5, 1.25], barras: [20, 15, 10] },
    lb: { todos: [100, 55, 45, 35, 25, 10, 5, 2.5, 1.25], marcados: [45, 35, 25, 10, 5, 2.5], barras: [45, 35, 25] }
  };
  var MAX_TOTAL = { kg: 1000, lb: 2200 };
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  // Mínimo de discos para cada peso por lado (discos ilimitados por tipo). A igualdad de cantidad, los más pesados.
  // Todo en milésimas para no arrastrar decimales.
  function resuelveDiscos(total, barra, discos) {
    var tm = Math.round(total * 1000), bm = Math.round(barra * 1000);
    var ps = discos.map(function (d) { return Math.round(d * 1000); }).sort(function (a, b) { return b - a; });
    var ladoM = (tm - bm) / 2, g = ps.reduce(gcd, 0), max = ps[0];
    var n = Math.ceil((ladoM + max) / g), dp = [0], from = [0], i, k;
    for (i = 1; i <= n; i++) {
      dp[i] = Infinity; from[i] = 0;
      for (k = 0; k < ps.length; k++) {
        var j = i - ps[k] / g;
        if (j >= 0 && dp[j] + 1 < dp[i]) { dp[i] = dp[j] + 1; from[i] = ps[k]; }
      }
    }
    var abajo = -1, arriba = -1;
    for (i = 0; i <= n; i++) {
      if (dp[i] === Infinity) continue;
      if (i * g <= ladoM + 1e-9) abajo = i;
      else if (arriba < 0) arriba = i;
    }
    function arma(idx) {
      var c = {}, m = idx, lado = idx * g;
      while (m > 0) { var p = from[m]; c[p] = (c[p] || 0) + 1; m -= p / g; }
      var lista = Object.keys(c).map(Number).sort(function (a, b) { return b - a; })
        .map(function (p) { return { disco: p / 1000, n: c[p] }; });
      return { lado: lado / 1000, total: (bm + 2 * lado) / 1000, lista: lista, n: dp[idx] };
    }
    var a = abajo >= 0 ? arma(abajo) : null, b = arriba >= 0 ? arma(arriba) : null;
    var exacto = a && Math.abs(a.lado * 1000 - ladoM) < 1e-6 ? a : null;
    var mejor = exacto || (a && (!b || ladoM - a.lado * 1000 <= b.lado * 1000 - ladoM) ? a : b);
    var otra = exacto ? null : (mejor === a ? b : a);
    return { exacto: !!exacto, mejor: mejor, otra: otra, lado: ladoM / 1000 };
  }
  function calcDiscos(total, barra, discos, u) {
    if (total < barra) return { error: 'menor' };
    if (!discos.length) return { error: 'sindiscos' };
    var r = resuelveDiscos(total, barra, discos);
    r.total = total; r.barra = barra; r.u = u;
    return r;
  }
  function listaTxt(lista, u) {
    if (!lista.length) return 'ninguno';
    return lista.map(function (x) { return x.n + ' × ' + fmt(x.disco) + ' ' + u; }).join(' + ');
  }
  function htmlDiscos(r) {
    var u = r.u;
    if (r.error === 'menor') return '<p>El peso total no puede ser menor que el de la barra.</p>';
    if (r.error === 'sindiscos') return '<p>Marca al menos un disco de los que tienes.</p>';
    var m = r.mejor, s;
    if (r.total === r.barra) return '<p class="res-big"><strong>Solo la barra</strong> <span>' + txtConv(r.barra, u) + '</span></p><p>No hace falta ningún disco.</p>';
    s = r.exacto
      ? '<p class="res-big"><strong>' + listaTxt(m.lista, u) + '</strong> <span>por lado</span></p>' +
        '<p>Peso total: ' + txtConv(m.total, u) + ', con una barra de ' + txt(r.barra, u) + ' y ' + txt(m.lado * 2, u) + ' de discos. Pon los más pesados junto al tope de la barra.</p>'
      : '<p class="res-big"><strong>' + listaTxt(m.lista, u) + '</strong> <span>por lado</span></p>' +
        '<p>Con esos discos no se puede clavar ' + txt(r.total, u) + '. Lo más cercano es ' + txtConv(m.total, u) + ', con ' + txt(m.lado, u) + ' por lado.</p>';
    if (r.otra) s += '<p>La otra opción más cercana, ' + (r.otra.total < r.total ? 'por debajo' : 'por encima') + ', es ' + txtConv(r.otra.total, u) + ': ' + listaTxt(r.otra.lista, u) + ' por lado.</p>';
    if (m.n > 8) s += '<p>Son ' + m.n + ' discos por lado: comprueba que caben en la manga de tu barra.</p>';
    return s;
  }
  function htmlBarraOpciones(u, sel) {
    var h = '', b = DISCOS[u].barras, esOtro = sel === 'otro' || b.indexOf(+sel) < 0;
    b.forEach(function (v, i) {
      h += '<option value="' + v + '"' + (!esOtro && +sel === v ? ' selected' : '') + '>' + v + ' ' + u + (i === 0 ? ' (olímpica)' : '') + '</option>';
    });
    return h + '<option value="otro"' + (esOtro ? ' selected' : '') + '>Otro peso</option>';
  }
  function htmlDiscosCheck(u, marcados) {
    var h = '';
    DISCOS[u].todos.forEach(function (d) {
      var id = 'd-' + String(d).replace('.', '-');
      h += '<label class="chip" for="' + id + '"><input type="checkbox" id="' + id + '" name="disco" value="' + d + '"' + (marcados.indexOf(d) >= 0 ? ' checked' : '') + '><span>' + fmt(d) + ' ' + u + '</span></label>';
    });
    return h;
  }

  // ── Series semanales: tools/gen/30-algoritmo.md §4.2 (sim/generador.js, volumeTargets) ──
  var GRUPOS = [
    { id: 'pecho', n: 'Pecho', base: [8, 11, 13], grande: true },
    { id: 'espalda', n: 'Espalda', base: [9, 12, 14], grande: true },
    { id: 'hombro_lat', n: 'Hombro (deltoides lateral)', base: [5, 7, 8], grande: true },
    { id: 'hombro_post', n: 'Hombro posterior (deltoides posterior)', base: [7, 9, 11], grande: true },
    { id: 'biceps', n: 'Bíceps', base: [4, 6, 8], grande: false },
    { id: 'triceps', n: 'Tríceps', base: [4, 6, 8], grande: false },
    { id: 'abdomen', n: 'Abdomen', base: [3, 5, 6], grande: false },
    { id: 'cuads', n: 'Cuádriceps', base: [8, 11, 13], grande: true },
    { id: 'isquios', n: 'Isquiotibiales', base: [7, 10, 12], grande: true },
    { id: 'gluteos', n: 'Glúteos', base: [8, 12, 14], grande: true },
    { id: 'gemelos', n: 'Gemelos', base: [2, 4, 6], grande: false }
  ];
  var NIVELES = [['P', 'Principiante'], ['I', 'Intermedio'], ['A', 'Avanzado']];
  var OBJETIVOS = [
    { id: 'musculo', n: 'Ganar músculo', f: 1 },
    { id: 'fuerza', n: 'Ganar fuerza', f: 0.75 },
    { id: 'grasa', n: 'Perder grasa', f: 0.9 },
    { id: 'salud', n: 'Salud y forma', f: 0.65 },
    { id: 'aguante', n: 'Aguantar más', f: 0.85 }
  ];
  var TECHO = { P: 12, I: 18, A: 20 };
  function buscaGrupo(id) { for (var i = 0; i < GRUPOS.length; i++) if (GRUPOS[i].id === id) return GRUPOS[i]; return null; }
  function buscaObj(id) { for (var i = 0; i < OBJETIVOS.length; i++) if (OBJETIVOS[i].id === id) return OBJETIVOS[i]; return null; }
  function calcSeries(gid, nivel, oid) {
    var g = buscaGrupo(gid), o = buscaObj(oid), i = 'PIA'.indexOf(nivel);
    if (!g || !o || i < 0) return null;
    var base = g.base[i], bruto = base * o.f, v = bruto;
    if (g.grande) v = Math.max(4, v);
    var t = Math.round(v * 100) / 100, top = Math.max(t * 1.3, t + 2);
    return { g: g, o: o, nivel: nivel, base: base, bruto: r2(bruto), subeA4: g.grande && bruto < 4, obj: t, top: top, objR: Math.round(t), topR: Math.round(top), techo: TECHO[nivel] };
  }
  function nivelNombre(n) { return NIVELES[('PIA').indexOf(n)][1].toLowerCase(); }
  function htmlSeries(x) {
    var s = '<p class="res-big"><strong>' + x.objR + (x.objR === 1 ? ' serie' : ' series') + ' a la semana</strong> <span>de ' + x.g.n.toLowerCase() + ', y hasta ' + x.topR + ' si te sobra tiempo</span></p>' +
      '<p>Cuenta: ' + x.base + ' (base de ' + nivelNombre(x.nivel) + ') × ' + fmt(x.o.f) + ' (' + x.o.n.toLowerCase() + ') = ' + fmt(x.bruto) + (x.subeA4 ? ', que sube a 4 porque es un grupo grande' : '') + '. Lo alto del rango es el mayor de ' + fmt(x.obj) + ' × 1,3 = ' + fmt(x.obj * 1.3) + ' y ' + fmt(x.obj) + ' + 2 = ' + fmt(x.obj + 2) + ', o sea ' + fmt(x.top) + '.</p>' +
      '<p>Techo de referencia para un ' + nivelNombre(x.nivel) + ': ' + x.techo + ' series semanales por grupo.</p>';
    return s;
  }
  function htmlOpciones(lista, sel) {
    return lista.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
  }

  // ── Navegador ───────────────────────────────────────────────
  function init(doc) {
    var f = doc.querySelector('form[data-tool]');
    if (!f) return;
    var tool = f.getAttribute('data-tool'), out = doc.querySelector('[data-out]'), tab = doc.querySelector('[data-tabla]');
    function el(name) { return f.elements[name]; }
    function marca(input, bad) { if (!input) return; if (bad) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
    function aviso(msg, inputs) {
      out.innerHTML = '<p class="res-err">' + msg + '</p>';
      if (tab) tab.innerHTML = '';
      inputs.forEach(function (i) { marca(i, true); });
    }
    function limpia(inputs) { inputs.forEach(function (i) { marca(i, false); }); }

    function upd1rm() {
      var w = el('peso'), r = el('reps'), u = el('unidad').value, ins = [w, r];
      limpia(ins);
      if (!w.value.trim() || !r.value.trim()) return aviso('Escribe el peso y las repeticiones para calcular el 1RM.', []);
      var wn = parseNum(w.value), rn = parseNum(r.value);
      if (isNaN(wn) || wn <= 0) return aviso('El peso tiene que ser un número mayor que cero, por ejemplo 80 o 82,5.', [w]);
      if (wn > MAX_TOTAL[u]) return aviso('Ese peso es demasiado grande para estimarlo. Prueba con un valor menor.', [w]);
      if (isNaN(rn) || rn < 1 || rn !== Math.floor(rn)) return aviso('Las repeticiones tienen que ser un número entero de 1 en adelante, por ejemplo 8.', [r]);
      if (rn > 100) return aviso('Con más de 100 repeticiones la fórmula no tiene sentido. Prueba con un valor menor.', [r]);
      var x = calc1rm(wn, rn, u);
      out.innerHTML = html1rmResumen(x);
      tab.innerHTML = html1rmTabla(x);
    }

    function updDiscos() {
      var t = el('total'), b = el('barra'), bo = el('barra-otro'), u = el('unidad').value, ins = [t, bo];
      limpia(ins);
      doc.getElementById('barra-otro-campo').hidden = b.value !== 'otro';
      var barra = b.value === 'otro' ? parseNum(bo.value) : +b.value;
      if (!t.value.trim()) return aviso('Escribe el peso total que quieres montar.', []);
      var tn = parseNum(t.value);
      if (isNaN(tn) || tn <= 0) return aviso('El peso total tiene que ser un número mayor que cero, por ejemplo 100 o 102,5.', [t]);
      if (tn > MAX_TOTAL[u]) return aviso('Ese peso es demasiado grande. Prueba con un valor menor.', [t]);
      if (b.value === 'otro' && (!bo.value.trim() || isNaN(barra))) return aviso('Escribe lo que pesa la barra, por ejemplo 12,5.', [bo]);
      if (barra > tn) return aviso('El peso total no puede ser menor que el de la barra (' + txt(barra, u) + ').', [t]);
      var ds = [].slice.call(f.querySelectorAll('input[name=disco]:checked')).map(function (c) { return parseFloat(c.value); });
      if (!ds.length) return aviso('Marca al menos un disco de los que tienes.', []);
      out.innerHTML = htmlDiscos(calcDiscos(tn, barra, ds, u));
    }

    function updSeries() {
      var x = calcSeries(el('grupo').value, el('nivel').value, el('objetivo').value);
      out.innerHTML = x ? htmlSeries(x) : '<p class="res-err">Elige un grupo, un nivel y un objetivo.</p>';
    }

    var upd = tool === '1rm' ? upd1rm : tool === 'discos' ? updDiscos : updSeries;
    if (tool === 'discos') {
      var uAnt = el('unidad').value;
      f.addEventListener('change', function (e) {
        if (e.target.name !== 'unidad' || e.target.value === uAnt) return;
        var u = e.target.value, t = el('total'), tn = parseNum(t.value), barras = DISCOS[uAnt].barras, bi = barras.indexOf(+el('barra').value);
        if (!isNaN(tn)) t.value = fmt(u === 'lb' ? Math.round(tn * KG_LB) : Math.round(tn / KG_LB * 2) / 2);
        el('barra').innerHTML = htmlBarraOpciones(u, bi >= 0 ? DISCOS[u].barras[bi] : 'otro');
        doc.getElementById('discos-lista').innerHTML = htmlDiscosCheck(u, DISCOS[u].marcados);
        uAnt = u;
      });
    }
    f.addEventListener('input', upd);
    f.addEventListener('change', upd);
    f.addEventListener('submit', function (e) { e.preventDefault(); upd(); });
    f.hidden = false;
    var ns = doc.querySelector('[data-sin-js]'); if (ns) ns.hidden = true;
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(document); });
    else init(document);
  }

  return {
    parseNum: parseNum, fmt: fmt, conv: conv, txt: txt, txtConv: txtConv, e1rm: e1rm, redondea: redondea, repsAlPorcentaje: repsAlPorcentaje,
    PCTS: PCTS, calc1rm: calc1rm, html1rmResumen: html1rmResumen, html1rmTabla: html1rmTabla,
    DISCOS: DISCOS, resuelveDiscos: resuelveDiscos, calcDiscos: calcDiscos, htmlDiscos: htmlDiscos, htmlBarraOpciones: htmlBarraOpciones, htmlDiscosCheck: htmlDiscosCheck, listaTxt: listaTxt,
    GRUPOS: GRUPOS, NIVELES: NIVELES, OBJETIVOS: OBJETIVOS, TECHO: TECHO, calcSeries: calcSeries, htmlSeries: htmlSeries, htmlOpciones: htmlOpciones
  };
}));
