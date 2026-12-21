/* ============================================================
   应用层：导航、搜索、筛选、Three.js 视图、信息卡、均摊交互
   依赖：VOLUMES / FILTERS / CHECKLIST / BUILDERS / THREE
   ============================================================ */
/* global THREE, VOLUMES, FILTERS, CHECKLIST, CROSS_LINKS, BUILDERS */

(function () {
  'use strict';

  var ALL = [];
  var BY_ID = {};
  var ALIASES = {
    'bx1-atom': ['Na', 'Cl', '核外电子', '电子层'],
    'bx1-ionic': ['NaCl', '氯化钠', '离子键'],
    'bx1-covalent': ['H2', 'HCl', '共价键'],
    'bx2-methane': ['CH4', '甲烷', '正四面体'],
    'bx2-ethylene': ['C2H4', '乙烯', '双键'],
    'bx2-benzene': ['C6H6', '苯', '苯环', '大π键', '大 π 键', '离域π', '离域 π 键', 'p轨道'],
    'bx2-ethanol': ['C2H5OH', '乙醇', '酒精'],
    'bx2-acetic': ['CH3COOH', '乙酸', '醋酸'],
    'bx2-sio4': ['SiO2', 'SiO₂', '硅氧四面体', '硅酸盐', '共顶点', '共用氧', '二氧化硅'],
    'xb1-galvanic': ['原电池', '盐桥', '铜锌', 'Zn2+', 'Zn²⁺', 'Cu2+', 'Cu²⁺', '浓度', '双液', '离子交换膜', '阴离子交换膜', '阴膜'],
    'xb1-electrolysis': ['电解池', '电解', 'CuCl2', 'CuCl₂', 'Cl2', 'Cl₂', '黄绿色', '离子颜色', '石墨'],
    'xb1-corrosion': ['腐蚀', '吸氧腐蚀', '析氢腐蚀', '钢铁', '水膜', '微电池'],
    'xb2-orbitals': ['s轨道', 'p轨道', '电子云', '原子轨道'],
    'xb2-sp': ['sp', 'sp杂化', 'BeCl2', 'C2H2', '乙炔', 'py', 'p_y', '单电子', '未杂化'],
    'xb2-sp2': ['sp2', 'sp²', 'BF3', 'C2H4', '乙烯', '苯'],
    'xb2-sp3': ['sp3', 'sp³', 'CH4', 'NH3', 'H2O', '甲烷', '氨', '水'],
    'xb2-sigma-ethylene': ['σ键', 'π键', '乙烯', 'C2H4'],
    'xb2-sigma-acetylene': ['σ键', 'π键', '乙炔', 'C2H2'],
    'xb2-vsepr-becl2': ['BeCl2', 'VSEPR', '直线形'],
    'xb2-vsepr-bf3': ['BF3', 'VSEPR', '平面三角形'],
    'xb2-vsepr-ch4': ['CH4', 'VSEPR', '正四面体'],
    'xb2-vsepr-nh3': ['NH3', 'VSEPR', '三角锥', '107', '孤对压缩'],
    'xb2-vsepr-h2o': ['H2O', 'VSEPR', 'V形', '水', '105', '孤对压缩'],
    'xb2-vsepr-co2': ['CO2', 'VSEPR', '直线形'],
    'xb2-vsepr-so2': ['SO2', 'VSEPR', 'V形'],
    'xb2-vsepr-pcl5': ['PCl5', 'VSEPR', '三角双锥'],
    'xb2-vsepr-sf6': ['SF6', 'VSEPR', '八面体'],
    'xb2-nacl': ['NaCl', '氯化钠', '晶胞', '均摊'],
    'xb2-cscl': ['CsCl', '氯化铯', '晶胞', '均摊'],
    'xb2-dryice': ['干冰', 'CO2', '晶胞', '均摊'],
    'xb2-ice': ['冰', '氢键', '水分子', '四面体网络'],
    'xb2-diamond': ['金刚石', '晶胞', '均摊'],
    'xb2-graphite': ['石墨', '层状'],
    'xb2-sio2': ['SiO2', 'SiO₂', '二氧化硅', '空间网状'],
    'xb2-c60': ['C60', 'C₆₀', '足球烯', '富勒烯'],
    'xb2-c60-fcc': ['C60', 'C₆₀', '分子晶体', '密堆积', '面心立方', '范德华力', '抽层', '晶胞', '均摊'],
    'xb2-simple': ['简单立方', '堆积', '52%'],
    'xb2-bcc': ['体心立方', '堆积', '68%'],
    'xb2-hcp': ['六方最密', 'ABAB', '堆积'],
    'xb2-fcc': ['面心立方', 'ABCABC', '堆积'],
    'xb2-complex-cu': ['配合物', '铜氨', 'Cu(NH3)4'],
    'xb2-complex-ag': ['配合物', '银氨', 'Ag(NH3)2'],
    'xb2-complex-bio': ['配合物', '血红素', '叶绿素'],
    'xb2-hbond-water': ['氢键', '水', 'O-H...O', '局部氢键', '水簇'],
    'xb2-hbond-hfnh3': ['氢键', 'HF', 'NH3', '方向性', '180°', '氟化氢'],
    'xb2-polar-co2h2o': ['极性', 'CO2', 'H2O'],
    'xb2-polar-bf3nh3': ['极性', 'BF3', 'NH3'],
    'xb2-chiral': ['手性', '乳酸', '对映体'],
    'xb3-butane': ['正丁烷', '异丁烷', '同分异构'],
    'xb3-butene': ['2-丁烯', '顺反异构', '顺式', '反式'],
    'xb3-acetaldehyde': ['乙醛', '醛基'],
    'xb3-ethylacetate': ['乙酸乙酯', '酯基', '水解', '乙酸钠', '皂化', '可逆'],
    'xb3-glucose': ['葡萄糖', '多羟基醛', 'CH2OH', '第6个碳'],
    'xb3-aminoacid': ['氨基酸', '甘氨酸'],
    'xb3-protein': ['蛋白质', '多肽'],
    'xb3-dna': ['DNA', '核酸', '双螺旋', '氢键', '虚线', '碱基对'],
    'xb3-polyethylene': ['聚乙烯', '高分子', '加聚'],
    'xb3-polycondensation': ['缩聚', '缩聚反应', '聚酯', '乙二酸', '乙二醇', '聚乙二酸乙二酯', '脱小分子', '水']
  };

  VOLUMES.forEach(function (v) {
    v.chapters.forEach(function (ch) {
      ch.models.forEach(function (m) {
        m.volumeId = v.id;
        m.volumeName = v.name;
        m.volumeShort = v.short;
        m.chapterName = ch.name;
        ALL.push(m);
        BY_ID[m.id] = m;
      });
    });
  });

  var state = {
    q: '',
    volume: 'all',
    filter: 'all',
    currentId: null,
    example: null,
    autoRotate: true,
    labels: true,
    lone: true,
    vsepr: true,
    openAll: false
  };

  var renderer, labelRenderer, scene, camera, controls;
  var current = null, currentMeta = null, countPick = null;
  var countStep = 0, countStepsCache = null, countGhost = null;
  var raycaster = new THREE.Raycaster();
  var pointer = new THREE.Vector2();
  var downXY = null;
  var demoState = {}, demoPlaying = true, demoTime = 0, lastNow = 0;
  var boot = document.getElementById('boot');
  var errBox = document.getElementById('err');

  var $ = function (id) { return document.getElementById(id); };
  var nav = $('nav');
  var searchEl = $('search');
  var volumeEl = $('volume-filter');
  var typeEl = $('type-filter');
  var resultEl = $('result-count');
  var typebar = $('typebar');
  var errTimer = 0;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function showError(msg) {
    if (!errBox) return;
    var txt = $('err-text');
    if (txt) txt.textContent = String(msg || '未知错误');
    else errBox.textContent = String(msg || '未知错误');
    errBox.style.display = 'block';
    clearTimeout(errTimer);
    errTimer = setTimeout(function () { errBox.style.display = 'none'; }, 9000);
  }
  function isTypingTarget(el) {
    if (!el) return false;
    var tag = String(el.tagName || '').toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable === true;
  }

  /* ---------------- 过滤 ---------------- */
  function filterTypes() {
    for (var i = 0; i < FILTERS.length; i++) if (FILTERS[i].id === state.filter) return FILTERS[i].types;
    return [];
  }
  function modelVisible(m) {
    if (state.volume !== 'all' && m.volumeId !== state.volume) return false;
    var ft = filterTypes();
    if (ft.length) {
      var hit = false;
      for (var i = 0; i < ft.length; i++) if (m.types.indexOf(ft[i]) >= 0) { hit = true; break; }
      if (!hit) return false;
    }
    if (state.q) {
      var hay = (m.name + ' ' + m.volumeName + ' ' + m.volumeShort + ' ' + m.chapterName + ' ' + m.section + ' ' + m.types.join(' ') + ' ' + (ALIASES[m.id] || []).join(' ')).toLowerCase();
      if (hay.indexOf(state.q.toLowerCase()) < 0) return false;
    }
    return true;
  }
  function visibleModels() { return ALL.filter(modelVisible); }

  /* ---------------- 导航 ---------------- */
  function chapterOpen(v, ch) {
    if (state.q || state.filter !== 'all' || state.volume !== 'all') return true;
    if (state.currentId) {
      for (var i = 0; i < ch.models.length; i++) if (ch.models[i].id === state.currentId) return true;
    }
    return !!state.openAll;
  }

  function renderNav() {
    var top = nav.scrollTop;
    var html = '';
    var total = 0;
    VOLUMES.forEach(function (v) {
      var vis = [];
      v.chapters.forEach(function (ch) {
        var ms = ch.models.filter(modelVisible);
        if (ms.length) vis.push({ ch: ch, ms: ms });
      });
      if (!vis.length) return;
      var cnt = vis.reduce(function (a, x) { return a + x.ms.length; }, 0);
      total += cnt;
      html += '<div class="vol"><div class="vol-head"><span class="dot"></span>' + esc(v.name) + '<span class="cnt">' + cnt + ' / ' + v.chapters.reduce(function (a, c) { return a + c.models.length; }, 0) + '</span></div>';
      vis.forEach(function (x) {
        html += '<details class="chapter"' + (chapterOpen(v, x.ch) ? ' open' : '') + '><summary>' + esc(x.ch.name) + '</summary>';
        x.ms.forEach(function (m) {
          var src = state.q ? (m.volumeShort + '—' + m.chapterName + '—' + m.section) : m.section;
          var active = m.id === state.currentId;
          html += '<button class="model-btn' + (active ? ' active' : '') + '" data-id="' + esc(m.id) + '"' + (active ? ' aria-current="true"' : '') + ' title="' + esc(m.volumeName + '—' + m.chapterName + '—' + m.section + '—' + m.name) + '">' +
            '<span class="mname">' + esc(m.name) + '<span class="tag ' + (m.required ? '' : 'opt') + '">' + (m.required ? '必' : '选') + '</span></span>' +
            '<span class="msrc">' + esc(src) + '</span></button>';
        });
        if (!state.q && state.filter === 'all' && (state.volume === 'all' || state.volume === v.id)) {
          var xlinks = (typeof CROSS_LINKS !== 'undefined' ? CROSS_LINKS : []).filter(function (l) {
            return l.volumeId === v.id && l.chapterName === x.ch.name;
          });
          xlinks.forEach(function (l) {
            var t = BY_ID[l.target];
            if (!t) return;
            html += '<button class="model-btn link-only" data-target="' + esc(t.id) + '" title="' + esc('关联：见' + t.volumeName + '—' + t.name) + '">' +
              '<span class="mname">关联：见' + esc(t.volumeName) + '—' + esc(t.name) + '<span class="tag opt">跨册</span></span>' +
              '<span class="msrc">' + esc(l.depth || '本册只做关联，不重复建模') + '</span></button>';
          });
        }
        html += '</details>';
      });
      html += '</div>';
    });
    if (!total) {
      html = '<div class="no-result">没有匹配的模型。<div class="no-result-tip">试试换个关键词，或清除筛选。</div>' +
        '<div class="no-result-actions">' +
        (state.q ? '<button type="button" data-act="clear-search">清空搜索</button>' : '') +
        ((state.volume !== 'all' || state.filter !== 'all') ? '<button type="button" data-act="reset-filters">重置筛选</button>' : '') +
        '</div></div>';
    }
    nav.innerHTML = html;
    nav.scrollTop = top;
    var filtered = total !== ALL.length;
    resultEl.textContent = filtered ? (total + ' / ' + ALL.length + ' 个模型') : (ALL.length + ' 个模型');
    resultEl.classList.toggle('is-filtered', filtered);
    var active = [];
    if (state.q) active.push('搜索「' + state.q + '」');
    if (state.volume !== 'all') {
      for (var i = 0; i < VOLUMES.length; i++) if (VOLUMES[i].id === state.volume) active.push(VOLUMES[i].name);
    }
    if (state.filter !== 'all') {
      for (var j = 0; j < FILTERS.length; j++) if (FILTERS[j].id === state.filter) active.push(FILTERS[j].label);
    }
    resultEl.title = active.length ? ('当前筛选：' + active.join(' · ')) : '全部五册模型';
  }

  function updateActiveNav(scroll) {
    var old = nav.querySelectorAll('.model-btn.active');
    for (var i = 0; i < old.length; i++) old[i].classList.remove('active');
    var btn = nav.querySelector('.model-btn[data-id="' + state.currentId + '"]');
    if (btn) {
      btn.classList.add('active');
      var d = btn.closest('details');
      if (d) d.open = true;
      if (scroll !== false) btn.scrollIntoView({ block: 'nearest' });
    }
  }

  function syncFilterUI() {
    searchEl.value = state.q;
    volumeEl.value = state.volume;
    if (typeEl) typeEl.value = state.filter;
    var chips = typebar.querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) {
      var on = chips[i].getAttribute('data-filter') === state.filter;
      chips[i].classList.toggle('active', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    updateFilterButtons();
    // 类型条需要横向滚动时，把当前选中项带入视野
    var act = typebar.querySelector('.chip.active');
    if (act && typebar.scrollWidth > typebar.clientWidth + 4) {
      var l = act.offsetLeft, r = l + act.offsetWidth;
      if (l < typebar.scrollLeft || r > typebar.scrollLeft + typebar.clientWidth) {
        typebar.scrollLeft = Math.max(0, l - 12);
      }
    }
  }

  function updateFilterButtons() {
    var clearBtn = $('search-clear');
    if (clearBtn) clearBtn.classList.toggle('hidden', !searchEl.value);
    var resetBtn = $('reset-filters');
    var filtering = !!(searchEl.value && searchEl.value.trim()) || state.volume !== 'all' || state.filter !== 'all';
    if (resetBtn) resetBtn.classList.toggle('hidden', !filtering);
  }

  function resetFilters(focusSearch) {
    state.q = '';
    state.volume = 'all';
    state.filter = 'all';
    searchEl.value = '';
    syncFilterUI();
    renderNav();
    if (focusSearch) { try { searchEl.focus(); } catch (e) {} }
  }

  /* ---------------- 信息卡 ---------------- */
  var VSEPR_2D = {
    linear: [[1, 0, 0], [-1, 0, 0]],
    trigonal: [[1, 0, 0], [-0.5, 0.866025, 0], [-0.5, -0.866025, 0]],
    tetra: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (d) {
      var n = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
      return [d[0] / n, d[1] / n, d[2] / n];
    }),
    tbp: [[1, 0, 0], [-0.5, 0.866025, 0], [-0.5, -0.866025, 0], [0, 0, 1], [0, 0, -1]],
    octa: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
  };

  function proj2d(d, yaw, pitch, cx, cy, r) {
    var x1 = d[0] * Math.cos(yaw) + d[2] * Math.sin(yaw);
    var z1 = -d[0] * Math.sin(yaw) + d[2] * Math.cos(yaw);
    var y2 = d[1] * Math.cos(pitch) - z1 * Math.sin(pitch);
    return [cx + x1 * r, cy - y2 * r];
  }

  function vseprPanel(dirs, loneDirs, caption, captionColor) {
    var W = 148, H = 132, cx = W / 2, cy = H / 2 + 4, R = 44;
    var yaw = -0.62, pitch = 0.30;
    var s = '<circle cx="' + cx + '" cy="' + cy + '" r="11" fill="#0f172a"/>';
    (dirs || []).forEach(function (d) {
      var p = proj2d(d, yaw, pitch, cx, cy, R);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#0ea5e9" stroke-width="5" stroke-linecap="round" opacity=".85"/>';
      s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="7.5" fill="#e2e8f0" stroke="#64748b" stroke-width="1.6"/>';
    });
    (loneDirs || []).forEach(function (d) {
      var p = proj2d(d, yaw, pitch, cx, cy, R);
      s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#a21caf" stroke-width="4" stroke-dasharray="5 4" opacity=".9"/>';
      s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="7.5" fill="#f5d0fe" stroke="#a21caf" stroke-width="1.6"/>';
      s += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] - 10).toFixed(1) + '" font-size="10" font-weight="700" fill="#a21caf" text-anchor="middle">孤对</text>';
    });
    return '<figure><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%">' + s +
      '<text x="' + cx + '" y="' + (H - 4) + '" font-size="11" font-weight="700" fill="' + captionColor + '" text-anchor="middle">' + caption + '</text></svg></figure>';
  }

  function vsepr2d(args) {
    var pos = VSEPR_2D[args.geometry] || [];
    var bonds = pos.slice(0, args.ligands);
    var lone = pos.slice(args.ligands);
    return '<div class="diagram-title">2D 对照示意</div><div class="diagram-box">' +
      vseprPanel(bonds.concat(lone), lone, 'VSEPR 模型（含孤对电子）', '#a21caf') +
      vseprPanel(bonds, [], '分子空间构型（只看原子）', '#0f766e') +
      '</div><div class="diagram-note">同一组电子对：左图保留孤对电子，右图只看原子核的位置。</div>';
  }

  function layerDiagram(seq, title) {
    var W = 190, H = 120;
    var offs = { A: 0, B: 14, C: -14 };
    var s = '<text x="' + (W / 2) + '" y="16" text-anchor="middle" font-size="12" font-weight="800" fill="#334155">' + title + '</text>';
    seq.forEach(function (tag, i) {
      var y = 34 + i * 26;
      var x0 = W / 2 - 26 + (offs[tag] || 0);
      for (var k = 0; k < 3; k++) {
        s += '<circle cx="' + (x0 + k * 20) + '" cy="' + y + '" r="8" fill="' + (tag === 'A' ? '#64748b' : tag === 'B' ? '#0ea5e9' : '#f59e0b') + '" opacity=".85" stroke="#334155" stroke-width="1"/>';
      }
      s += '<text x="18" y="' + (y + 4) + '" font-size="12" font-weight="800" fill="#334155">' + tag + '</text>';
    });
    s += '<text x="' + (W / 2) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#64748b">' + seq.join('') + '…（层间错位方式）</text>';
    return '<figure><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%">' + s + '</svg></figure>';
  }

  function fccContactDiagram() {
    var s = '';
    // 面心立方晶胞的一个面（放大）：顶点原子与面心原子沿面对角线相切。
    s += '<defs><clipPath id="fcc-face-clip"><rect x="86" y="48" width="118" height="118"/></clipPath></defs>';
    s += '<rect x="86" y="48" width="118" height="118" fill="#f8fbff" stroke="#94a3b8" stroke-width="1.4"/>';
    s += '<g clip-path="url(#fcc-face-clip)">';
    [[86, 48], [204, 48], [86, 166], [204, 166], [145, 107]].forEach(function (p) {
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="41.7" fill="#fdba74" fill-opacity=".38" stroke="#c2410c" stroke-width="1.4"/>';
    });
    s += '</g>';
    [[86, 48], [204, 48], [86, 166], [204, 166], [145, 107]].forEach(function (p) {
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.8" fill="#7c2d12"/>';
    });
    // 面对角线：两个顶点原子与中间的面心原子在同一直线上相切。
    s += '<line x1="86" y1="48" x2="204" y2="166" stroke="#64748b" stroke-width="1.4" stroke-dasharray="5 4" opacity=".85"/>';
    // 相切点（面心原子到顶点原子方向，距离 r）。
    s += '<circle cx="115.5" cy="77.5" r="2.2" fill="#fff7ed" stroke="#c2410c" stroke-width="1.1"/>';
    s += '<circle cx="174.5" cy="136.5" r="2.2" fill="#fff7ed" stroke="#c2410c" stroke-width="1.1"/>';
    // 棱长 a 的尺寸线。
    s += '<path d="M86 182 L93 179 L93 185 Z" fill="#334155"/>';
    s += '<path d="M204 182 L197 179 L197 185 Z" fill="#334155"/>';
    s += '<line x1="86" y1="182" x2="204" y2="182" stroke="#334155" stroke-width="1.1"/>';
    s += '<text x="145" y="200" text-anchor="middle" font-size="12" font-weight="750" fill="#334155">棱长 a</text>';
    // 原子与相切、核间距的引线标注。
    s += '<text x="16" y="28" font-size="12" font-weight="750" fill="#9a3412">顶点原子</text>';
    s += '<line x1="56" y1="32" x2="84" y2="46" stroke="#c2410c" stroke-width="1" opacity=".8"/>';
    s += '<text x="230" y="94" font-size="12" font-weight="750" fill="#9a3412">面心原子</text>';
    s += '<line x1="228" y1="98" x2="155" y2="105" stroke="#c2410c" stroke-width="1" opacity=".8"/>';
    s += '<text x="230" y="138" font-size="12" font-weight="750" fill="#0f766e">核间距</text>';
    s += '<text x="230" y="153" font-size="11.5" fill="#0f766e">2r = √2a/2</text>';
    s += '<line x1="228" y1="144" x2="181" y2="135" stroke="#0f766e" stroke-width="1" opacity=".8"/>';
    s += '<text x="16" y="100" font-size="12" font-weight="750" fill="#475569">相切</text>';
    s += '<line x1="40" y1="104" x2="113" y2="80" stroke="#94a3b8" stroke-width="1" opacity=".9"/>';
    // 公式结论。
    s += '<text x="165" y="224" text-anchor="middle" font-size="11.5" font-weight="750" fill="#334155">面对角线 = 4r = √2a</text>';
    s += '<text x="165" y="239" text-anchor="middle" font-size="11.5" fill="#334155">核间距 = 2r = √2a/2；r = √2a/4</text>';
    return '<div class="diagram-title">原子紧密接触（无空隙）示意 · 面心立方</div>' +
      '<div class="diagram-box"><figure style="grid-column:1/-1"><svg viewBox="0 0 330 250" width="100%">' + s + '</svg>' +
      '<figcaption>面心立方晶胞的一个面（放大）：顶点原子与面心原子沿面对角线相切</figcaption></figure></div>' +
      '<div class="diagram-note">相邻原子中心距（核间距）2r = √2a/2；由 4r = √2a 得 r = √2a/4。图中只强调相邻原子相切、无间隙，实际空间利用率仍为 74.05%。</div>';
  }

  function orbitalBoxChart(cfg) {
    var W = 420, boxW = 44, boxH = 34, gap = 6, rowH = 56, y0 = 62;
    var H = y0 + cfg.rows.length * rowH + 38;
    var s = '<text x="' + (W / 2) + '" y="22" text-anchor="middle" font-size="15.5" font-weight="800" fill="#0f172a">' + cfg.title + '</text>';
    s += '<text x="' + (W / 2) + '" y="43" text-anchor="middle" font-size="11.5" fill="#64748b">' + cfg.subtitle + '</text>';
    var y = y0;
    cfg.rows.forEach(function (row) {
      var n = row.boxes, totalW = n * boxW + (n - 1) * gap;
      var x0 = W / 2 - totalW / 2 + 18;
      s += '<text x="' + (x0 - 16) + '" y="' + (y + boxH / 2 + 5) + '" text-anchor="end" font-size="14" font-weight="800" fill="#334155">' + row.label + '</text>';
      var occ = [];
      for (var i = 0; i < n; i++) occ.push([]);
      var e = row.e;
      for (var j = 0; j < n && e > 0; j++) { occ[j].push('↑'); e--; }
      for (var k = 0; k < n && e > 0; k++) { occ[k].push('↓'); e--; }
      for (var m = 0; m < n; m++) {
        var x = x0 + m * (boxW + gap);
        s += '<rect x="' + x + '" y="' + y + '" width="' + boxW + '" height="' + boxH + '" rx="4" fill="#f8fafc" stroke="#64748b" stroke-width="1.6"/>';
        var arrows = occ[m];
        if (arrows.length === 1) {
          s += '<text x="' + (x + boxW / 2) + '" y="' + (y + 24) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#b45309">' + arrows[0] + '</text>';
        } else if (arrows.length === 2) {
          s += '<text x="' + (x + 13) + '" y="' + (y + 24) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#b45309">' + arrows[0] + '</text>';
          s += '<text x="' + (x + 31) + '" y="' + (y + 24) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#b45309">' + arrows[1] + '</text>';
        }
      }
      y += rowH;
    });
    cfg.notes.forEach(function (note, idx) {
      s += '<text x="18" y="' + (y + 16 + idx * 19) + '" font-size="11.5" fill="#475569">· ' + note + '</text>';
    });
    return '<figure style="grid-column:1/-1"><svg viewBox="0 0 ' + W + ' ' + H + '" width="100%">' + s + '</svg></figure>';
  }

  function orbitalDiagrams() {
    return '<div class="diagram-title">2D 轨道表示式</div><div class="diagram-box">' +
      orbitalBoxChart({
        title: 'N 原子：2p³ 分占三个轨道（洪特规则）',
        subtitle: '电子排布式：1s² 2s² 2p³',
        rows: [{ label: '2s', boxes: 1, e: 2 }, { label: '2p', boxes: 3, e: 3 }],
        notes: ['同一能级的 3 个 p 轨道能量相同；3 个电子分占 3 个轨道、自旋平行']
      }) +
      orbitalBoxChart({
        title: 'Cr 原子：3d⁵ 4s¹ 半充满特例',
        subtitle: '电子排布式：1s²2s²2p⁶3s²3p⁶3d⁵4s¹（[Ar]3d⁵4s¹）',
        rows: [{ label: '3d', boxes: 5, e: 5 }, { label: '4s', boxes: 1, e: 1 }],
        notes: ['内层电子与 Ar 相同；3d 五个轨道各占 1 个电子、4s 只有 1 个电子', '3d 与 4s 都处于半充满状态时能量更低、更稳定（洪特规则特例）']
      }) +
      '</div><div class="diagram-note">每个方框 = 一个原子轨道；↑ / ↓ 表示电子及其自旋方向。</div>';
  }

  function polycondensation2d() {
    return '<div class="diagram-title">加聚 / 缩聚 2D 对照</div><div class="diagram-box" style="grid-template-columns:1fr">' +
      '<figure><figcaption>加聚（聚乙烯）</figcaption><div class="formula-block">' +
      '<div class="formula-line">n CH₂=CH₂ → H—[CH₂—CH₂]<sub>n</sub>—H</div>' +
      '<div class="formula-legend">括号内为重复单元；端基/连接键在括号外（H—、—H）</div>' +
      '<b style="color:#0f766e">只加成，无小分子脱去</b></div></figure>' +
      '<figure><figcaption>缩聚（聚乙二酸乙二酯）</figcaption><div class="formula-block">' +
      '<div class="formula-line">n HOOC—COOH + n HO—CH₂CH₂—OH</div>' +
      '<div class="formula-line">→ H—[O—CH₂CH₂—O—CO—CO]<sub>n</sub>—OH + (2n−1) H₂O</div>' +
      '<div class="formula-legend">括号内为重复单元；端基/连接键在括号外（H—、—OH）</div>' +
      '<b style="color:#b45309">每形成一个酯键脱去 1 个 H₂O</b></div></figure>' +
      '</div><div class="diagram-note">两条路线都生成高分子；区别在于缩聚有副产物（小分子），链节的组成与单体不同。括号内是重复单元，端基和括号外连接键均标在括号外；按实际端基计，n 个乙二酸与 n 个乙二醇脱去 (2n−1) 个 H₂O。</div>';
  }

  function hydrolysis2d() {
    return '<div class="diagram-title">水解 2D 对照</div><div class="diagram-box">' +
      '<figure><figcaption>酸性条件（可逆）</figcaption><div style="font-size:11.5px;text-align:center;line-height:1.75;padding:6px 4px">' +
      'CH₃COOC₂H₅ + H₂O<br>⇌ CH₃COOH + C₂H₅OH</div></figure>' +
      '<figure><figcaption>碱性条件（不可逆）</figcaption><div style="font-size:11.5px;text-align:center;line-height:1.75;padding:6px 4px">' +
      'CH₃COOC₂H₅ + NaOH<br>→ CH₃COONa + C₂H₅OH</div></figure>' +
      '</div><div class="diagram-note">两种条件断的都是酯基中的 C—O 键（酰基碳与烷氧基氧之间）。酸性水解由 H₂O 提供 —OH 和 —H；碱性水解由 OH⁻ 的 O 接到酯基碳、H 转到乙氧基 O，Na⁺ 只是旁观离子，不画共价键。碱性生成的乙酸根不再参与逆向反应。</div>';
  }

  function diagramFor(m) {
    if (m.builder === 'vsepr' && m.args) return vsepr2d(m.args);
    if (m.id === 'xb2-orbitals') return orbitalDiagrams();
    if (m.id === 'xb3-polycondensation') return polycondensation2d();
    if (m.id === 'xb3-ethylacetate') return hydrolysis2d();
    if (m.id === 'xb2-hcp' || m.id === 'xb2-fcc') {
      var fccBase = '<div class="diagram-title">2D 层序对照</div><div class="diagram-box">' +
        layerDiagram(['A', 'B', 'A'], 'ABAB… 六方最密堆积') +
        layerDiagram(['A', 'B', 'C'], 'ABCABC… 面心立方最密堆积') +
        '</div><div class="diagram-note">A/B/C 只表示层的相对位置，不表示不同元素。</div>';
      return m.id === 'xb2-fcc' ? fccBase + fccContactDiagram() : fccBase;
    }
    return '';
  }

  function renderInfo(m) {
    $('info-kicker').textContent = m.volumeShort + ' · ' + (m.required ? '必做' : '选做');
    $('info-title').textContent = m.name;
    $('info-source').innerHTML = '<b>教材依据：</b>人教版（2019）' + esc(m.volumeName + '—' + m.chapterName + '—' + m.section);

    var badges = '<span class="badge ' + (m.required ? 'req' : 'opt') + '">' + (m.required ? '必做' : '选做') + '</span>';
    m.types.forEach(function (t) { badges += '<span class="badge type">' + esc(t) + '</span>'; });
    $('info-badges').innerHTML = badges;

    var note = $('info-note');
    if (m.note) { note.textContent = m.note; note.classList.remove('hidden'); }
    else note.classList.add('hidden');

    var params = '';
    (m.params || []).forEach(function (p) {
      params += '<div class="param"><span>' + esc(p[0]) + '</span><b>' + esc(p[1]) + '</b></div>';
    });
    $('info-params').innerHTML = params || '<div class="param"><span>参数</span><b>见模型</b></div>';

    var diagram = diagramFor(m);
    var dEl = $('info-diagram');
    if (diagram) { dEl.innerHTML = diagram; dEl.classList.remove('hidden'); }
    else { dEl.innerHTML = ''; dEl.classList.add('hidden'); }

    $('info-pitfall').innerHTML = '<strong>最易出错</strong><span>' + esc(m.pitfall || '无') + '</span>';

    var ex = $('info-examples');
    if (m.examples && m.examples.length) {
      ex.classList.remove('hidden');
      var row = '';
      m.examples.forEach(function (e) {
        row += '<button class="ex-chip' + (state.example === e.id ? ' active' : '') + '" data-example="' + esc(e.id) + '">' + esc(e.label) + '</button>';
      });
      $('example-row').innerHTML = row;
    } else {
      ex.classList.add('hidden');
    }

    var links = '';
    (m.links || []).forEach(function (id) {
      var t = BY_ID[id];
      if (!t) return;
      links += '<button class="link-btn" data-target="' + esc(id) + '">关联：见' + esc(t.volumeName) + '—' + esc(t.name) + '</button>';
    });
    $('info-links').innerHTML = links;
  }

  /* ---------------- 演示控制 ---------------- */
  function fmtDemo(v, c, state) {
    if (c && typeof c.format === 'function') {
      var s = state || {};
      if (s[c.key] === undefined) {
        s = {};
        Object.keys(state || {}).forEach(function (k) { s[k] = state[k]; });
        s[c.key] = v;
      }
      return c.format(s);
    }
    var step = c && c.step ? c.step : 0.01;
    if (step >= 1) return String(Math.round(Number(v) || 0));
    return (Number(v) || 0).toFixed(2);
  }

  function renderDemoControls(controls) {
    var html = '';
    (controls || []).forEach(function (c) {
      if (c.type === 'seg') {
        html += '<span class="demo-lbl">' + esc(c.label || '') + '</span><div class="demo-seg" role="group" aria-label="' + esc(c.label || '选项') + '">';
        (c.options || []).forEach(function (o) {
          var on = demoState[c.key] === o.v;
          html += '<button class="demo-pill' + (on ? ' active' : '') + '" data-key="' + esc(c.key) + '" data-value="' + esc(o.v) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(o.label) + '</button>';
        });
        html += '</div>';
      } else if (c.type === 'toggle') {
        html += '<button class="demo-toggle' + (demoState[c.key] ? ' active' : '') + '" data-key="' + esc(c.key) + '" data-kind="toggle" aria-pressed="' + (demoState[c.key] ? 'true' : 'false') + '">' + esc(c.label) + '</button>';
      } else if (c.type === 'button') {
        html += '<button class="demo-toggle" data-key="' + esc(c.key) + '" data-kind="button">' + esc(c.label) + '</button>';
      } else if (c.type === 'slider') {
        html += '<label class="demo-slider"><span>' + esc(c.label) + '</span><input type="range" data-key="' + esc(c.key) + '" min="' + c.min + '" max="' + c.max + '" step="' + c.step + '" value="' + demoState[c.key] + '"><b data-demo-val="' + esc(c.key) + '">' + fmtDemo(demoState[c.key], c, demoState) + '</b></label>';
      }
    });
    $('demo-controls').innerHTML = html;
  }

  function refreshDemoControls() {
    if (!currentMeta || !currentMeta.demo) return;
    (currentMeta.demo.controls || []).forEach(function (c) {
      var nodes = $('demo-controls').querySelectorAll('[data-key="' + c.key + '"]');
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        if (c.type === 'seg') {
          var on = demoState[c.key] === n.getAttribute('data-value');
          n.classList.toggle('active', on);
          n.setAttribute('aria-pressed', on ? 'true' : 'false');
        } else if (c.type === 'toggle') {
          n.classList.toggle('active', !!demoState[c.key]);
          n.setAttribute('aria-pressed', demoState[c.key] ? 'true' : 'false');
        } else if (c.type === 'slider') {
          if (document.activeElement !== n) n.value = demoState[c.key];
        }
      }
      var v = $('demo-controls').querySelector('[data-demo-val="' + c.key + '"]');
      if (v) v.textContent = fmtDemo(demoState[c.key], c, demoState);
    });
  }

  function updateDemoButtons() {
    var btn = $('demo-play');
    if (!btn) return;
    btn.textContent = demoPlaying ? '⏸' : '▶';
    btn.title = demoPlaying ? '暂停演示' : '播放演示';
    btn.setAttribute('aria-label', demoPlaying ? '暂停演示' : '播放演示');
  }

  function initDemo(meta) {
    var bar = $('demo-bar');
    var note = $('demo-note');
    if (!meta || !meta.demo) {
      bar.classList.add('hidden');
      note.classList.add('hidden');
      demoState = {};
      demoPlaying = true;
      demoTime = 0;
      return;
    }
    var demo = meta.demo;
    demoState = {};
    (demo.controls || []).forEach(function (c) { demoState[c.key] = c.value; });
    demoTime = 0;
    demoPlaying = true;
    bar.classList.remove('hidden');
    renderDemoControls(demo.controls);
    if (demo.note) { note.textContent = demo.note; note.classList.remove('hidden'); }
    else note.classList.add('hidden');
    if (demo.onInit) demo.onInit(demoState);
    if (demo.update) demo.update(0, demoState);
    updateDemoButtons();
  }

  function resetDemo() {
    if (!currentMeta || !currentMeta.demo) return;
    var demo = currentMeta.demo;
    demoTime = 0;
    demoPlaying = true;
    demoState = {};
    (demo.controls || []).forEach(function (c) { demoState[c.key] = c.value; });
    if (demo.onReset) demo.onReset(demoState);
    renderDemoControls(demo.controls);
    if (demo.onInit) demo.onInit(demoState);
    if (demo.update) demo.update(0, demoState);
    updateDemoButtons();
  }

  function clearDemo() {
    var bar = $('demo-bar');
    if (bar) bar.classList.add('hidden');
    var note = $('demo-note');
    if (note) note.classList.add('hidden');
    demoState = {};
    demoPlaying = true;
    demoTime = 0;
  }

  function bindDemoEvents() {
    var controls = $('demo-controls');
    controls.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-key]');
      if (!b || !currentMeta || !currentMeta.demo) return;
      var key = b.getAttribute('data-key');
      var demo = currentMeta.demo;
      var ctrl = null;
      (demo.controls || []).forEach(function (c) { if (c.key === key) ctrl = c; });
      if (!ctrl) return;
      if (ctrl.type === 'seg') demoState[key] = b.getAttribute('data-value');
      else if (ctrl.type === 'toggle') demoState[key] = !demoState[key];
      else if (ctrl.type === 'button') demoState[key] = true;
      if (demo.onControl) demo.onControl(key, demoState, demoTime);
      refreshDemoControls();
      if (demo.update) demo.update(demoTime, demoState);
    });
    controls.addEventListener('input', function (e) {
      var inp = e.target;
      if (!inp || inp.type !== 'range' || !currentMeta || !currentMeta.demo) return;
      var key = inp.getAttribute('data-key');
      demoState[key] = parseFloat(inp.value);
      var demo = currentMeta.demo;
      if (demo.onControl) demo.onControl(key, demoState, demoTime);
      refreshDemoControls();
      if (demo.update) demo.update(demoTime, demoState);
    });
    $('demo-play').addEventListener('click', function () {
      demoPlaying = !demoPlaying;
      updateDemoButtons();
    });
    $('demo-reset').addEventListener('click', resetDemo);
  }

  /* ---------------- Three.js ---------------- */
  function initThree() {
    var wrap = $('canvas-wrap');
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(wrap.clientWidth || 800, wrap.clientHeight || 500);
    renderer.setClearColor(0x000000, 0);
    if ('outputEncoding' in renderer) renderer.outputEncoding = THREE.sRGBEncoding;
    wrap.appendChild(renderer.domElement);

    labelRenderer = new THREE.CSS2DRenderer();
    labelRenderer.setSize(wrap.clientWidth || 800, wrap.clientHeight || 500);
    labelRenderer.domElement.style.position = 'absolute';
    labelRenderer.domElement.style.top = '0';
    labelRenderer.domElement.style.left = '0';
    labelRenderer.domElement.style.pointerEvents = 'none';
    wrap.appendChild(labelRenderer.domElement);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(45, (wrap.clientWidth || 800) / (wrap.clientHeight || 500), 0.1, 300);
    camera.position.set(6, 5, 8);

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = !!state.autoRotate;
    controls.autoRotateSpeed = 1.1;
    controls.minDistance = 2;
    controls.maxDistance = 80;

    var hemi = new THREE.HemisphereLight(0xffffff, 0xdbe6f7, 0.95);
    scene.add(hemi);
    var key = new THREE.DirectionalLight(0xffffff, 0.82);
    key.position.set(6, 10, 7);
    scene.add(key);
    var fill = new THREE.DirectionalLight(0xffffff, 0.30);
    fill.position.set(-7, -4, -6);
    scene.add(fill);

    renderer.domElement.addEventListener('pointerdown', function (e) { downXY = { x: e.clientX, y: e.clientY }; });
    renderer.domElement.addEventListener('pointerup', function (e) {
      if (!downXY) return;
      var dx = e.clientX - downXY.x, dy = e.clientY - downXY.y;
      downXY = null;
      if (dx * dx + dy * dy > 36) return;
      pickSite(e);
    });

    if (window.ResizeObserver) {
      new ResizeObserver(resize).observe($('canvas-wrap'));
    } else {
      window.addEventListener('resize', resize);
    }
    resize();
    lastNow = performance.now();
    requestAnimationFrame(animate);
  }

  function resize() {
    if (!renderer) return;
    var wrap = $('canvas-wrap');
    var w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight);
    renderer.setSize(w, h);
    labelRenderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function animate(now) {
    requestAnimationFrame(animate);
    if (!renderer) return;
    if (now == null) now = performance.now();
    var dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    if (currentMeta && currentMeta.demo) {
      if (demoPlaying) demoTime += dt;
      if (currentMeta.demo.update) currentMeta.demo.update(demoTime, demoState);
    }
    controls.update();
    renderer.render(scene, camera);
    labelRenderer.render(scene, camera);
  }

  function placeCamera(center, dir, dist) {
    camera.position.copy(center).add(dir.clone().multiplyScalar(dist));
    controls.target.copy(center);
    camera.near = Math.max(0.05, dist / 120);
    camera.far = Math.max(200, dist * 24);
    camera.updateProjectionMatrix();
    camera.lookAt(center);
    camera.updateMatrixWorld();
    controls.update();
  }

  function overlayInsets() {
    var wr = $('canvas-wrap').getBoundingClientRect();
    var ins = { top: 0, right: 0, bottom: 0 };
    var bar = $('demo-bar');
    if (bar && !bar.classList.contains('hidden')) {
      var br = bar.getBoundingClientRect();
      if (br.height > 0 && br.bottom > wr.top && br.top < wr.bottom) {
        ins.top = Math.max(0, Math.min(wr.height * 0.42, br.bottom - wr.top + 8));
      }
    }
    var tb = $('toolbar');
    if (tb) {
      var tr = tb.getBoundingClientRect();
      if (tr.width > 0 && tr.top < wr.bottom && tr.bottom > wr.top) {
        ins.right = Math.max(0, Math.min(wr.width * 0.42, wr.right - tr.left + 10));
      }
    }
    // 底部提示与图例同样让位（手机上它们进入文档流，不与画布相交）
    ['hint', 'legend'].forEach(function (id) {
      var el = $(id);
      if (!el || getComputedStyle(el).display === 'none') return;
      var r = el.getBoundingClientRect();
      if (r.height > 0 && r.bottom > wr.top && r.top < wr.bottom) {
        ins.bottom = Math.max(ins.bottom, Math.min(wr.height * 0.3, wr.bottom - r.top + 8));
      }
    });
    return ins;
  }

  // 屏幕空间包围盒：几何体 8 个角点 + 可见 CSS2D 标签的实际 DOM 矩形
  function screenBounds() {
    var wrap = $('canvas-wrap');
    var wr = wrap.getBoundingClientRect();
    if (!wr.width || !wr.height) return null;
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    function add(x1, y1, x2, y2) {
      if (x1 < minX) minX = x1;
      if (y1 < minY) minY = y1;
      if (x2 > maxX) maxX = x2;
      if (y2 > maxY) maxY = y2;
    }
    var box = new THREE.Box3().setFromObject(current);
    if (!box.isEmpty()) {
      var mn = box.min, mx = box.max, v = new THREE.Vector3();
      for (var i = 0; i < 8; i++) {
        v.set(i & 1 ? mx.x : mn.x, i & 2 ? mx.y : mn.y, i & 4 ? mx.z : mn.z).project(camera);
        var px = (v.x * 0.5 + 0.5) * wr.width;
        var py = (-v.y * 0.5 + 0.5) * wr.height;
        add(px, py, px, py);
      }
    }
    if (currentMeta) {
      (currentMeta.labels || []).forEach(function (l) {
        if (!l.visible || !l.element) return;
        var r = l.element.getBoundingClientRect();
        if (r.width <= 0 && r.height <= 0) return;
        add(r.left - wr.left, r.top - wr.top, r.right - wr.left, r.bottom - wr.top);
      });
    }
    if (minX === Infinity) return null;
    return { x: minX, y: minY, right: maxX, bottom: maxY, w: maxX - minX, h: maxY - minY };
  }

  function fitView(keepDir) {
    if (!current || !renderer) return;
    var wrap = $('canvas-wrap');
    var w = Math.max(1, wrap.clientWidth), h = Math.max(1, wrap.clientHeight);
    current.updateMatrixWorld(true);
    var box = new THREE.Box3().setFromObject(current);
    // CSS2D 标签不参与 Box3；把标签位置也纳入取景，避免顶部说明被画布裁掉。
    current.traverse(function (o) {
      if (o.isCSS2DObject) {
        var p = new THREE.Vector3();
        o.getWorldPosition(p);
        box.expandByPoint(p);
      }
    });
    if (box.isEmpty()) return;
    var sphere = box.getBoundingSphere(new THREE.Sphere());
    var radius = Math.max(sphere.radius, 1.2);
    var dir;
    if (keepDir && camera.position.distanceTo(controls.target) > 0.0001) {
      dir = camera.position.clone().sub(controls.target).normalize();
    } else {
      dir = (currentMeta && currentMeta.viewDir) ? currentMeta.viewDir.clone() : new THREE.Vector3(1, 0.72, 1.2);
    }
    dir.normalize();
    var fovY = THREE.MathUtils.degToRad(camera.fov * 0.5);
    var tanY = Math.tan(fovY);
    var tanX = tanY * (w / h);
    var dist = radius / Math.sin(fovY) * 1.10;
    placeCamera(sphere.center, dir, dist);
    if (labelRenderer) labelRenderer.render(scene, camera);

    // 安全区：让出左上演示条、右上工具栏和画布内边距；
    // 只在投影后的几何体/标签真的越界时修正（缩放 + 平移），不影响大多数模型。
    var bounds = screenBounds();
    if (!bounds) return;
    var ins = overlayInsets();
    var safe = {
      x: 14,
      y: Math.max(14, ins.top + 2),
      right: w - Math.max(14, ins.right + 2),
      bottom: h - Math.max(14, ins.bottom + 2)
    };
    var safeW = Math.max(80, safe.right - safe.x);
    var safeH = Math.max(80, safe.bottom - safe.y);
    var scale = Math.max(bounds.w / safeW, bounds.h / safeH, 1);
    var bx = (bounds.x + bounds.right) / 2;
    var by = (bounds.y + bounds.bottom) / 2;
    var cx = (safe.x + safe.right) / 2;
    var cy = (safe.y + safe.bottom) / 2;
    if (scale <= 1.0001 && Math.abs(bx - cx) < 1 && Math.abs(by - cy) < 1) return;
    var nd = dist * Math.min(1.45, scale * 1.04);
    var wpx = (2 * dist * tanX) / w;
    var hpx = (2 * dist * tanY) / h;
    var right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
    var up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize();
    var shift = right.multiplyScalar((bx - cx) * wpx).add(up.multiplyScalar(-(by - cy) * hpx));
    placeCamera(sphere.center.clone().add(shift), dir, nd);
  }

  function disposeCurrent() {
    if (!current) return;
    clearDemo();
    scene.remove(current);
    current.traverse(function (o) {
      if (o.isCSS2DObject && o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element);
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        mats.forEach(function (mm) {
          if (!mm) return;
          if (mm.map) mm.map.dispose();
          mm.dispose();
        });
      }
    });
    current = null;
    currentMeta = null;
    countPick = null;
  }

  function ancestorsVisible(obj) {
    var p = obj.parent;
    while (p) {
      if (p.visible === false) return false;
      p = p.parent;
    }
    return true;
  }

  function applyToggles() {
    if (!currentMeta) return;
    (currentMeta.labels || []).forEach(function (l) {
      var on = state.labels && ancestorsVisible(l);
      l.visible = on;
      if (l.element) l.element.style.display = on ? 'block' : 'none';
    });
    if (currentMeta.lone) currentMeta.lone.visible = state.lone;
    if (currentMeta.vsepr) currentMeta.vsepr.visible = state.vsepr;
  }

  function updateToolbar() {
    var hasLone = !!(currentMeta && currentMeta.lone);
    var hasVsepr = !!(currentMeta && currentMeta.vsepr);
    // VSEPR 模型隐藏孤对 = 切到分子构型，此时电子对骨架一并让位，按钮置灰并说明原因
    var vseprBlocked = hasVsepr && hasLone && !state.lone;
    var hasCount = !!(currentMeta && currentMeta.countSites && currentMeta.countSites.length);
    var br = $('btn-rotate'), bl = $('btn-labels'), blo = $('btn-lone'), bv = $('btn-vsepr'), bc = $('btn-count');

    br.classList.toggle('active', state.autoRotate);
    br.querySelector('.ico').textContent = '⟳';
    br.querySelector('.txt').textContent = state.autoRotate ? '暂停旋转' : '自动旋转';
    br.setAttribute('aria-pressed', state.autoRotate ? 'true' : 'false');
    br.setAttribute('aria-label', state.autoRotate ? '暂停自动旋转' : '开启自动旋转');
    br.title = state.autoRotate ? '暂停自动旋转' : '开启自动旋转';

    bl.classList.toggle('active', state.labels);
    bl.querySelector('.txt').textContent = state.labels ? '隐藏标签' : '显示标签';
    bl.setAttribute('aria-pressed', state.labels ? 'true' : 'false');
    bl.setAttribute('aria-label', state.labels ? '隐藏标签' : '显示标签');
    bl.title = state.labels ? '隐藏标签' : '显示标签';

    blo.disabled = !hasLone;
    blo.classList.toggle('active', hasLone && state.lone);
    blo.querySelector('.txt').textContent = hasLone ? (state.lone ? '隐藏孤对' : '显示孤对') : '孤对电子';
    blo.setAttribute('aria-pressed', hasLone && state.lone ? 'true' : 'false');
    blo.title = hasLone ? (state.lone ? '隐藏孤对电子' : '显示孤对电子') : '当前模型不含孤对电子';
    blo.setAttribute('aria-label', hasLone ? (state.lone ? '隐藏孤对电子' : '显示孤对电子') : '孤对电子（当前模型不含）');

    bv.disabled = !hasVsepr || vseprBlocked;
    bv.classList.toggle('active', hasVsepr && !vseprBlocked && state.vsepr);
    bv.querySelector('.txt').textContent = vseprBlocked ? '先显示孤对' : (hasVsepr ? (state.vsepr ? '隐藏骨架' : '显示骨架') : '电子对骨架');
    bv.setAttribute('aria-pressed', hasVsepr && !vseprBlocked && state.vsepr ? 'true' : 'false');
    bv.title = vseprBlocked
      ? '已隐藏孤对电子：模型切到分子构型，电子对骨架暂不显示（重新显示孤对即可恢复）'
      : (hasVsepr ? (state.vsepr ? '隐藏 VSEPR 电子对骨架' : '显示 VSEPR 电子对骨架') : '当前模型未标注电子对骨架');
    bv.setAttribute('aria-label', vseprBlocked ? '电子对骨架（隐藏孤对时不显示）' : (hasVsepr ? (state.vsepr ? '隐藏 VSEPR 电子对骨架' : '显示 VSEPR 电子对骨架') : '电子对骨架（当前模型不适用）'));

    bc.disabled = !hasCount;
    var countOpen = hasCount && !$('count-card').classList.contains('hidden');
    bc.classList.toggle('active', countOpen);
    bc.setAttribute('aria-pressed', countOpen ? 'true' : 'false');
    bc.title = hasCount ? '打开 / 关闭晶胞均摊法面板' : '当前模型不是晶胞模型，没有均摊面板';
    bc.setAttribute('aria-label', hasCount ? '晶胞均摊法' : '晶胞均摊法（当前模型不适用）');

    var bf = $('btn-focus');
    if (bf) {
      var focusOn = document.body.classList.contains('model-focus');
      bf.classList.toggle('active', focusOn);
      bf.querySelector('.txt').textContent = focusOn ? '退出放大' : '放大模型';
      bf.setAttribute('aria-pressed', focusOn ? 'true' : 'false');
      bf.setAttribute('aria-label', focusOn ? '退出放大模型' : '放大模型');
      bf.title = focusOn ? '退出放大（F / Esc）' : '放大模型，隐藏侧栏和知识卡（F）';
    }
  }

  /* 课堂放大：只保留模型画布，隐藏目录与知识卡，适合希沃白板/投影。 */
  function setFocusMode(on) {
    document.body.classList.toggle('model-focus', !!on);
    updateToolbar();
    setTimeout(function () {
      resize();
      fitView(true);
    }, 80);
  }
  function toggleFocusMode() {
    setFocusMode(!document.body.classList.contains('model-focus'));
  }

  // 图例按当前模型实际出现的原子生成，避免固定图例与模型颜色/元素不一致。
  var LEGEND_ORDER = ['H', 'C', 'N', 'O', 'F', 'Cl', 'Na', 'Mg', 'Al', 'Si', 'P', 'S', 'K', 'Ca', 'Fe', 'Cu', 'Zn', 'Ag', 'Cs', 'Be', 'B'];
  function updateLegend() {
    var box = $('legend');
    if (!box) return;
    var found = {}, marks = (currentMeta && currentMeta.marks) ? currentMeta.marks.slice() : [];
    if (current) {
      current.traverse(function (o) {
        if (o.userData && o.userData.legendMark) {
          var mark = o.userData.legendMark;
          if (!marks.some(function (m) { return m.label === mark.label; })) marks.push(mark);
        }
        if (!o.isMesh || !o.userData || !o.userData.el) return;
        var el = o.userData.el;
        if (found[el] || !o.material || !o.material.color) return;
        found[el] = '#' + o.material.color.getHexString();
      });
    }
    var els = Object.keys(found);
    if (!els.length && !marks.length) {
      box.innerHTML = '';
      box.style.display = 'none';
      return;
    }
    els.sort(function (a, b) {
      var ia = LEGEND_ORDER.indexOf(a), ib = LEGEND_ORDER.indexOf(b);
      if (ia < 0) ia = 999;
      if (ib < 0) ib = 999;
      return ia - ib || a.localeCompare(b);
    });
    box.style.display = '';
    var html = els.map(function (el) {
      return '<span class="leg"><i style="background:' + found[el] + '"></i>' + esc(el) + '</span>';
    }).join('');
    html += marks.map(function (m) {
      return '<span class="leg"><i style="background:' + m.color + '"></i>' + esc(m.label) + '</span>';
    }).join('');
    box.innerHTML = html;
  }

  function selectModel(id, opts) {
    var m = BY_ID[id];
    if (!m) return;
    if (!BUILDERS[m.builder]) { showError('模型建模器缺失：' + m.builder); return; }
    opts = opts || {};
    // 如果当前筛选把目标藏起来，先清空筛选，保证链接可达
    if (!modelVisible(m)) {
      state.q = '';
      state.volume = 'all';
      state.filter = 'all';
      syncFilterUI();
      renderNav();
    }
    state.currentId = id;
    state.example = (m.examples && m.examples.length) ? m.examples[0].id : null;
    closeCountPanel(true);
    disposeCurrent();
    try {
      currentMeta = BUILDERS[m.builder](m, state);
      current = currentMeta.group;
      scene.add(current);
    } catch (err) {
      showError('模型加载失败：' + (err && err.message ? err.message : err));
      current = null; currentMeta = null;
      var emptyEl = $('empty-state');
      emptyEl.textContent = '模型加载失败。请从左侧选择其他模型，或刷新页面重试。';
      emptyEl.classList.remove('hidden');
      updateToolbar();
      return;
    }
    var es = $('empty-state');
    es.textContent = '从左侧选择一个模型开始';
    es.classList.add('hidden');
    initDemo(currentMeta);
    renderInfo(m);
    applyToggles();
    updateLegend();
    updateToolbar();
    fitView();
    updateActiveNav(opts.scrollNav !== false);
    if (window.innerWidth < 980 && document.body.classList.contains('side-open')) setSideOpen(false, true);
    try { history.replaceState(null, '', '#model=' + encodeURIComponent(id)); } catch (e) {}
  }

  function rebuildExample() {
    if (!state.currentId) return;
    var m = BY_ID[state.currentId];
    var pos = camera.position.clone(), target = controls.target.clone();
    disposeCurrent();
    try {
      currentMeta = BUILDERS[m.builder](m, state);
      current = currentMeta.group;
      scene.add(current);
    } catch (err) {
      showError('实例切换失败：' + (err && err.message ? err.message : err));
      return;
    }
    initDemo(currentMeta);
    applyToggles();
    updateToolbar();
    updateLegend();
    renderInfo(m);
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
  }

  /* ---------------- 均摊交互 ---------------- */
  var CC_TIP_DEFAULT = '点击「▶ 均摊法演示」，逐位置查看“共用晶胞数 → 贡献分数 → 实际数目”。';
  var COUNT_KIND_ORDER = ['顶点', '棱心', '面心', '体心', '内部', '上下面心'];

  function setCountTip(text) {
    var tip = $('cc-tip');
    if (tip) tip.textContent = text;
  }
  function setCountBody(html) {
    var body = $('cc-body');
    if (body) body.innerHTML = html;
  }
  function syncDock() {
    var card = $('count-card'), vp = $('viewport');
    if (!card || !vp) return;
    vp.style.setProperty('--dock-h', card.classList.contains('hidden') ? '0px' : (card.offsetHeight || 0) + 'px');
  }
  function resetCountPick() {
    if (countPick && countPick.mesh && countPick.mesh.material && countPick.mesh.material.emissive) {
      countPick.mesh.material.emissive.setHex(0x000000);
      countPick.mesh.material.emissiveIntensity = 0;
    }
    countPick = null;
  }
  function clearCountGhosts() {
    if (!countGhost) return;
    if (countGhost.parent) countGhost.parent.remove(countGhost);
    countGhost.traverse(function (o) {
      if (o.isCSS2DObject && o.element && o.element.parentNode) o.element.parentNode.removeChild(o.element);
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    countGhost = null;
  }
  function resetCountDemo() {
    clearCountGhosts();
    countStep = 0;
    countStepsCache = null;
    if (currentMeta && currentMeta.demo) {
      demoState.step = 'all';
      if (currentMeta.demo.update) currentMeta.demo.update(0, demoState);
      refreshDemoControls();
    }
  }
  function countSteps() {
    if (countStepsCache) return countStepsCache;
    if (!currentMeta || !currentMeta.countSites || !currentMeta.countSites.length) return [];
    var map = {}, list = [];
    currentMeta.countSites.forEach(function (s) {
      var key = s.element + '|' + s.kind;
      var st = map[key];
      if (!st) {
        st = { element: s.element, kind: s.kind, n: s.n, share: s.share, text: s.text, count: 0, sub: 0, sites: [] };
        map[key] = st;
        list.push(st);
      }
      st.count++;
      st.sites.push(s);
    });
    list.forEach(function (st) { st.sub = st.count * st.share; });
    list.sort(function (a, b) {
      var ia = COUNT_KIND_ORDER.indexOf(a.kind), ib = COUNT_KIND_ORDER.indexOf(b.kind);
      if (ia < 0) ia = 99;
      if (ib < 0) ib = 99;
      return ia - ib || String(a.element).localeCompare(String(b.element));
    });
    countStepsCache = list;
    return list;
  }
  function fmtCount(n) {
    return Math.abs(n - Math.round(n)) < 1e-6 ? String(Math.round(n)) : n.toFixed(2);
  }
  function countTotals() {
    var totals = {};
    countSteps().forEach(function (s) { totals[s.element] = (totals[s.element] || 0) + s.sub; });
    return totals;
  }
  function isCubicCountModel() {
    var m = BY_ID[state.currentId];
    if (!m) return false;
    if (m.builder === 'cell') return true;
    if (m.builder === 'c60fcc') return true;
    return m.builder === 'metal' && m.args && ['simple', 'bcc', 'fcc'].indexOf(m.args.variant) >= 0;
  }
  function countCellSize() {
    var size = 0;
    (currentMeta && currentMeta.countSites || []).forEach(function (s) {
      var b = s.base;
      if (!b) return;
      size = Math.max(size, Math.abs(b.x) * 2, Math.abs(b.y) * 2, Math.abs(b.z) * 2);
    });
    return size;
  }
  function buildGhostCells(step) {
    if (!isCubicCountModel() || !step || !step.sites.length) return null;
    var size = countCellSize();
    var f = step.sites[0].frac;
    if (!size || !f) return null;
    var axes = [];
    for (var i = 0; i < 3; i++) {
      var v = f[i];
      if (v < 1e-6) axes.push([-1, 0]);
      else if (v > 1 - 1e-6) axes.push([1, 0]);
      else axes.push([0]);
    }
    var root = new THREE.Group();
    axes[0].forEach(function (a) { axes[1].forEach(function (b) { axes[2].forEach(function (c) {
      if (a === 0 && b === 0 && c === 0) return;
      var geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(size, size, size));
      var mat = new THREE.LineDashedMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.42, dashSize: 0.12, gapSize: 0.09, depthTest: false });
      var cell = new THREE.LineSegments(geo, mat);
      cell.computeLineDistances();
      cell.position.set(a * size, b * size, c * size);
      cell.renderOrder = 15;
      root.add(cell);
    }); }); });
    if (root.children.length) {
      var div = document.createElement('div');
      div.className = 'lbl note-lbl';
      div.textContent = '被 ' + step.n + ' 个晶胞共用';
      var lb = new THREE.CSS2DObject(div);
      var p = step.sites[0].base;
      lb.position.set(p.x, p.y + size * 0.38, p.z);
      root.add(lb);
    }
    return root.children.length ? root : null;
  }
  function updateCountButton() {
    var btn = $('cc-demo');
    if (!btn) return;
    var n = countSteps().length;
    if (!countStep || !n) btn.textContent = '▶ 均摊法演示';
    else if (countStep <= n) btn.textContent = countStep >= n ? '查看汇总 ▸' : '下一步 ▸（' + countStep + '/' + n + '）';
    else btn.textContent = '↺ 重新演示';
  }
  function renderCountPanel() {
    var steps = countSteps(), n = steps.length;
    if (!n) {
      setCountTip('当前模型没有可均摊的粒子。');
      setCountBody('');
      return;
    }
    if (!countStep) {
      setCountTip(CC_TIP_DEFAULT);
      setCountBody('<div class="cc-rule">顶点 1/8 · 棱心 1/4 · 面心 1/2 · 体心 1（六方棱柱顶点为 1/6）</div>' +
        '<div class="cc-hint">按「均摊法演示」逐步查看；也可以直接点击晶胞中的粒子，单看该位置。</div>');
      updateCountButton();
      return;
    }
    var h = '<div class="cc-steps"><div class="cc-strow head"><div>位置</div><div>被几个晶胞共用</div><div>贡献分数</div><div>实际数目</div></div>';
    steps.forEach(function (st, i) {
      var cls = countStep > n ? 'done' : (i + 1 < countStep ? 'done' : (i + 1 === countStep ? 'active' : ''));
      h += '<div class="cc-strow ' + cls + '">' +
        '<div>' + esc(st.kind) + '的 ' + esc(st.element) + '（' + st.count + ' 个）</div>' +
        '<div>' + st.n + ' 个晶胞</div>' +
        '<div>每个占 <b>' + esc(st.text) + '</b></div>' +
        '<div class="num">' + st.count + ' × ' + esc(st.text) + ' = ' + fmtCount(st.sub) + '</div>' +
        '</div>';
    });
    if (countStep > n) {
      var totals = countTotals();
      Object.keys(totals).forEach(function (el) {
        h += '<div class="cc-strow done"><div><b>' + esc(el) + ' 合计</b></div><div>—</div><div>—</div><div class="num"><b>' + fmtCount(totals[el]) + ' 个</b></div></div>';
      });
    }
    h += '</div>';
    if (countStep <= n) {
      var st = steps[countStep - 1];
      setCountTip('第 ' + countStep + ' / ' + n + ' 步：' + st.kind + '的 ' + st.element);
      h += '<div class="cc-hint">第 ' + countStep + ' 步：高亮' + esc(st.kind) + '的 ' + esc(st.element) +
        '。该位置被 <b>' + st.n + '</b> 个晶胞共用 → 每个晶胞占 <b>' + esc(st.text) + '</b>；' +
        '晶胞中共有 ' + st.count + ' 个，贡献 ' + st.count + ' × ' + esc(st.text) + ' = <b>' + fmtCount(st.sub) + '</b>。</div>';
    } else {
      var totalText = Object.keys(totals).map(function (el) { return el + ' ' + fmtCount(totals[el]) + ' 个'; }).join('，');
      setCountTip('均摊汇总');
      h += '<div class="cc-hint">汇总：' + esc(totalText) + '。</div>';
    }
    setCountBody(h);
    updateCountButton();
  }
  function setCountStep(step, doFit) {
    var n = countSteps().length;
    if (!n) return;
    clearCountGhosts();
    countStep = Math.max(0, Math.min(n + 1, step));
    if (currentMeta && currentMeta.demo) {
      demoState.step = (countStep >= 1 && countStep <= n) ? countSteps()[countStep - 1].kind : 'all';
      if (currentMeta.demo.update) currentMeta.demo.update(0, demoState);
      refreshDemoControls();
    }
    if (countStep >= 1 && countStep <= n) {
      var root = buildGhostCells(countSteps()[countStep - 1]);
      if (root) {
        current.add(root);
        countGhost = root;
      }
    }
    renderCountPanel();
    if (doFit) fitView(true);
  }
  function advanceCountDemo() {
    var n = countSteps().length;
    if (!n) return;
    var next;
    if (!countStep) next = 1;
    else if (countStep <= n) next = countStep + 1;
    else next = 1;
    setCountStep(next, true);
  }
  function openCount() {
    var card = $('count-card');
    resetCountDemo();
    resetCountPick();
    card.classList.remove('hidden');
    $('viewport').classList.add('count-on');
    syncDock();
    renderCountPanel();
    updateToolbar();
    fitView(true);
  }
  function closeCountPanel(skipFit) {
    resetCountPick();
    resetCountDemo();
    var card = $('count-card');
    if (card) card.classList.add('hidden');
    $('viewport').classList.remove('count-on');
    syncDock();
    updateToolbar();
    if (!skipFit) fitView(true);
  }
  function resetCountPanel() {
    resetCountPick();
    resetCountDemo();
    renderCountPanel();
    syncDock();
    updateToolbar();
    fitView(true);
  }
  function pickSite(e) {
    if (!currentMeta || !currentMeta.countSites || !currentMeta.countSites.length) return;
    var rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    scene.updateMatrixWorld(true);
    var meshes = currentMeta.countSites.map(function (s) { return s.mesh; });
    var hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return;
    var site = hits[0].object.userData.siteData;
    if (!site) return;
    if (countStep || countGhost) {
      resetCountDemo();
      updateCountButton();
    }
    resetCountPick();
    countPick = site;
    if (site.mesh.material && site.mesh.material.emissive) {
      site.mesh.material.emissive.setHex(0x2244aa);
      site.mesh.material.emissiveIntensity = 0.55;
    }
    var nText = site.n === 1 ? '完全属于该晶胞' : '被 ' + site.n + ' 个晶胞共用';
    setCountTip('单个粒子：' + site.kind + '的 ' + site.element);
    setCountBody(
      '<div class="cc-row"><b>' + esc(site.element) + '</b> · ' + esc(site.kind) + '</div>' +
      '<div class="cc-row">' + nText + '</div>' +
      '<div class="cc-row">贡献分数：<b>' + esc(site.text) + '</b></div>' +
      '<div class="cc-hint">再点「汇总」查看整个晶胞的粒子数。</div>'
    );
  }
  function sumSites() {
    var n = countSteps().length;
    if (!n) return;
    setCountStep(n + 1, true);
  }

  /* ---------------- 自查清单 ---------------- */
  function initChecklist() {
    var grid = $('cl-grid');
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem('chem3d-checklist') || '{}') || {}; } catch (e) { saved = {}; }
    var html = '';
    CHECKLIST.forEach(function (c, i) {
      var id = 'cl-' + i;
      html += '<div class="cl-item"><input type="checkbox" id="' + id + '" data-key="' + i + '"' + (saved[i] ? ' checked' : '') + '>' +
        '<label for="' + id + '">' + esc(c.text) + '</label>' +
        '<button class="cl-link" data-target="' + esc(c.target) + '" type="button">查看</button></div>';
    });
    grid.innerHTML = html;
    grid.addEventListener('change', function (e) {
      if (!e.target || e.target.type !== 'checkbox') return;
      var obj = {};
      grid.querySelectorAll('input[type="checkbox"]').forEach(function (x) { if (x.checked) obj[x.getAttribute('data-key')] = true; });
      try { localStorage.setItem('chem3d-checklist', JSON.stringify(obj)); } catch (err) {}
    });
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('.cl-link');
      if (b) selectModel(b.getAttribute('data-target'));
    });
  }

  /* ---------------- 弹窗、侧栏、工具栏 ---------------- */
  function setSideOpen(open, moveFocus) {
    var isOpen = !!open;
    document.body.classList.toggle('side-open', isOpen);
    var menu = $('menu-btn');
    if (menu) menu.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    if (!moveFocus) return;
    if (isOpen) {
      var close = $('side-close');
      if (close) setTimeout(function () { try { close.focus(); } catch (e) {} }, 40);
    } else if (menu) {
      try { menu.focus(); } catch (e) {}
    }
  }

  function initUI() {
    // 五册下拉
    VOLUMES.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v.id; o.textContent = v.name;
      volumeEl.appendChild(o);
    });
    // 类型筛选
    var chips = '';
    FILTERS.forEach(function (f) {
      chips += '<button class="chip' + (f.id === 'all' ? ' active' : '') + '" data-filter="' + f.id + '" type="button">' + esc(f.label) + '</button>';
    });
    typebar.innerHTML = chips;
    // 类型下拉（窄屏替代类型条，选项与 chips 完全一致）
    if (typeEl) {
      FILTERS.forEach(function (f) {
        var o = document.createElement('option');
        o.value = f.id; o.textContent = f.label;
        typeEl.appendChild(o);
      });
      typeEl.addEventListener('change', function () {
        state.filter = typeEl.value;
        syncFilterUI();
        renderNav();
      });
    }
    syncFilterUI();

    searchEl.addEventListener('input', function () {
      state.q = searchEl.value.trim();
      updateFilterButtons();
      renderNav();
    });
    volumeEl.addEventListener('change', function () {
      state.volume = volumeEl.value;
      syncFilterUI();
      renderNav();
    });
    var searchClearBtn = $('search-clear');
    if (searchClearBtn) searchClearBtn.addEventListener('click', function () {
      state.q = '';
      searchEl.value = '';
      syncFilterUI();
      renderNav();
      searchEl.focus();
    });
    var resetFiltersBtn = $('reset-filters');
    if (resetFiltersBtn) resetFiltersBtn.addEventListener('click', function () { resetFilters(false); });
    typebar.addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      state.filter = b.getAttribute('data-filter');
      syncFilterUI();
      renderNav();
    });
    nav.addEventListener('click', function (e) {
      var act = e.target.closest('[data-act]');
      if (act) {
        var a = act.getAttribute('data-act');
        if (a === 'clear-search') {
          state.q = '';
          searchEl.value = '';
          syncFilterUI();
          renderNav();
          searchEl.focus();
        } else if (a === 'reset-filters') {
          resetFilters(true);
        }
        return;
      }
      var b = e.target.closest('.model-btn');
      if (b) selectModel(b.getAttribute('data-id') || b.getAttribute('data-target'));
    });
    $('info-examples').addEventListener('click', function (e) {
      var b = e.target.closest('.ex-chip');
      if (!b) return;
      state.example = b.getAttribute('data-example');
      rebuildExample();
    });
    $('info-links').addEventListener('click', function (e) {
      var b = e.target.closest('.link-btn');
      if (b) selectModel(b.getAttribute('data-target'));
    });

    $('btn-rotate').addEventListener('click', function () {
      state.autoRotate = !state.autoRotate;
      controls.autoRotate = state.autoRotate;
      updateToolbar();
    });
    $('btn-reset').addEventListener('click', fitView);
    $('btn-focus').addEventListener('click', toggleFocusMode);
    $('btn-labels').addEventListener('click', function () {
      state.labels = !state.labels;
      applyToggles(); updateToolbar();
      // 重新显示标签时保角取景，避免长说明标签被画布裁掉
      if (state.labels) fitView(true);
    });
    $('btn-lone').addEventListener('click', function () {
      state.lone = !state.lone;
      applyToggles(); updateToolbar();
    });
    $('btn-vsepr').addEventListener('click', function () {
      state.vsepr = !state.vsepr;
      applyToggles(); updateToolbar();
    });
    $('btn-count').addEventListener('click', function () {
      if (!currentMeta || !currentMeta.countSites || !currentMeta.countSites.length) return;
      if ($('count-card').classList.contains('hidden')) openCount();
      else closeCountPanel();
    });
    $('cc-close').addEventListener('click', function () { closeCountPanel(); });
    $('cc-demo').addEventListener('click', advanceCountDemo);
    $('cc-reset').addEventListener('click', resetCountPanel);
    $('cc-sum').addEventListener('click', sumSites);

    $('expand-all').addEventListener('click', function () {
      state.openAll = true; renderNav();
    });
    $('collapse-all').addEventListener('click', function () {
      state.openAll = false; renderNav();
    });

    $('menu-btn').addEventListener('click', function () {
      setSideOpen(!document.body.classList.contains('side-open'), true);
    });
    $('scrim').addEventListener('click', function () { setSideOpen(false, true); });
    var sideClose = $('side-close');
    if (sideClose) sideClose.addEventListener('click', function () { setSideOpen(false, true); });

    // 使用说明
    var modalBack = $('modal-back');
    var modalLastFocus = null;
    function openModal() {
      modalLastFocus = document.activeElement;
      modalBack.classList.remove('hidden');
      var c = $('modal-close');
      if (c) { try { c.focus(); } catch (e) {} }
    }
    function closeModal() {
      if (!modalBack || modalBack.classList.contains('hidden')) return;
      modalBack.classList.add('hidden');
      if (modalLastFocus && modalLastFocus.focus) { try { modalLastFocus.focus(); } catch (e) {} }
    }
    $('help-btn').addEventListener('click', openModal);
    var helpSide = $('help-btn-side');
    if (helpSide) helpSide.addEventListener('click', openModal);
    $('modal-close').addEventListener('click', closeModal);
    modalBack.addEventListener('click', function (e) { if (e.target === modalBack) closeModal(); });
    modalBack.addEventListener('keydown', function (e) {
      if (e.key === 'Tab') { e.preventDefault(); var c = $('modal-close'); if (c) c.focus(); }
    });
    var errClose = $('err-close');
    if (errClose) errClose.addEventListener('click', function () { errBox.style.display = 'none'; });

    document.addEventListener('keydown', function (e) {
      var ae = document.activeElement;
      if (e.key === 'Escape') {
        if (!modalBack.classList.contains('hidden')) { closeModal(); return; }
        if (document.body.classList.contains('model-focus')) { setFocusMode(false); return; }
        if (document.body.classList.contains('side-open')) { setSideOpen(false, true); return; }
        if (ae === searchEl && searchEl.value) {
          state.q = ''; searchEl.value = '';
          syncFilterUI(); renderNav();
          e.preventDefault();
          return;
        }
        if ($('checklist').open) { $('checklist').open = false; return; }
        return;
      }
      if (isTypingTarget(ae)) return;
      if (e.key === 'f' || e.key === 'F') { e.preventDefault(); toggleFocusMode(); }
      if (e.key === 'r' || e.key === 'R') fitView();
      if (e.code === 'Space' && currentMeta && currentMeta.demo && !(ae && ae.tagName === 'BUTTON')) {
        e.preventDefault();
        demoPlaying = !demoPlaying;
        updateDemoButtons();
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        var list = visibleModels();
        if (!list.length) return;
        var idx = -1;
        for (var i = 0; i < list.length; i++) if (list[i].id === state.currentId) { idx = i; break; }
        if (idx < 0) idx = 0;
        var next = e.key === 'ArrowRight' ? (idx + 1) % list.length : (idx - 1 + list.length) % list.length;
        selectModel(list[next].id);
      }
    });

    // 图例
    updateLegend();

    initChecklist();
    bindDemoEvents();
  }

  /* ---------------- 启动 ---------------- */
  function webglAvailable() {
    try {
      var c = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (e) { return false; }
  }

  function bootFail(title, detail) {
    boot.innerHTML = '<div class="boot-error"><div class="boot-mark">!</div><strong>' + esc(title) + '</strong><p>' + detail + '</p>' +
      '<div class="boot-actions"><button id="boot-retry" type="button">刷新重试</button></div></div>';
    var btn = $('boot-retry');
    if (btn) btn.onclick = function () { location.reload(); };
  }

  function bootStart() {
    if (!window.THREE) {
      bootFail('3D 引擎没有加载成功', '本文件应内联 Three.js。请确认打开的是构建生成的《高中化学3D模型库.html》或 index.html；如果文件不完整，请重新运行 node build.mjs。');
      return;
    }
    if (!THREE.OrbitControls || !THREE.CSS2DRenderer) {
      bootFail('3D 组件不完整', '缺少 OrbitControls 或 CSS2DRenderer。请重新运行 node build.mjs 生成完整文件。');
      return;
    }
    if (!webglAvailable()) {
      bootFail('这台设备无法使用 WebGL 进行 3D 渲染', '可尝试：① 在浏览器设置中开启“使用硬件加速”；② 换用最新版 Edge / Chrome；③ 更新显卡驱动。' +
        '<br>3D 视图不可用时，模型参数与知识边界仍保存在源文件和右侧信息卡中。');
      return;
    }
    // 尊重系统的“减少动态效果”设置
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) state.autoRotate = false;
    } catch (e) {}
    try {
      initUI();
      initThree();
    } catch (err) {
      bootFail('3D 引擎初始化失败', '错误信息：' + esc(err && err.message ? err.message : err) +
        '<br>请刷新重试；若持续失败，请在浏览器中开启硬件加速或更换浏览器。');
      return;
    }
    var initial = null;
    var m = /model=([^&]+)/.exec(location.hash || '');
    if (m) { try { initial = decodeURIComponent(m[1]); } catch (e) {} }
    if (!initial || !BY_ID[initial]) initial = BY_ID['xb2-vsepr-h2o'] ? 'xb2-vsepr-h2o' : ALL[0].id;
    renderNav();
    selectModel(initial);
    boot.style.display = 'none';
  }

  window.__chem3d = {
    select: selectModel,
    models: ALL,
    get current() { return state.currentId; },
    get meta() { return currentMeta; },
    get state() { return state; },
    get demo() { return { state: demoState, time: demoTime, playing: demoPlaying }; },
    // 调试/截图用：把演示时间拨到指定位置（不改变正常播放逻辑）
    setDemoTime: function (t) {
      demoTime = Math.max(0, Number(t) || 0);
      if (currentMeta && currentMeta.demo && currentMeta.demo.update) currentMeta.demo.update(demoTime, demoState);
    },
    sum: sumSites,
    rebuild: rebuildExample
  };

  window.addEventListener('error', function (e) {
    if (e && e.message && e.message !== 'Script error.') showError(e.message);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootStart);
  else bootStart();
})();
