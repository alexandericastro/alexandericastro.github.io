/* Zero-dependency client-side MEAL Sample Size & SUS Psychometric Audit Engine
   100% local browser computation · 0 cookies · 0 network upload · ES / EN / PT */
(function () {
  var Z_MAP = { 90: 1.644854, 95: 1.959964, 98: 2.326348, 99: 2.575829 };
  var POW_MAP = { 80: 0.841621, 85: 1.036433, 90: 1.281552 };
  /* Exact two-tailed Student-t critical values (alpha = 0.05) for df = 1..30 */
  var T_CRIT = [
    0, 12.7062, 4.3027, 3.1824, 2.7764, 2.5706, 2.4469, 2.3646, 2.3060, 2.2622, 2.2281,
    2.2010, 2.1788, 2.1604, 2.1448, 2.1314, 2.1199, 2.1098, 2.1009, 2.0930, 2.0860,
    2.0796, 2.0739, 2.0687, 2.0639, 2.0595, 2.0555, 2.0518, 2.0484, 2.0452, 2.0423
  ];

  function getLang() {
    var l = document.documentElement.dataset.siteLang;
    return (l === 'en' || l === 'pt') ? l : 'es';
  }

  function tCrit95(df) {
    if (df <= 0) return 1.96;
    if (df <= 30) return T_CRIT[df];
    if (df <= 40) return 2.0423 - (df - 30) * (2.0423 - 2.0211) / 10;
    if (df <= 60) return 2.0211 - (df - 40) * (2.0211 - 2.0003) / 20;
    if (df <= 120) return 2.0003 - (df - 60) * (2.0003 - 1.9799) / 60;
    return 1.96;
  }

  /* Normal CDF (Abramowitz & Stegun 7.1.26) */
  function normalCDF(z) {
    var sign = z < 0 ? -1 : 1;
    var x = Math.abs(z) / Math.SQRT2;
    var t = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
    return 0.5 * (1 + sign * y);
  }

  function sauroGrade(score) {
    if (score >= 84.1) return 'A+';
    if (score >= 80.8) return 'A';
    if (score >= 78.9) return 'A−';
    if (score >= 77.2) return 'B+';
    if (score >= 74.1) return 'B';
    if (score >= 72.6) return 'B−';
    if (score >= 71.1) return 'C+';
    if (score >= 65.0) return 'C';
    if (score >= 62.7) return 'C−';
    if (score >= 51.7) return 'D';
    return 'F';
  }

  var STRINGS = {
    es: {
      inf: 'Infinita',
      censusWarn: 'Alerta de umbral censal: la muestra calculada cubre ≥ 70 % de N (o supera N). En programas MEAL o cohortes de este tamaño conviene evaluar un censo completo (como la cohorte censal UTN N = 277/285 = 97,2 %).',
      censusCap: 'Censo recomendado sobre N = ',
      noteSurvey: function (d) {
        var popTxt = d.isInf ? 'una población infinita o de tamaño desconocido' : ('una población finita de N = ' + d.N.toLocaleString('es-EC') + ' unidades');
        return 'Para ' + popTxt + ', con un nivel de confianza del ' + d.conf + ' % (Z = ' + d.z.toFixed(2) + '), margen de error e = ±' + d.ePct + ' % y proporción esperada p = ' + d.pPct + ' %, la fórmula de Cochran (1977) arroja n₀ = ' + Math.round(d.n0) + (d.isInf ? '' : (' y n_fpc = ' + Math.round(d.nfpc) + ' tras corrección por población finita')) + '. Al aplicar un efecto de diseño DEFF = ' + d.deff.toFixed(2) + ' (Kish, 1965) y prever una tasa de no respuesta del ' + d.nrPct + ' %, se requiere una muestra operativa final de n = ' + d.nFinal + ' casos efectivos a contactar' + (d.isInf ? '.' : (' (fracción muestral ' + d.frac.toFixed(1) + ' %).'));
      },
      noteAB: function (d) {
        return 'Para detectar un cambio entre p₁ = ' + d.p1Pct + ' % (línea base) y p₂ = ' + d.p2Pct + ' % (meta; Δ = ' + d.delta + ' pp) con confianza bilateral del ' + d.conf + ' %, potencia estadística del ' + d.pow + ' %, DEFF = ' + d.deff.toFixed(2) + ' y no respuesta del ' + d.nrPct + ' %, se requieren n = ' + d.nGroup + ' participantes por grupo (N total = ' + d.nTotal + ' entre ambos grupos).';
      },
      samePropErr: 'p₁ y p₂ deben ser distintos para calcular potencia.',
      adj: ['Peor imaginable', 'Deficiente', 'OK / Mejorable', 'Bueno', 'Excelente', 'Mejor imaginable'],
      acc: ['No aceptable (< 50)', 'Marginal (50–69,9)', 'Aceptable (≥ 70)'],
      slNone: '0 alertas de respuesta plana',
      slSome: function (k) { return k + ' caso(s) con respuesta plana (straight-lining)'; },
      alphaLow: 'baja (< 0,70)', alphaOk: 'aceptable (0,70–0,79)', alphaGood: 'buena (≥ 0,80)', alphaNA: 'requiere n ≥ 3',
      validRows: function (v, inv, sl) { return v + ' filas válidas' + (inv ? (' · ' + inv + ' ignoradas') : '') + ' · ' + sl + ' straight-lining'; },
      susItems: [
        '1. Creo que usaría este sistema con frecuencia.',
        '2. Encontré el sistema innecesariamente complejo.',
        '3. Pensé que el sistema era fácil de usar.',
        '4. Creo que necesitaría ayuda técnica para usar el sistema.',
        '5. Las funciones del sistema estaban bien integradas.',
        '6. Pensé que había demasiada inconsistencia en el sistema.',
        '7. Imagino que la mayoría aprendería a usar esto rápido.',
        '8. Encontré el sistema muy incómodo de usar.',
        '9. Me sentí muy seguro usando el sistema.',
        '10. Necesité aprender muchas cosas antes de poder usarlo.'
      ],
      frictionTag: 'Mayor fricción',
      susReport: function (r) {
        return 'Diagnóstico SUS (n = ' + r.n + (r.excludedSL ? ', excluidos ' + r.excludedSL + ' casos straight-lining' : '') + '): Media = ' + r.mean.toFixed(1) + '/100 (IC 95 % [' + r.ciLo.toFixed(1) + ', ' + r.ciHi.toFixed(1) + ']; Mediana = ' + r.median.toFixed(1) + ', DE = ' + r.sd.toFixed(1) + ') · Grado Sauro-Lewis: ' + r.grade + ' (Percentil ~' + r.pct + ', ' + r.adj + ', ' + r.acc + '). Subescalas: Usabilidad = ' + r.usab.toFixed(1) + ', Learnability = ' + r.learn.toFixed(1) + '. Consistencia interna: α de Cronbach = ' + (r.alpha !== null ? r.alpha.toFixed(3) : 'N/A') + '. Ítems críticos: #' + r.worst[0] + ' y #' + r.worst[1] + '.';
      },
      addedRow: 'Participante añadido al lote SUS',
      noData: 'Ingresa al menos 1 fila válida con 10 valores entre 1 y 5.'
    },
    en: {
      inf: 'Infinite',
      censusWarn: 'Census threshold alert: required sample covers ≥ 70% of N (or exceeds N). For MEAL cohorts of this size, consider running a full census (as in the UTN census cohort N = 277/285 = 97.2%).',
      censusCap: 'Full census recommended over N = ',
      noteSurvey: function (d) {
        var popTxt = d.isInf ? 'an infinite or unknown target population' : ('a finite population of N = ' + d.N.toLocaleString('en-US') + ' units');
        return 'For ' + popTxt + ', at ' + d.conf + '% confidence (Z = ' + d.z.toFixed(2) + '), ±' + d.ePct + '% margin of error, and expected proportion p = ' + d.pPct + '%, Cochran\'s (1977) formula yields n₀ = ' + Math.round(d.n0) + (d.isInf ? '' : (' and n_fpc = ' + Math.round(d.nfpc) + ' after finite population correction')) + '. Applying a design effect DEFF = ' + d.deff.toFixed(2) + ' (Kish, 1965) and ' + d.nrPct + '% expected non-response yields a final operational target of n = ' + d.nFinal + ' contacts' + (d.isInf ? '.' : (' (' + d.frac.toFixed(1) + '% sampling fraction).'));
      },
      noteAB: function (d) {
        return 'To detect a shift from p₁ = ' + d.p1Pct + '% (baseline) to p₂ = ' + d.p2Pct + '% (target; Δ = ' + d.delta + ' pp) with two-sided ' + d.conf + '% confidence, ' + d.pow + '% statistical power, DEFF = ' + d.deff.toFixed(2) + ', and ' + d.nrPct + '% attrition, you need n = ' + d.nGroup + ' participants per arm (total N = ' + d.nTotal + ').';
      },
      samePropErr: 'p₁ and p₂ must differ to compute statistical power.',
      adj: ['Worst imaginable', 'Poor', 'OK', 'Good', 'Excellent', 'Best imaginable'],
      acc: ['Not acceptable (< 50)', 'Marginal (50–69.9)', 'Acceptable (≥ 70)'],
      slNone: '0 straight-lining alerts',
      slSome: function (k) { return k + ' straight-lining respondent(s) flagged'; },
      alphaLow: 'low (< 0.70)', alphaOk: 'acceptable (0.70–0.79)', alphaGood: 'good (≥ 0.80)', alphaNA: 'needs n ≥ 3',
      validRows: function (v, inv, sl) { return v + ' valid rows' + (inv ? (' · ' + inv + ' skipped') : '') + ' · ' + sl + ' straight-lining'; },
      susItems: [
        '1. I think that I would like to use this system frequently.',
        '2. I found the system unnecessarily complex.',
        '3. I thought the system was easy to use.',
        '4. I think that I would need technical support to use this system.',
        '5. I found the various functions in this system well integrated.',
        '6. I thought there was too much inconsistency in this system.',
        '7. I imagine most people would learn to use this very quickly.',
        '8. I found the system very cumbersome to use.',
        '9. I felt very confident using the system.',
        '10. I needed to learn a lot of things before getting going.'
      ],
      frictionTag: 'Top friction',
      susReport: function (r) {
        return 'SUS Diagnostic (n = ' + r.n + (r.excludedSL ? ', excluded ' + r.excludedSL + ' straight-lining' : '') + '): Mean = ' + r.mean.toFixed(1) + '/100 (95% CI [' + r.ciLo.toFixed(1) + ', ' + r.ciHi.toFixed(1) + ']; Median = ' + r.median.toFixed(1) + ', SD = ' + r.sd.toFixed(1) + ') · Sauro-Lewis Grade: ' + r.grade + ' (~' + r.pct + 'th percentile, ' + r.adj + ', ' + r.acc + '). Subscores: Usability = ' + r.usab.toFixed(1) + ', Learnability = ' + r.learn.toFixed(1) + '. Reliability: Cronbach\'s α = ' + (r.alpha !== null ? r.alpha.toFixed(3) : 'N/A') + '. Highest-friction items: #' + r.worst[0] + ' & #' + r.worst[1] + '.';
      },
      addedRow: 'Response added to SUS batch',
      noData: 'Enter at least 1 valid row with 10 integer scores (1–5).'
    },
    pt: {
      inf: 'Infinita',
      censusWarn: 'Alerta de limiar censitário: a amostra cobre ≥ 70% de N (ou excede N). Em coortes MEAL deste porte, considere realizar um censo completo (como a coorte UTN N = 277/285 = 97,2%).',
      censusCap: 'Censo recomendado sobre N = ',
      noteSurvey: function (d) {
        var popTxt = d.isInf ? 'uma população infinita ou desconhecida' : ('uma população finita de N = ' + d.N.toLocaleString('pt-BR') + ' unidades');
        return 'Para ' + popTxt + ', com confiança de ' + d.conf + '% (Z = ' + d.z.toFixed(2) + '), margem de erro e = ±' + d.ePct + '% e proporção esperada p = ' + d.pPct + '%, a fórmula de Cochran (1977) resulta em n₀ = ' + Math.round(d.n0) + (d.isInf ? '' : (' e n_fpc = ' + Math.round(d.nfpc) + ' após correção finita')) + '. Aplicando efeito de desenho DEFF = ' + d.deff.toFixed(2) + ' (Kish, 1965) e não resposta de ' + d.nrPct + '%, a amostra operacional final é n = ' + d.nFinal + ' contatos' + (d.isInf ? '.' : (' (fração amostral ' + d.frac.toFixed(1) + '%).'));
      },
      noteAB: function (d) {
        return 'Para detectar mudança entre p₁ = ' + d.p1Pct + '% (linha de base) e p₂ = ' + d.p2Pct + '% (meta; Δ = ' + d.delta + ' pp) com confiança bilateral de ' + d.conf + '%, poder estatístico de ' + d.pow + '%, DEFF = ' + d.deff.toFixed(2) + ' e não resposta de ' + d.nrPct + '%, são necessários n = ' + d.nGroup + ' participantes por grupo (N total = ' + d.nTotal + ').';
      },
      samePropErr: 'p₁ e p₂ devem ser diferentes para calcular o poder estatístico.',
      adj: ['Pior imaginável', 'Deficiente', 'OK / Razoável', 'Bom', 'Excelente', 'Melhor imaginável'],
      acc: ['Inaceitável (< 50)', 'Marginal (50–69,9)', 'Aceitável (≥ 70)'],
      slNone: '0 alertas de resposta plana',
      slSome: function (k) { return k + ' caso(s) com resposta plana (straight-lining)'; },
      alphaLow: 'baixa (< 0,70)', alphaOk: 'aceitável (0,70–0,79)', alphaGood: 'boa (≥ 0,80)', alphaNA: 'requer n ≥ 3',
      validRows: function (v, inv, sl) { return v + ' linhas válidas' + (inv ? (' · ' + inv + ' ignoradas') : '') + ' · ' + sl + ' straight-lining'; },
      susItems: [
        '1. Eu usaria este sistema com frequência.',
        '2. Achei o sistema desnecessariamente complexo.',
        '3. Achei o sistema fácil de usar.',
        '4. Precisaria de suporte técnico para usar este sistema.',
        '5. As funções do sistema estavam bem integradas.',
        '6. Achei que havia muita inconsistência no sistema.',
        '7. Imagino que a maioria aprenderia a usar rapidamente.',
        '8. Achei o sistema muito incômodo de usar.',
        '9. Senti-me muito confiante usando o sistema.',
        '10. Precisei aprender muitas coisas antes de começar.'
      ],
      frictionTag: 'Maior fricção',
      susReport: function (r) {
        return 'Diagnóstico SUS (n = ' + r.n + (r.excludedSL ? ', excluídos ' + r.excludedSL + ' casos straight-lining' : '') + '): Média = ' + r.mean.toFixed(1) + '/100 (IC 95% [' + r.ciLo.toFixed(1) + ', ' + r.ciHi.toFixed(1) + ']; Mediana = ' + r.median.toFixed(1) + ', DP = ' + r.sd.toFixed(1) + ') · Grau Sauro-Lewis: ' + r.grade + ' (Percentil ~' + r.pct + ', ' + r.adj + ', ' + r.acc + '). Subescalas: Usabilidade = ' + r.usab.toFixed(1) + ', Aprendizagem = ' + r.learn.toFixed(1) + '. Consistência interna: α de Cronbach = ' + (r.alpha !== null ? r.alpha.toFixed(3) : 'N/A') + '. Itens críticos: #' + r.worst[0] + ' e #' + r.worst[1] + '.';
      },
      addedRow: 'Participante adicionado ao lote SUS',
      noData: 'Insira ao menos 1 linha válida com 10 valores entre 1 e 5.'
    }
  };

  function S() { return STRINGS[getLang()] || STRINGS.es; }

  /* ================= TOOL 1: MEAL SAMPLE SIZE ================= */
  var mealMode = 'survey';
  var lastMealData = null;

  function calcSurveyParams(N, isInf, conf, ePct, pPct, deff, nrPct) {
    var z = Z_MAP[conf] || 1.959964;
    var p = Math.min(0.99, Math.max(0.01, pPct / 100));
    var e = Math.min(0.25, Math.max(0.005, ePct / 100));
    var nr = Math.min(0.45, Math.max(0, nrPct / 100));
    var d = Math.min(3.0, Math.max(1.0, deff));
    var n0 = (z * z * p * (1 - p)) / (e * e);
    var nfpc = isInf ? n0 : (n0 / (1 + (n0 - 1) / Math.max(2, N)));
    var ndeff = nfpc * d;
    var nFinal = Math.ceil(ndeff / (1 - nr));
    var frac = isInf ? 0 : Math.min(100, (nFinal / Math.max(1, N)) * 100);
    var warn = !isInf && (ndeff >= 0.70 * N || nFinal >= N);
    return { N: N, isInf: isInf, conf: conf, z: z, ePct: ePct, pPct: pPct, deff: d, nrPct: nrPct, n0: n0, nfpc: nfpc, ndeff: ndeff, nFinal: nFinal, frac: frac, warn: warn };
  }

  function renderSensitivitySVG(d) {
    var svg = document.getElementById('meal-curve-svg');
    if (!svg) return;
    var errs = [2, 3, 4, 5, 6, 7, 8, 10];
    var pts = errs.map(function (ep) {
      return { e: ep, n: calcSurveyParams(d.N, d.isInf, d.conf, ep, d.pPct, d.deff, d.nrPct).nFinal };
    });
    var maxN = Math.max.apply(null, pts.map(function (pt) { return pt.n; })) || 100;
    var W = 320, H = 104, padL = 34, padR = 14, padT = 12, padB = 22;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var coords = pts.map(function (pt, idx) {
      var x = padL + (idx / (pts.length - 1)) * plotW;
      var y = padT + (1 - pt.n / maxN) * plotH;
      return { x: x, y: y, e: pt.e, n: pt.n };
    });
    var poly = coords.map(function (c) { return c.x.toFixed(1) + ',' + c.y.toFixed(1); }).join(' ');
    var curX = padL + ((Math.min(10, Math.max(2, d.ePct)) - 2) / 8) * plotW;
    var curY = padT + (1 - Math.min(1, d.nFinal / maxN)) * plotH;
    svg.innerHTML =
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border-strong)" stroke-width="1"/>' +
      '<polyline fill="none" stroke="var(--accent)" stroke-width="2" points="' + poly + '"/>' +
      coords.map(function (c) {
        return '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="2.5" fill="var(--accent)"/>' +
               '<text x="' + c.x.toFixed(1) + '" y="' + (H - 5) + '" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="9" fill="var(--text-muted)">±' + c.e + '%</text>';
      }).join('') +
      '<circle cx="' + curX.toFixed(1) + '" cy="' + curY.toFixed(1) + '" r="5" fill="var(--accent-data)" stroke="var(--bg-card)" stroke-width="2"/>' +
      '<text x="' + (padL - 4) + '" y="' + (padT + 6) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="9" fill="var(--text-muted)">' + maxN + '</text>' +
      '<text x="' + (padL - 4) + '" y="' + (padT + plotH) + '" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="9" fill="var(--text-muted)">0</text>';
  }

  function renderStrata(targetN) {
    var tbody = document.getElementById('strata-body');
    if (!tbody) return;
    var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
    var pops = rows.map(function (tr) {
      var inp = tr.querySelector('.strata-pop');
      return Math.max(0, Number(inp ? inp.value : 0) || 0);
    });
    var sumPop = pops.reduce(function (a, b) { return a + b; }, 0);
    var totalEl = document.getElementById('strata-tot-pop');
    var sumQuotaEl = document.getElementById('strata-tot-n');
    if (totalEl) totalEl.textContent = sumPop.toLocaleString();
    if (sumPop <= 0 || targetN <= 0) {
      rows.forEach(function (tr) {
        var pctC = tr.querySelector('.strata-pct');
        var qC = tr.querySelector('.strata-quota');
        if (pctC) pctC.textContent = '0%';
        if (qC) qC.textContent = '0';
      });
      if (sumQuotaEl) sumQuotaEl.textContent = '0';
      return;
    }
    /* Hamilton Largest Remainder Method */
    var items = pops.map(function (p, i) {
      var exact = targetN * (p / sumPop);
      var fl = Math.floor(exact);
      return { i: i, pct: (p / sumPop) * 100, fl: fl, rem: exact - fl };
    });
    var remNeeded = targetN - items.reduce(function (a, x) { return a + x.fl; }, 0);
    var order = items.slice().sort(function (a, b) { return b.rem - a.rem; });
    for (var k = 0; k < remNeeded && k < order.length; k++) order[k].fl += 1;
    items.forEach(function (it) {
      var tr = rows[it.i];
      var pctC = tr.querySelector('.strata-pct');
      var qC = tr.querySelector('.strata-quota');
      if (pctC) pctC.textContent = it.pct.toFixed(1) + '%';
      if (qC) qC.textContent = String(it.fl);
    });
    if (sumQuotaEl) sumQuotaEl.textContent = String(targetN);
  }

  function updateMeal() {
    var N = Math.max(2, Number(document.getElementById('m-pop').value) || 610);
    var isInf = document.getElementById('m-inf').checked;
    var conf = Number(document.getElementById('m-conf').value) || 95;
    var ePct = Math.min(25, Math.max(0.5, Number(document.getElementById('m-err').value) || 5));
    var pPct = Math.min(99, Math.max(1, Number(document.getElementById('m-prop').value) || 50));
    var deff = Math.min(3.0, Math.max(1.0, Number(document.getElementById('m-deff').value) || 1.0));
    var nrPct = Math.min(45, Math.max(0, Number(document.getElementById('m-nr').value) || 10));

    document.getElementById('m-pop').disabled = isInf;
    var warnBox = document.getElementById('meal-census-warn');
    var noteEl = document.getElementById('meal-note-txt');

    if (mealMode === 'survey') {
      var d = calcSurveyParams(N, isInf, conf, ePct, pPct, deff, nrPct);
      lastMealData = { mode: 'survey', d: d };
      document.getElementById('meal-res-main').textContent = d.nFinal.toLocaleString();
      document.getElementById('meal-step-n0').textContent = Math.round(d.n0).toLocaleString();
      document.getElementById('meal-step-fpc').textContent = d.isInf ? S().inf : Math.round(d.nfpc).toLocaleString();
      document.getElementById('meal-step-deff').textContent = Math.round(d.ndeff).toLocaleString();
      document.getElementById('meal-step-frac').textContent = d.isInf ? '—' : (d.frac.toFixed(1) + '%');
      warnBox.classList.toggle('hidden', !d.warn);
      if (d.warn) warnBox.textContent = S().censusWarn;
      noteEl.textContent = S().noteSurvey(d);
      document.getElementById('meal-curve-wrap').classList.remove('hidden');
      renderSensitivitySVG(d);
      renderStrata(d.nFinal);
    } else {
      var p1Pct = Math.min(99, Math.max(1, Number(document.getElementById('m-p1').value) || 30));
      var p2Pct = Math.min(99, Math.max(1, Number(document.getElementById('m-p2').value) || 45));
      var pow = Number(document.getElementById('m-pow').value) || 80;
      var zA = Z_MAP[conf] || 1.959964;
      var zB = POW_MAP[pow] || 0.841621;
      var p1 = p1Pct / 100, p2 = p2Pct / 100;
      var nr = nrPct / 100;
      if (Math.abs(p2 - p1) < 0.005) {
        document.getElementById('meal-res-main').textContent = '—';
        noteEl.textContent = S().samePropErr;
        warnBox.classList.add('hidden');
        return;
      }
      var pbar = (p1 + p2) / 2;
      var num = Math.pow(zA * Math.sqrt(2 * pbar * (1 - pbar)) + zB * Math.sqrt(p1 * (1 - p1) + p2 * (1 - p2)), 2);
      var nRaw = num / Math.pow(p2 - p1, 2);
      var nGroup = Math.ceil((nRaw * deff) / (1 - nr));
      var nTotal = nGroup * 2;
      var delta = Math.abs(p2Pct - p1Pct).toFixed(1);
      var dAB = { p1Pct: p1Pct, p2Pct: p2Pct, delta: delta, conf: conf, pow: pow, deff: deff, nrPct: nrPct, nRaw: nRaw, nGroup: nGroup, nTotal: nTotal };
      lastMealData = { mode: 'ab', d: dAB };
      document.getElementById('meal-res-main').textContent = nTotal.toLocaleString();
      document.getElementById('meal-step-n0').textContent = Math.ceil(nRaw).toLocaleString();
      document.getElementById('meal-step-fpc').textContent = nGroup.toLocaleString();
      document.getElementById('meal-step-deff').textContent = nTotal.toLocaleString();
      document.getElementById('meal-step-frac').textContent = 'Δ ' + delta + ' pp';
      warnBox.classList.add('hidden');
      noteEl.textContent = S().noteAB(dAB);
      document.getElementById('meal-curve-wrap').classList.add('hidden');
      renderStrata(nTotal);
    }
  }

  function exportMealCsv() {
    if (!lastMealData) return;
    var lines = ['parameter,value'];
    var d = lastMealData.d;
    Object.keys(d).forEach(function (k) { lines.push(k + ',' + d[k]); });
    var tbody = document.getElementById('strata-body');
    if (tbody) {
      lines.push('', 'stratum,population_Nh,weight_pct,quota_nh');
      tbody.querySelectorAll('tr').forEach(function (tr) {
        var name = (tr.querySelector('.strata-name').value || '').replace(/,/g, ';');
        var pop = tr.querySelector('.strata-pop').value || '0';
        var pct = tr.querySelector('.strata-pct').textContent;
        var q = tr.querySelector('.strata-quota').textContent;
        lines.push([name, pop, pct, q].join(','));
      });
    }
    triggerDownload(lines.join('\n'), 'meal_sample_size_plan.csv', 'text/csv;charset=utf-8');
  }

  function copyMealShareUrl() {
    var p = new URLSearchParams();
    p.set('tool', 'muestra');
    p.set('mode', mealMode);
    p.set('N', document.getElementById('m-pop').value);
    if (document.getElementById('m-inf').checked) p.set('inf', '1');
    p.set('conf', document.getElementById('m-conf').value);
    p.set('e', document.getElementById('m-err').value);
    p.set('p', document.getElementById('m-prop').value);
    p.set('deff', document.getElementById('m-deff').value);
    p.set('nr', document.getElementById('m-nr').value);
    if (mealMode === 'ab') {
      p.set('p1', document.getElementById('m-p1').value);
      p.set('p2', document.getElementById('m-p2').value);
      p.set('pow', document.getElementById('m-pow').value);
    }
    var url = window.location.origin + window.location.pathname + '?' + p.toString() + '#muestra-meal';
    copyPlain(url);
  }

  /* ================= TOOL 2: SUS + PSYCHOMETRIC AUDIT ================= */
  var DEMO_SUS = [
    '5,2,4,2,4,2,5,2,4,2',
    '4,2,5,1,4,2,4,1,5,2',
    '5,1,5,2,5,1,5,1,4,1',
    '4,3,4,2,4,2,4,2,4,2',
    '3,2,4,3,3,2,4,3,3,3',
    '5,2,4,1,5,2,4,2,5,2',
    '4,2,4,2,4,3,5,2,4,2',
    '4,1,5,2,4,2,4,2,4,1',
    '3,3,3,3,3,3,3,3,3,3', /* Straight-lining case */
    '5,2,5,2,4,2,5,1,5,2',
    '4,2,4,3,3,2,4,2,4,3',
    '4,2,5,2,4,2,5,2,4,2'
  ].join('\n');

  var lastSusResult = null;

  function parseSusBatch(raw) {
    var lines = (raw || '').split(/\r?\n/);
    var valid = [];
    var invalid = 0;
    lines.forEach(function (ln) {
      var clean = ln.trim();
      if (!clean) return;
      var parts = clean.split(/[\s,;|\t]+/).filter(Boolean);
      /* Allow optional leading participant ID token */
      if (parts.length === 11 && isNaN(Number(parts[0]))) parts = parts.slice(1);
      if (parts.length !== 10) { invalid++; return; }
      var nums = parts.map(Number);
      var ok = nums.every(function (v) { return Number.isInteger(v) && v >= 1 && v <= 5; });
      if (!ok) { invalid++; return; }
      var sl = nums.every(function (v) { return v === nums[0]; });
      valid.push({ raw: nums, straight: sl });
    });
    return { valid: valid, invalid: invalid };
  }

  function varianceSample(arr) {
    var n = arr.length;
    if (n < 2) return 0;
    var mean = arr.reduce(function (a, b) { return a + b; }, 0) / n;
    return arr.reduce(function (a, x) { return a + (x - mean) * (x - mean); }, 0) / (n - 1);
  }

  function quantile(sorted, q) {
    var pos = (sorted.length - 1) * q;
    var base = Math.floor(pos);
    var rest = pos - base;
    return sorted[base + 1] !== undefined ? sorted[base] + rest * (sorted[base + 1] - sorted[base]) : sorted[base];
  }

  function renderSusGauge(r) {
    var svg = document.getElementById('sus-gauge-svg');
    if (!svg) return;
    var W = 360, H = 64, pad = 16, barW = W - pad * 2;
    var x = function (v) { return pad + (Math.min(100, Math.max(0, v)) / 100) * barW; };
    svg.innerHTML =
      '<rect x="' + pad + '" y="22" width="' + barW + '" height="14" rx="4" fill="var(--bg-subtle)"/>' +
      '<rect x="' + pad + '" y="22" width="' + (x(r.mean) - pad).toFixed(1) + '" height="14" rx="4" fill="var(--accent)"/>' +
      '<line x1="' + x(68).toFixed(1) + '" y1="16" x2="' + x(68).toFixed(1) + '" y2="42" stroke="var(--text-muted)" stroke-width="1.5" stroke-dasharray="3,2"/>' +
      '<line x1="' + x(80.3).toFixed(1) + '" y1="16" x2="' + x(80.3).toFixed(1) + '" y2="42" stroke="var(--accent-data)" stroke-width="1.5" stroke-dasharray="3,2"/>' +
      '<line x1="' + x(r.ciLo).toFixed(1) + '" y1="29" x2="' + x(r.ciHi).toFixed(1) + '" y2="29" stroke="var(--text-primary)" stroke-width="2.5"/>' +
      '<circle cx="' + x(r.mean).toFixed(1) + '" cy="29" r="5" fill="var(--bg-card)" stroke="var(--text-primary)" stroke-width="2.5"/>' +
      '<text x="' + x(68).toFixed(1) + '" y="56" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="9" fill="var(--text-muted)">68 (Ref)</text>' +
      '<text x="' + x(80.3).toFixed(1) + '" y="56" text-anchor="middle" font-family="IBM Plex Mono,monospace" font-size="9" fill="var(--accent-data)">80.3 (A)</text>' +
      '<text x="' + pad + '" y="13" font-family="IBM Plex Mono,monospace" font-size="9" fill="var(--text-muted)">0</text>' +
      '<text x="' + (W - pad) + '" y="13" text-anchor="end" font-family="IBM Plex Mono,monospace" font-size="9" fill="var(--text-muted)">100</text>';
  }

  function updateSus() {
    var ta = document.getElementById('sus-input');
    if (!ta) return;
    var parsed = parseSusBatch(ta.value);
    var totalSL = parsed.valid.filter(function (r) { return r.straight; }).length;
    var exclCheck = document.getElementById('sus-excl-sl');
    var excludeSL = exclCheck && exclCheck.checked;
    var active = excludeSL ? parsed.valid.filter(function (r) { return !r.straight; }) : parsed.valid;

    var statusEl = document.getElementById('sus-parse-status');
    if (statusEl) statusEl.textContent = S().validRows(parsed.valid.length, parsed.invalid, totalSL);

    if (!active.length) {
      lastSusResult = null;
      document.getElementById('sus-res-mean').textContent = '—';
      document.getElementById('sus-res-grade').textContent = '—';
      document.getElementById('sus-res-sub').textContent = '—';
      document.getElementById('sus-res-alpha').textContent = '—';
      document.getElementById('sus-report-txt').textContent = S().noData;
      return;
    }

    var alignedRows = active.map(function (row) {
      return row.raw.map(function (v, idx) { return (idx % 2 === 0) ? (v - 1) : (5 - v); });
    });
    var scores = alignedRows.map(function (c) { return 2.5 * c.reduce(function (a, b) { return a + b; }, 0); });
    var usabs = alignedRows.map(function (c) {
      return 3.125 * (c[0] + c[1] + c[2] + c[4] + c[5] + c[6] + c[7] + c[8]);
    });
    var learns = alignedRows.map(function (c) { return 12.5 * (c[3] + c[9]); });

    var n = scores.length;
    var mean = scores.reduce(function (a, b) { return a + b; }, 0) / n;
    var sd = n > 1 ? Math.sqrt(varianceSample(scores)) : 0;
    var se = n > 1 ? (sd / Math.sqrt(n)) : 0;
    var tc = tCrit95(n - 1);
    var ciLo = Math.max(0, mean - tc * se);
    var ciHi = Math.min(100, mean + tc * se);
    var sorted = scores.slice().sort(function (a, b) { return a - b; });
    var median = quantile(sorted, 0.5);
    var iqr = quantile(sorted, 0.75) - quantile(sorted, 0.25);
    var usab = usabs.reduce(function (a, b) { return a + b; }, 0) / n;
    var learn = learns.reduce(function (a, b) { return a + b; }, 0) / n;
    var grade = sauroGrade(mean);
    var pct = Math.round(normalCDF((mean - 68) / 12.5) * 100);

    var adjIdx = mean < 25 ? 0 : (mean < 39 ? 1 : (mean < 52 ? 2 : (mean < 73 ? 3 : (mean < 85 ? 4 : 5))));
    var accIdx = mean < 50 ? 0 : (mean < 70 ? 1 : 2);

    /* Cronbach's alpha on 10 aligned items */
    var alpha = null;
    if (n >= 3) {
      var totals = alignedRows.map(function (c) { return c.reduce(function (a, b) { return a + b; }, 0); });
      var varTotal = varianceSample(totals);
      if (varTotal > 0) {
        var sumItemVar = 0;
        for (var i = 0; i < 10; i++) {
          sumItemVar += varianceSample(alignedRows.map(function (c) { return c[i]; }));
        }
        alpha = (10 / 9) * (1 - sumItemVar / varTotal);
      }
    }

    /* Per-item mean aligned score (0..4) -> highlight 2 lowest */
    var itemStats = [];
    for (var j = 0; j < 10; j++) {
      var vals = alignedRows.map(function (c) { return c[j]; });
      var im = vals.reduce(function (a, b) { return a + b; }, 0) / n;
      var rawM = active.reduce(function (a, r) { return a + r.raw[j]; }, 0) / n;
      itemStats.push({ num: j + 1, rawMean: rawM, alignedMean: im, pctScore: (im / 4) * 100 });
    }
    var worstOrder = itemStats.slice().sort(function (a, b) { return a.alignedMean - b.alignedMean; });
    var worstIds = [worstOrder[0].num, worstOrder[1].num];

    var res = {
      n: n, excludedSL: excludeSL ? totalSL : 0, totalSL: totalSL,
      mean: mean, sd: sd, ciLo: ciLo, ciHi: ciHi, median: median, iqr: iqr,
      usab: usab, learn: learn, grade: grade, pct: pct,
      adj: S().adj[adjIdx], acc: S().acc[accIdx], alpha: alpha,
      itemStats: itemStats, worst: worstIds, scores: scores,
      nextSprintN: sd > 0 ? Math.max(5, Math.ceil(Math.pow((1.96 * sd) / 5, 2))) : 10
    };
    lastSusResult = res;

    document.getElementById('sus-res-mean').textContent = mean.toFixed(1) + ' / 100';
    document.getElementById('sus-res-ci').textContent = 'IC 95%: [' + ciLo.toFixed(1) + ', ' + ciHi.toFixed(1) + '] · Mediana ' + median.toFixed(1) + ' (IQR ' + iqr.toFixed(1) + ')';
    document.getElementById('sus-res-grade').textContent = grade + ' · P' + pct;
    document.getElementById('sus-res-adj').textContent = res.adj + ' · ' + res.acc;
    document.getElementById('sus-res-sub').textContent = usab.toFixed(1) + ' / ' + learn.toFixed(1);
    var alphaLbl = alpha === null ? S().alphaNA : (alpha < 0.7 ? S().alphaLow : (alpha < 0.8 ? S().alphaOk : S().alphaGood));
    document.getElementById('sus-res-alpha').textContent = (alpha !== null ? 'α = ' + alpha.toFixed(3) : 'α = N/A');
    document.getElementById('sus-res-qa').textContent = alphaLbl + ' · ' + (totalSL ? S().slSome(totalSL) : S().slNone);
    document.getElementById('sus-report-txt').textContent = S().susReport(res);
    renderSusGauge(res);

    var tbody = document.getElementById('sus-items-body');
    if (tbody) {
      var labels = S().susItems;
      tbody.innerHTML = itemStats.map(function (it, idx) {
        var isWorst = worstIds.indexOf(it.num) !== -1;
        return '<tr' + (isWorst ? ' class="emphasis"' : '') + '>' +
          '<td>' + labels[idx] + (isWorst ? ' <span class="mono-tag">· ' + S().frictionTag + '</span>' : '') + '</td>' +
          '<td class="num">' + it.rawMean.toFixed(2) + '</td>' +
          '<td class="num">' + it.alignedMean.toFixed(2) + ' / 4</td>' +
          '<td class="num">' + it.pctScore.toFixed(0) + '%</td></tr>';
      }).join('');
    }
  }

  function renderSingleSusForm() {
    var box = document.getElementById('sus-single-items');
    if (!box) return;
    var labels = S().susItems;
    var existing = Array.prototype.slice.call(box.querySelectorAll('input[type="range"]')).map(function (el) { return el.value; });
    box.innerHTML = labels.map(function (lbl, idx) {
      var val = existing[idx] || (idx % 2 === 0 ? '4' : '2');
      return '<div class="sus-item-row"><label for="sus-q-' + idx + '">' + lbl + '</label>' +
        '<div class="sus-range-wrap"><input type="range" id="sus-q-' + idx + '" min="1" max="5" step="1" value="' + val + '" /><span class="mono sus-q-val">' + val + '</span></div></div>';
    }).join('');
    box.querySelectorAll('input[type="range"]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        inp.nextElementSibling.textContent = inp.value;
        updateSingleSusScore();
      });
    });
    updateSingleSusScore();
  }

  function updateSingleSusScore() {
    var inputs = Array.prototype.slice.call(document.querySelectorAll('#sus-single-items input[type="range"]'));
    if (inputs.length !== 10) return;
    var vals = inputs.map(function (i) { return Number(i.value); });
    var aligned = vals.map(function (v, idx) { return (idx % 2 === 0) ? (v - 1) : (5 - v); });
    var score = 2.5 * aligned.reduce(function (a, b) { return a + b; }, 0);
    var usab = 3.125 * (aligned[0] + aligned[1] + aligned[2] + aligned[4] + aligned[5] + aligned[6] + aligned[7] + aligned[8]);
    var learn = 12.5 * (aligned[3] + aligned[9]);
    var el = document.getElementById('sus-single-live');
    if (el) el.textContent = 'SUS = ' + score.toFixed(1) + ' / 100 (' + sauroGrade(score) + ') · Usabilidad ' + usab.toFixed(1) + ' · Learnability ' + learn.toFixed(1);
  }

  function triggerDownload(content, filename, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function copyPlain(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(function () {});
    }
    var toast = document.getElementById('toast');
    if (toast) {
      toast.textContent = getLang() === 'en' ? 'Copied to clipboard' : (getLang() === 'pt' ? 'Copiado' : 'Copiado al portapapeles');
      toast.classList.add('show');
      setTimeout(function () { toast.classList.remove('show'); }, 2000);
    }
  }

  function initTools() {
    if (!document.getElementById('m-pop')) return;

    /* Mode toggle inside Tool 1 */
    document.querySelectorAll('[data-meal-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mealMode = btn.getAttribute('data-meal-mode');
        document.querySelectorAll('[data-meal-mode]').forEach(function (b) {
          var on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        document.getElementById('meal-fields-survey').classList.toggle('hidden', mealMode !== 'survey');
        document.getElementById('meal-fields-ab').classList.toggle('hidden', mealMode !== 'ab');
        updateMeal();
      });
    });

    /* Presets */
    document.querySelectorAll('[data-meal-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var pr = btn.getAttribute('data-meal-preset');
        document.getElementById('m-inf').checked = false;
        if (pr === 'ci') {
          document.getElementById('m-pop').value = 610;
          document.getElementById('m-conf').value = 95;
          document.getElementById('m-err').value = 5;
          document.getElementById('m-prop').value = 50;
          document.getElementById('m-deff').value = 1.2;
          document.getElementById('m-nr').value = 10;
        } else if (pr === 'utn') {
          document.getElementById('m-pop').value = 285;
          document.getElementById('m-conf').value = 95;
          document.getElementById('m-err').value = 5;
          document.getElementById('m-prop').value = 50;
          document.getElementById('m-deff').value = 1.0;
          document.getElementById('m-nr').value = 5;
        } else if (pr === 'rural') {
          document.getElementById('m-pop').value = 5000;
          document.getElementById('m-conf').value = 95;
          document.getElementById('m-err').value = 5;
          document.getElementById('m-prop').value = 50;
          document.getElementById('m-deff').value = 1.5;
          document.getElementById('m-nr').value = 15;
        }
        updateMeal();
      });
    });

    ['m-pop', 'm-inf', 'm-conf', 'm-err', 'm-prop', 'm-deff', 'm-nr', 'm-p1', 'm-p2', 'm-pow'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) { el.addEventListener('input', updateMeal); el.addEventListener('change', updateMeal); }
    });

    /* Strata events */
    var strataBody = document.getElementById('strata-body');
    if (strataBody) {
      strataBody.addEventListener('input', function () { if (lastMealData) renderStrata(lastMealData.mode === 'survey' ? lastMealData.d.nFinal : lastMealData.d.nTotal); });
      strataBody.addEventListener('click', function (e) {
        if (e.target.classList.contains('strata-del') && strataBody.querySelectorAll('tr').length > 2) {
          e.target.closest('tr').remove();
          updateMeal();
        }
      });
    }
    var addStrBtn = document.getElementById('strata-add');
    if (addStrBtn && strataBody) {
      addStrBtn.addEventListener('click', function () {
        if (strataBody.querySelectorAll('tr').length >= 10) return;
        var idx = strataBody.querySelectorAll('tr').length + 1;
        var tr = document.createElement('tr');
        tr.innerHTML = '<td><input type="text" class="tool-inp strata-name" value="Estrato ' + idx + '" aria-label="Nombre estrato" /></td>' +
          '<td class="num"><input type="number" class="tool-inp num strata-pop" min="1" value="100" aria-label="Población estrato" /></td>' +
          '<td class="num strata-pct">0%</td><td class="num strata-quota">0</td>' +
          '<td class="num"><button type="button" class="btn-sober btn-sm strata-del" aria-label="Eliminar">×</button></td>';
        strataBody.appendChild(tr);
        updateMeal();
      });
    }

    var btnCsvMeal = document.getElementById('meal-dl-csv');
    if (btnCsvMeal) btnCsvMeal.addEventListener('click', exportMealCsv);
    var btnShareMeal = document.getElementById('meal-copy-url');
    if (btnShareMeal) btnShareMeal.addEventListener('click', copyMealShareUrl);

    /* Tool 2 SUS listeners */
    var susTa = document.getElementById('sus-input');
    if (susTa) {
      if (!susTa.value.trim()) susTa.value = DEMO_SUS;
      susTa.addEventListener('input', updateSus);
    }
    var susExcl = document.getElementById('sus-excl-sl');
    if (susExcl) susExcl.addEventListener('change', updateSus);

    var btnDemo = document.getElementById('sus-load-demo');
    if (btnDemo) btnDemo.addEventListener('click', function () { susTa.value = DEMO_SUS; updateSus(); });

    var csvFile = document.getElementById('sus-csv-file');
    if (csvFile) {
      csvFile.addEventListener('change', function () {
        var f = csvFile.files && csvFile.files[0];
        if (!f) return;
        var rd = new FileReader();
        rd.onload = function () { susTa.value = String(rd.result || ''); updateSus(); };
        rd.readAsText(f);
      });
    }

    var btnAddSingle = document.getElementById('sus-add-single');
    if (btnAddSingle) {
      btnAddSingle.addEventListener('click', function () {
        var vals = Array.prototype.slice.call(document.querySelectorAll('#sus-single-items input[type="range"]')).map(function (i) { return i.value; });
        if (vals.length === 10) {
          susTa.value = (susTa.value.trim() ? susTa.value.trim() + '\n' : '') + vals.join(',');
          updateSus();
          var toast = document.getElementById('toast');
          if (toast) {
            toast.textContent = S().addedRow;
            toast.classList.add('show');
            setTimeout(function () { toast.classList.remove('show'); }, 2000);
          }
        }
      });
    }

    var btnSusMd = document.getElementById('sus-copy-md');
    if (btnSusMd) {
      btnSusMd.addEventListener('click', function () {
        if (!lastSusResult) return;
        var md = ['| Item | Raw Mean | Aligned (0–4) | Score (%) |', '| :--- | ---: | ---: | ---: |'];
        lastSusResult.itemStats.forEach(function (it, idx) {
          md.push('| ' + S().susItems[idx] + ' | ' + it.rawMean.toFixed(2) + ' | ' + it.alignedMean.toFixed(2) + ' | ' + it.pctScore.toFixed(0) + '% |');
        });
        copyPlain(md.join('\n'));
      });
    }

    var btnSusCsv = document.getElementById('sus-dl-csv');
    if (btnSusCsv) {
      btnSusCsv.addEventListener('click', function () {
        if (!lastSusResult) return;
        var lines = ['metric,value', 'n,' + lastSusResult.n, 'mean_sus,' + lastSusResult.mean.toFixed(2),
          'ci95_low,' + lastSusResult.ciLo.toFixed(2), 'ci95_high,' + lastSusResult.ciHi.toFixed(2),
          'median,' + lastSusResult.median.toFixed(2), 'sd,' + lastSusResult.sd.toFixed(2),
          'grade,' + lastSusResult.grade, 'usability,' + lastSusResult.usab.toFixed(2),
          'learnability,' + lastSusResult.learn.toFixed(2),
          'cronbach_alpha,' + (lastSusResult.alpha !== null ? lastSusResult.alpha.toFixed(4) : 'NA'),
          'straight_lining_flagged,' + lastSusResult.totalSL];
        triggerDownload(lines.join('\n'), 'sus_psychometric_audit.csv', 'text/csv;charset=utf-8');
      });
    }

    /* Hydrate from URL params if present */
    var qp = new URLSearchParams(window.location.search);
    if (qp.get('N')) document.getElementById('m-pop').value = qp.get('N');
    if (qp.get('inf') === '1') document.getElementById('m-inf').checked = true;
    if (qp.get('conf')) document.getElementById('m-conf').value = qp.get('conf');
    if (qp.get('e')) document.getElementById('m-err').value = qp.get('e');
    if (qp.get('p')) document.getElementById('m-prop').value = qp.get('p');
    if (qp.get('deff')) document.getElementById('m-deff').value = qp.get('deff');
    if (qp.get('nr')) document.getElementById('m-nr').value = qp.get('nr');
    if (qp.get('tool') === 'sus' || window.location.hash === '#evaluador-sus') {
      var susTab = document.querySelector('[data-cite-target="tool-sus"]');
      if (susTab) susTab.click();
    }

    renderSingleSusForm();
    updateMeal();
    updateSus();

    var prevHook = window.onSiteLangChange;
    window.onSiteLangChange = function (lang) {
      if (typeof prevHook === 'function') prevHook(lang);
      renderSingleSusForm();
      updateMeal();
      updateSus();
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initTools);
  else initTools();
})();
