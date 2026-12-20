/* ============================================================
   建模层：几何、原子、键、标签、晶胞、装置
   依赖全局 THREE（r128 UMD）与 CSS2DRenderer
   ============================================================ */
/* global THREE */

const COLORS = {
  H: 0xdde4ee, C: 0x3b4658, N: 0x3b5bdb, O: 0xef4444, F: 0x22c55e,
  Cl: 0x16a34a, Na: 0x8b5cf6, Mg: 0x84cc16, Si: 0xd6a46a, P: 0xf59e0b,
  S: 0xeab308, Cu: 0xc2410c, Fe: 0xb45309, Ag: 0x94a3b8, Cs: 0x7c3aed,
  Zn: 0x64748b, Be: 0x0f766e, B: 0xdb2777, K: 0x8b5cf6
};
const RADII = {
  H: 0.20, C: 0.32, N: 0.34, O: 0.34, F: 0.30, Cl: 0.42, Na: 0.46,
  Mg: 0.42, Si: 0.42, P: 0.44, S: 0.44, Cu: 0.46, Fe: 0.46, Ag: 0.48,
  Cs: 0.56, Zn: 0.44, Be: 0.32, B: 0.32
};
const BOND_COLOR = 0x8b95a7;
const ACCENT = 0x2f5bd3;

/* ---------- 基础材质、标签 ---------- */
function mat(color, opts) {
  const o = opts || {};
  return new THREE.MeshStandardMaterial({
    color: color, roughness: o.roughness == null ? 0.44 : o.roughness,
    metalness: o.metalness == null ? 0.04 : o.metalness,
    transparent: !!o.transparent, opacity: o.opacity == null ? 1 : o.opacity,
    depthWrite: o.depthWrite == null ? true : o.depthWrite,
    side: o.side || THREE.FrontSide,
    emissive: o.emissive == null ? 0x000000 : o.emissive,
    emissiveIntensity: o.emissiveIntensity == null ? 0 : o.emissiveIntensity
  });
}

function label(text, pos, cls) {
  const div = document.createElement('div');
  div.className = 'lbl ' + (cls || '');
  div.textContent = text;
  const obj = new THREE.CSS2DObject(div);
  obj.position.set(pos[0], pos[1], pos[2]);
  obj.userData.baseDisplay = 'block';
  return obj;
}

function addLabel(parent, text, pos, cls) {
  const l = label(text, pos, cls);
  parent.add(l);
  return l;
}

/* 需要下标（p_x / p_y / p_z）等排版时用 HTML 标签，保证三个方向写法一致 */
function addHtmlLabel(parent, html, pos, cls) {
  const div = document.createElement('div');
  div.className = 'lbl ' + (cls || '');
  div.innerHTML = html;
  const obj = new THREE.CSS2DObject(div);
  obj.position.set(pos[0], pos[1], pos[2]);
  obj.userData.baseDisplay = 'block';
  parent.add(obj);
  return obj;
}

/* ---------- 原子 ---------- */
function addAtom(parent, el, p, opt) {
  const o = opt || {};
  const color = o.color == null ? (COLORS[el] == null ? 0x888888 : COLORS[el]) : o.color;
  const r = o.r == null ? (RADII[el] == null ? 0.32 : RADII[el]) : o.r;
  const geo = new THREE.SphereGeometry(r, 26, 18);
  const m = new THREE.Mesh(geo, mat(color, { roughness: 0.38, metalness: 0.05 }));
  m.position.set(p[0], p[1], p[2]);
  m.userData.el = el;
  if (o.data) Object.assign(m.userData, o.data);
  parent.add(m);

  if (o.outline !== false && r > 0.12) {
    const shell = new THREE.Mesh(
      new THREE.SphereGeometry(r * 1.035, 20, 14),
      new THREE.MeshBasicMaterial({ color: 0x142033, side: THREE.BackSide, transparent: true, opacity: 0.16, depthWrite: false })
    );
    shell.position.copy(m.position);
    parent.add(shell);
  }

  if (o.label) {
    const l = addLabel(parent, o.label, [p[0], p[1] + r + (o.labelGap == null ? 0.26 : o.labelGap), p[2]], o.labelClass || 'atom-lbl');
    l.userData.atom = m;
  }
  return m;
}

/* ---------- 键 ---------- */
function addBond(parent, a, b, opt) {
  const o = opt || {};
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  if (len < 1e-6) return;
  const order = o.order || 1;
  const radius = o.r == null ? 0.082 : o.r;
  const color = o.color == null ? BOND_COLOR : o.color;
  const d = dir.clone().normalize();

  let perp;
  if (o.offsetDir) {
    perp = new THREE.Vector3(o.offsetDir[0], o.offsetDir[1], o.offsetDir[2]).normalize();
  } else if (Math.abs(d.z) < 0.22) {
    perp = new THREE.Vector3(-d.y, d.x, 0).normalize();
  } else {
    const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    perp = new THREE.Vector3().crossVectors(d, up).normalize();
  }
  const offs = order === 1 ? [0] : (order === 2 ? [-0.085, 0.085] : [-0.13, 0, 0.13]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  offs.forEach(function (off) {
    const geo = new THREE.CylinderGeometry(radius, radius, len, 14, 1, false);
    const m = new THREE.Mesh(geo, mat(color, { roughness: 0.55, metalness: 0.02 }));
    m.position.copy(va).add(vb).multiplyScalar(0.5).add(perp.clone().multiplyScalar(off));
    m.quaternion.copy(q);
    parent.add(m);
  });
}

/* ---------- 会随动画伸长/转向的键（加聚、缩聚的过程演示用） ---------- */
function makeDynBond(parent, r, color) {
  const geo = new THREE.CylinderGeometry(r == null ? 0.07 : r, r == null ? 0.07 : r, 1, 12, 1, false);
  geo.translate(0, 0.5, 0);
  const m = new THREE.Mesh(geo, mat(color == null ? BOND_COLOR : color, { roughness: 0.55, transparent: true }));
  parent.add(m);
  return m;
}

function setDynBond(m, a, b) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const d = vb.clone().sub(va);
  const len = d.length();
  m.position.copy(va);
  m.scale.set(1, Math.max(0.0001, len), 1);
  if (len > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
}

function addDashedBond(parent, a, b, color, opts) {
  const o = opts || {};
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const geo = new THREE.BufferGeometry().setFromPoints([va, vb]);
  const line = new THREE.Line(geo, new THREE.LineDashedMaterial({
    color: color == null ? 0x6b7a91 : color,
    dashSize: o.dash == null ? 0.13 : o.dash,
    gapSize: o.gap == null ? 0.10 : o.gap,
    transparent: true, opacity: o.opacity == null ? 0.8 : o.opacity
  }));
  line.computeLineDistances();
  parent.add(line);
  return line;
}

function addLine(parent, points, color, opacity) {
  const geo = new THREE.BufferGeometry().setFromPoints(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: color == null ? 0x8a94a6 : color, transparent: true, opacity: opacity == null ? 0.5 : opacity }));
  parent.add(line);
  return line;
}

/* ---------- 多面体骨架 ---------- */
function addPolyhedron(parent, points, color, opacity) {
  const g = new THREE.Group();
  let min = Infinity;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = points[i].distanceTo(points[j]);
      if (d > 1e-6 && d < min) min = d;
    }
  }
  if (!isFinite(min)) return g;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = points[i].distanceTo(points[j]);
      if (d <= min * 1.3) addLine(g, [points[i].toArray(), points[j].toArray()], color, opacity);
    }
  }
  parent.add(g);
  return g;
}

/* ---------- 孤对电子 ---------- */
function addLonePair(parent, pos, dir, opts) {
  const o = opts || {};
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const g = new THREE.Group();
  const p = new THREE.Vector3(pos[0], pos[1], pos[2]);
  const cloud = new THREE.Mesh(
    new THREE.SphereGeometry(1, 18, 12),
    new THREE.MeshBasicMaterial({ color: o.color == null ? 0xa21caf : o.color, transparent: true, opacity: o.opacity == null ? 0.34 : o.opacity, depthWrite: false })
  );
  cloud.scale.set(0.30, 0.30, 0.52);
  cloud.position.copy(p).add(d.clone().multiplyScalar(0.25));
  cloud.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
  g.add(cloud);

  const perp = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  [-1, 1].forEach(function (s) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), new THREE.MeshBasicMaterial({ color: o.electronColor == null ? 0x5b3bd6 : o.electronColor }));
    e.position.copy(p).add(d.clone().multiplyScalar(0.30)).add(perp.clone().multiplyScalar(0.13 * s));
    g.add(e);
  });

  if (o.label) addLabel(g, o.label, [p.x + d.x * 0.55, p.y + d.y * 0.55 + 0.2, p.z + d.z * 0.55], 'lone-lbl');
  parent.add(g);
  return g;
}

/* ---------- 轨道瓣 ---------- */
function addLobe(parent, center, dir, len, rad, color, opts) {
  const o = opts || {};
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const c = new THREE.Vector3(center[0], center[1], center[2]);
  const g = new THREE.Group();
  const lobe = new THREE.Mesh(
    new THREE.SphereGeometry(1, 22, 14),
    new THREE.MeshStandardMaterial({
      color: color, transparent: true, opacity: o.opacity == null ? 0.42 : o.opacity,
      roughness: 0.28, metalness: 0.02, depthWrite: false
    })
  );
  lobe.scale.set(rad, rad, len * 0.58);
  lobe.position.copy(c).add(d.clone().multiplyScalar(len * 0.48));
  lobe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
  g.add(lobe);

  if (o.back !== false) {
    const back = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 10),
      new THREE.MeshStandardMaterial({ color: color, transparent: true, opacity: (o.opacity || 0.5) * 0.45, roughness: 0.3, depthWrite: false })
    );
    back.scale.set(rad * 0.42, rad * 0.42, len * 0.18);
    back.position.copy(c).sub(d.clone().multiplyScalar(len * 0.14));
    back.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d);
    g.add(back);
  }
  parent.add(g);
  return g;
}

function addPOrbital(parent, center, dir, len, rad, color, opts) {
  const o = opts || {};
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const g = new THREE.Group();
  [1, -1].forEach(function (s) {
    const lobe = new THREE.Mesh(
      new THREE.SphereGeometry(1, 20, 12),
      new THREE.MeshStandardMaterial({
        color: color, transparent: true, opacity: o.opacity == null ? 0.42 : o.opacity,
        roughness: 0.3, depthWrite: false
      })
    );
    lobe.scale.set(rad, rad, len * 0.42);
    lobe.position.copy(new THREE.Vector3(center[0], center[1], center[2])).add(d.clone().multiplyScalar(s * len * 0.48));
    lobe.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.clone().multiplyScalar(s));
    g.add(lobe);
  });
  parent.add(g);
  return g;
}

/* ---------- 轨道中的电子（自旋箭头 + 电子点） ---------- */
function addSpinElectron(parent, center, dir, dist, opts) {
  const o = opts || {};
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  const c = new THREE.Vector3(center[0], center[1], center[2]);
  const p = c.clone().add(d.clone().multiplyScalar(dist == null ? 0.96 : dist));
  const color = o.color == null ? 0xb45309 : o.color;
  const g = new THREE.Group();
  const dot = new THREE.Mesh(new THREE.SphereGeometry(o.r == null ? 0.085 : o.r, 12, 10), new THREE.MeshBasicMaterial({ color: color }));
  dot.position.copy(p);
  g.add(dot);
  // 自旋箭头（向上）——只表示“有 1 个电子”，不表示电子位置固定
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.24, 6), new THREE.MeshBasicMaterial({ color: color }));
  shaft.position.copy(p).add(new THREE.Vector3(0, 0.17, 0));
  g.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.11, 10), new THREE.MeshBasicMaterial({ color: color }));
  head.position.copy(p).add(new THREE.Vector3(0, 0.34, 0));
  g.add(head);
  if (o.label) addLabel(g, o.label, [p.x + 0.12, p.y + 0.5, p.z], 'orb-lbl');
  parent.add(g);
  return g;
}

/* ---------- 角度弧 ---------- */
function addAngleArc(parent, center, p1, p2, radius, text, color) {
  const c = new THREE.Vector3(center[0], center[1], center[2]);
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]).sub(c).normalize();
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]).sub(c).normalize();
  let normal = new THREE.Vector3().crossVectors(v1, v2);
  if (normal.lengthSq() < 1e-8) return;
  normal.normalize();
  const angle = v1.angleTo(v2);
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const a = angle * i / 24;
    const v = v1.clone().applyAxisAngle(normal, a).multiplyScalar(radius).add(c);
    pts.push([v.x, v.y, v.z]);
  }
  addLine(parent, pts, color == null ? 0x4b6bb5 : color, 0.9);
  if (!text) return;
  const mid = v1.clone().add(v2).normalize().multiplyScalar(radius * 1.16).add(c);
  addLabel(parent, text, [mid.x, mid.y, mid.z], 'angle-lbl');
}

/* ---------- 居中与结果 ---------- */
function centerGroup(group) {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return group;
  const c = box.getCenter(new THREE.Vector3());
  group.position.set(-c.x, -c.y, -c.z);
  return group;
}

function result(group, opts) {
  const o = opts || {};
  const labels = [];
  group.traverse(function (obj) {
    if (obj.isCSS2DObject) labels.push(obj);
  });
  return {
    group: group,
    labels: labels,
    lone: o.lone || null,
    vsepr: o.vsepr || null,
    countSites: o.countSites || [],
    examples: o.examples || null,
    viewDir: o.viewDir || null,
    note: o.note || null,
    demo: o.demo || null,
    marks: o.marks || null
  };
}

/* ---------- 成组显隐 / 整体淡入淡出 ----------
   CSS2DRenderer 只检查标签自身的 visible，不看父级，
   所以任何“整组开关”都必须同步标签，否则会留下“幽灵文字”。 */
function chainVisible(obj, root) {
  // 从父级开始检查：标签自身的 visible 已被 syncLabels 改写，不能作为判断依据，
  // 否则标签一旦被隐藏就再也回不来。
  let p = obj.parent;
  while (p) {
    if (p.visible === false) return false;
    if (p === root) return true;
    p = p.parent;
  }
  return true;
}

function syncLabels(root) {
  if (!root) return;
  root.traverse(function (o) {
    if (!o.isCSS2DObject) return;
    const on = chainVisible(o, root);
    o.visible = on;
    if (!on && o.element) o.element.style.display = 'none';
  });
}

function setGroupVisible(root, on) {
  if (!root) return;
  root.visible = !!on;
  syncLabels(root);
}

function fadeTree(root, f) {
  if (!root) return;
  const k = Math.max(0, Math.min(1, f));
  root.visible = k > 0.012;
  root.traverse(function (o) {
    if (o.material) {
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(function (mm) {
        if (!mm) return;
        if (mm.userData.__bop == null) mm.userData.__bop = mm.opacity == null ? 1 : mm.opacity;
        mm.transparent = true;
        mm.opacity = mm.userData.__bop * k;
        if (mm.depthWrite !== undefined) mm.depthWrite = k > 0.92;
      });
    }
  });
  syncLabels(root);
  root.traverse(function (o) {
    if (o.isCSS2DObject && o.element) o.element.style.opacity = String(k);
  });
}

/* ============================================================
   必修第一册
   ============================================================ */

function atomShells() {
  const g = new THREE.Group();
  const shells = [
    { el: 'Na', x: -3.4, counts: [2, 8, 1], label: 'Na' },
    { el: 'Cl', x: 3.4, counts: [2, 8, 7], label: 'Cl' }
  ];
  shells.forEach(function (s) {
    const nucleus = addAtom(g, s.el === 'Na' ? 'Na' : 'Cl', [s.x, 0, 0], { r: 0.42, color: s.el === 'Na' ? 0x8b5cf6 : 0x16a34a, label: s.label, labelClass: 'atom-lbl' });
    const radii = [0.85, 1.45, 2.05];
    s.counts.forEach(function (n, idx) {
      const r = radii[idx];
      const wire = new THREE.Mesh(
        new THREE.SphereGeometry(r, 20, 14),
        new THREE.MeshBasicMaterial({ color: 0x6d8ac9, wireframe: true, transparent: true, opacity: 0.22 })
      );
      wire.position.set(s.x, 0, 0);
      g.add(wire);
      // 斐波那契球面均匀取点
      for (let i = 0; i < n; i++) {
        const y = 1 - (i + 0.5) * 2 / n;
        const rad = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = Math.PI * (3 - Math.sqrt(5)) * i;
        const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
        e.position.set(s.x + Math.cos(theta) * rad * r, y * r, Math.sin(theta) * rad * r);
        g.add(e);
      }
      if (idx === 0) addLabel(g, 'K', [s.x - r - 0.25, 0.15, 0], 'shell-lbl');
      if (idx === 1) addLabel(g, 'L', [s.x - r - 0.25, 0.15, 0], 'shell-lbl');
      if (idx === 2) addLabel(g, 'M', [s.x - r - 0.25, 0.15, 0], 'shell-lbl');
    });
    addLabel(g, s.el === 'Na' ? '2, 8, 1' : '2, 8, 7', [s.x, -2.55, 0], 'note-lbl');
  });
  addLabel(g, '电子层示意 · 不是电子运动轨迹', [0, 2.75, 0], 'note-lbl');
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.25, 1) });
}

function ionNaCl() {
  const g = new THREE.Group();
  const n = 3, gap = 1.65, r = 0.48;
  const pos = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      for (let k = 0; k < n; k++) {
        const x = (i - 1) * gap, y = (j - 1) * gap, z = (k - 1) * gap;
        const isNa = (i + j + k) % 2 === 0;
        const el = isNa ? 'Na' : 'Cl';
        pos.push([x, y, z]);
        addAtom(g, el, [x, y, z], {
          r: isNa ? 0.42 : 0.50,
          color: isNa ? 0x8b5cf6 : 0x16a34a,
          label: false
        });
      }
    }
  }
  // 最近邻连线
  for (let i = 0; i < pos.length; i++) {
    for (let j = i + 1; j < pos.length; j++) {
      const d = Math.abs(pos[i][0] - pos[j][0]) + Math.abs(pos[i][1] - pos[j][1]) + Math.abs(pos[i][2] - pos[j][2]);
      if (Math.abs(d - gap) < 1e-6) addLine(g, [pos[i], pos[j]], 0x9aa8bd, 0.22);
    }
  }
  // 中心离子的配位八面体
  const center = [0, 0, 0];
  const oct = [[gap, 0, 0], [-gap, 0, 0], [0, gap, 0], [0, -gap, 0], [0, 0, gap], [0, 0, -gap]]
    .map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
  addPolyhedron(g, oct, 0x7c5cff, 0.55);
  addLabel(g, 'Na⁺', [-1.65, 1.05, 1.65], 'atom-lbl');
  addLabel(g, 'Cl⁻', [1.65, 1.05, 1.65], 'atom-lbl');
  addLabel(g, '配位数 6 · 离子键（静电作用）', [0, 2.9, 0], 'note-lbl');
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(1, 0.65, 1.1) });
}

function covalent() {
  const g = new THREE.Group();
  // H2
  const y1 = 1.55;
  addAtom(g, 'H', [-0.55, y1, 0], { r: 0.22, label: 'H' });
  addAtom(g, 'H', [0.55, y1, 0], { r: 0.22, label: 'H' });
  addBond(g, [-0.55, y1, 0], [0.55, y1, 0], { r: 0.09 });
  const cloud1 = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: 0x6d8ac9, transparent: true, opacity: 0.18, depthWrite: false }));
  cloud1.scale.set(0.85, 0.38, 0.38);
  cloud1.position.set(0, y1, 0);
  g.add(cloud1);
  addLabel(g, 'H₂ · 共用电子对', [0, y1 + 0.95, 0], 'note-lbl');

  // HCl
  const y2 = -1.1;
  addAtom(g, 'H', [-1.15, y2, 0], { r: 0.22, label: 'H' });
  addAtom(g, 'Cl', [1.15, y2, 0], { r: 0.46, label: 'Cl' });
  addBond(g, [-1.15, y2, 0], [1.15, y2, 0], { r: 0.09 });
  const cloud2 = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: 0x6d8ac9, transparent: true, opacity: 0.20, depthWrite: false }));
  cloud2.scale.set(1.05, 0.42, 0.42);
  cloud2.position.set(0.22, y2, 0);
  g.add(cloud2);
  addLabel(g, 'δ+', [-1.60, -1.02, 0], 'note-lbl');
  addLabel(g, 'δ−', [1.60, -1.02, 0], 'note-lbl');
  addLabel(g, 'HCl · 共用电子对偏向 Cl', [0, y2 - 0.95, 0], 'note-lbl');
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.1, 1) });
}

function colloid() {
  const g = new THREE.Group();

  // 三层同时对照：上层溶液、中层胶体（光路放大）、下层浊液。
  // 每层各有独立入射光，便于横向比较三种分散系的丁达尔现象。
  const rows = [
    { key: 'solution', y: 2.2, h: 1.2, color: 0xdbeafe, opacity: 0.25, label: '上层 · 溶液：无明显光路' },
    { key: 'colloid', y: 0, h: 2.0, color: 0xbfd6f5, opacity: 0.18, label: '中层 · 胶体（光路放大）：可见光路与散射点' },
    { key: 'suspension', y: -2.2, h: 1.2, color: 0x869bb2, opacity: 0.82, label: '下层 · 浊液：浑浊不透光，光被阻挡' }
  ];
  const W = 6.4, D = 2.2;

  // 暗色观察窗：只用于衬托散射光路，不表示真实颜色。
  const darkTex = (function () {
    const cv = document.createElement('canvas');
    cv.width = 8;
    cv.height = 128;
    const ctx = cv.getContext('2d');
    const grd = ctx.createLinearGradient(0, 0, 0, 128);
    grd.addColorStop(0, 'rgba(7,21,43,0)');
    grd.addColorStop(0.14, 'rgba(7,24,48,0.86)');
    grd.addColorStop(0.50, 'rgba(6,19,40,0.94)');
    grd.addColorStop(0.86, 'rgba(7,24,48,0.86)');
    grd.addColorStop(1, 'rgba(7,21,43,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 8, 128);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  })();

  // 散射光晕贴图：胶粒受激光照射时在粒子周围形成可见散射点。
  const scatterTex = (function () {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 96;
    const ctx = cv.getContext('2d');
    const grd = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    grd.addColorStop(0, 'rgba(255,248,205,0.98)');
    grd.addColorStop(0.18, 'rgba(255,228,110,0.88)');
    grd.addColorStop(0.48, 'rgba(255,205,62,0.34)');
    grd.addColorStop(1, 'rgba(255,190,40,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, 96, 96);
    const tex = new THREE.CanvasTexture(cv);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  })();

  const entryMat = new THREE.MeshBasicMaterial({ color: 0xffdf55, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffdc45, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const hazeMat = new THREE.SpriteMaterial({ map: scatterTex, color: 0xffe27a, transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending });

  const rowGroups = {};
  rows.forEach(function (row) {
    const rg = new THREE.Group();
    rg.position.y = row.y;
    g.add(rg);
    row.group = rg;
    rowGroups[row.key] = rg;

    const darkBack = new THREE.Mesh(
      new THREE.PlaneGeometry(W - 0.12, row.h - 0.10),
      new THREE.MeshBasicMaterial({ map: darkTex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    darkBack.position.set(0, 0, -D / 2 + 0.02);
    darkBack.renderOrder = 1;
    rg.add(darkBack);

    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(W, row.h, D),
      new THREE.MeshPhysicalMaterial({ color: 0xbdd7f7, transparent: true, opacity: 0.13, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    rg.add(glass);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(W, row.h, D)),
      new THREE.LineBasicMaterial({ color: 0x7d9bc7, transparent: true, opacity: 0.45 })
    );
    rg.add(edges);

    const liquid = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.18, row.h * 0.86, D - 0.18),
      new THREE.MeshPhysicalMaterial({ color: row.color, transparent: true, opacity: row.opacity, roughness: 0.18, metalness: 0, side: THREE.FrontSide, depthWrite: false })
    );
    liquid.position.set(0, -0.02, 0);
    liquid.renderOrder = 2;
    rg.add(liquid);
    row.liquid = liquid;

    addLabel(rg, row.label, [0, row.h / 2 + 0.30, 0], 'note-lbl');

    // 每层独立的一束入射光：从左侧射向比色皿。
    const entry = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 16, 1, true), entryMat);
    entry.rotation.z = Math.PI / 2;
    entry.position.set(-3.64, 0, 0);
    entry.renderOrder = 12;
    rg.add(entry);
    row.entryBeam = entry;
  });

  let seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function makeParticle(parent, color, r, p, opts) {
    const o = opts || {};
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(1, 14, 10),
      mat(color, {
        roughness: 0.32,
        transparent: true,
        opacity: o.opacity == null ? 0.88 : o.opacity,
        emissive: o.emissive == null ? 0x000000 : o.emissive,
        emissiveIntensity: o.emissiveIntensity == null ? 0 : o.emissiveIntensity
      })
    );
    m.position.set(p[0], p[1], p[2]);
    m.scale.setScalar(r);
    parent.add(m);
    return m;
  }

  // 溶液层：极小溶质粒子，光路不可见；不绘制内部光柱。
  const solutionParticles = [];
  for (let i = 0; i < 26; i++) {
    const r = 0.012 + rnd() * 0.024;
    const base = [(rnd() - 0.5) * 5.6, (rnd() - 0.5) * 0.72, (rnd() - 0.5) * 1.4];
    const m = makeParticle(rowGroups.solution, 0xbfdbfe, r, base, { opacity: 0.55 });
    solutionParticles.push({ mesh: m, base: base, phase: rnd(), r: r });
  }

  // 胶体层：光路区域被放大，胶粒在光路中散射，形成可见光柱和散射点。
  const colloidBeam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, W * 0.94, 20, 1, true), beamMat);
  colloidBeam.rotation.z = Math.PI / 2;
  colloidBeam.position.set(0, 0, 0);
  colloidBeam.scale.set(0.045, 1, 0.045);
  colloidBeam.renderOrder = 10;
  colloidBeam.userData.role = 'scattered-beam';
  rowGroups.colloid.add(colloidBeam);

  const haze = [];
  for (let i = 0; i < 30; i++) {
    const hs = new THREE.Sprite(hazeMat);
    hs.position.set(-2.97 + i * (W * 0.94 / 30), 0, 0);
    hs.scale.setScalar(0.75);
    hs.renderOrder = 4;
    hs.visible = false;
    haze.push(hs);
    rowGroups.colloid.add(hs);
  }

  const colloidParticles = [];
  for (let i = 0; i < 48; i++) {
    const r = 0.055 + rnd() * 0.065;
    const nearBeam = i < 30;
    const base = [
      (rnd() - 0.5) * 5.9,
      nearBeam ? (rnd() - 0.5) * 0.34 : (rnd() - 0.5) * 1.25,
      nearBeam ? (rnd() - 0.5) * 0.38 : (rnd() - 0.5) * 1.6
    ];
    const m = makeParticle(rowGroups.colloid, 0x5b8def, r, base, { opacity: 0.9, emissive: 0xffc94a, emissiveIntensity: 0.1 });
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: scatterTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    halo.position.copy(m.position);
    halo.renderOrder = 20;
    halo.visible = false;
    rowGroups.colloid.add(halo);
    colloidParticles.push({ mesh: m, base: base, phase: rnd(), r: r, halo: halo, nearBeam: nearBeam });
  }

  // 浊液层：大颗粒悬浮、液体浑浊，入射光在迎光面被反射/阻挡，不能透过。
  const suspensionParticles = [];
  for (let i = 0; i < 40; i++) {
    const r = 0.12 + rnd() * 0.14;
    const base = [(rnd() - 0.5) * 5.7, (rnd() - 0.5) * 0.66, (rnd() - 0.5) * 1.5];
    const m = makeParticle(rowGroups.suspension, 0xcbd5e1, r, base, { opacity: 0.94, emissive: 0x64748b, emissiveIntensity: 0.06 });
    suspensionParticles.push({ mesh: m, base: base, phase: rnd(), r: r });
  }
  const blockGlow = [];
  [
    { p: [-3.06, 0, 0], s: 1.15, o: 0.92 },
    { p: [-3.20, 0.38, 0], s: 0.36, o: 0.48 },
    { p: [-3.20, -0.38, 0], s: 0.36, o: 0.48 },
    { p: [-3.12, 0, 0.40], s: 0.34, o: 0.42 },
    { p: [-3.12, 0, -0.40], s: 0.34, o: 0.42 }
  ].forEach(function (d) {
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: scatterTex, color: 0xffe27a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    spr.position.set(d.p[0], d.p[1], d.p[2]);
    spr.scale.setScalar(d.s);
    spr.renderOrder = 18;
    spr.visible = false;
    spr.userData.baseOpacity = d.o;
    blockGlow.push(spr);
    rowGroups.suspension.add(spr);
  });
  addLabel(g, '丁达尔效应：胶粒对光线进行散射', [0, 4.35, 0], 'note-lbl');
  const status = addLabel(g, '', [0, -3.08, 0], 'note-lbl');

  function diameterNm(size) { return Math.pow(100, size); }
  function nmText(d) {
    if (d < 1) return d.toFixed(2);
    if (d < 10) return d.toFixed(1);
    return String(Math.round(d));
  }
  function scatterInfo(q) {
    if (q < 0.12) return { word: '很弱', n: 1 };
    if (q < 0.32) return { word: '较弱', n: 2 };
    if (q < 0.60) return { word: '明显', n: 3 };
    return { word: '更明显', n: 4 };
  }
  function scatterMeter(n) {
    let s = '';
    for (let i = 0; i < 5; i++) s += i < n ? '●' : '○';
    return s;
  }
  function scatterStrength(d) {
    const x = Math.log10(d);
    return 1 / (1 + Math.exp(-1.45 * (x - 1.05)));
  }

  const demo = {
    controls: [
      { type: 'toggle', key: 'beamOn', label: '激光', value: true },
      {
        type: 'slider', key: 'size', label: '胶体粒径 d', min: 0, max: 1, step: 0.01, value: 0.5,
        format: function (state) {
          return nmText(diameterNm(state.size == null ? 0.5 : state.size)) + ' nm';
        }
      }
    ],
    note: '三层同时对照：上层溶液几乎不散射，无明显光路；中层胶体光路放大，胶粒对光线进行散射，形成可见光路和散射点，粒径越大散射越明显；下层浊液浑浊不透光，激光在迎光面被阻挡/反射。暗色背景仅用于衬托光路。',
    update: function (t, s) {
      const beamOn = !!s.beamOn;
      const size = s.size == null ? 0.5 : Math.max(0, Math.min(1, s.size));
      const diam = diameterNm(size);
      const q = scatterStrength(diam);
      const visual = Math.pow(q, 1.15);
      const info = scatterInfo(q);

      rows.forEach(function (row) { row.entryBeam.visible = beamOn; });
      colloidBeam.visible = beamOn;
      colloidBeam.material.opacity = beamOn ? 0.14 + 0.38 * visual : 0;
      const beamR = 0.032 + 0.038 * visual;
      colloidBeam.scale.set(beamR, 1, beamR);

      const hazeOn = beamOn && visual > 0.01;
      hazeMat.opacity = hazeOn ? 0.04 + 0.26 * visual : 0;
      haze.forEach(function (hs) {
        hs.visible = hazeOn;
        if (hazeOn) hs.scale.setScalar(0.36 + 0.56 * visual);
      });

      blockGlow.forEach(function (bs) {
        bs.visible = beamOn;
        bs.material.opacity = beamOn ? bs.userData.baseOpacity : 0;
      });

      solutionParticles.forEach(function (p) {
        p.mesh.position.set(
          p.base[0] + Math.cos(t * 0.45 + p.phase * 6.28) * 0.05,
          p.base[1] + Math.sin(t * 0.7 + p.phase * 6.28) * 0.07,
          p.base[2]
        );
      });

      colloidParticles.forEach(function (p) {
        const x = p.base[0] + Math.cos(t * 0.45 + p.phase * 6.28) * 0.05;
        const y = p.base[1] + Math.sin(t * 0.7 + p.phase * 6.28) * 0.07;
        p.mesh.position.set(x, y, p.base[2]);
        const rWorld = p.r * (0.78 + 0.55 * size);
        p.mesh.scale.setScalar(rWorld);
        p.mesh.material.opacity = 0.86;
        const lit = p.nearBeam ? Math.max(0, 1 - Math.sqrt(y * y + p.base[2] * p.base[2]) / 0.9) : 0;
        const haloOpacity = beamOn ? Math.min(0.96, (0.22 + 0.52 * visual) * lit) : 0;
        p.halo.visible = haloOpacity > 0.012;
        if (p.halo.visible) {
          p.halo.position.set(x, y, p.base[2]);
          p.halo.scale.setScalar(Math.max(0.16, rWorld * 3.0) + 0.04 + 0.16 * visual);
          p.halo.material.opacity = haloOpacity;
        }
        p.mesh.material.emissiveIntensity = beamOn ? lit * visual * 1.0 : 0;
      });

      suspensionParticles.forEach(function (p) {
        // 浊液颗粒缓慢下沉并在容器内循环，显示其宏观上浑浊、不透光。
        const fall = (t * 0.035 + p.phase) % 1;
        p.mesh.position.set(
          p.base[0] + Math.sin(t * 0.25 + p.phase * 6.28) * 0.06,
          0.38 - fall * 0.76,
          p.base[2]
        );
        p.mesh.scale.setScalar(p.r);
      });

      if (!beamOn) status.element.textContent = '激光关闭 · 三层对照';
      else status.element.textContent = '胶体 d≈' + nmText(diam) + ' nm · 散射：' + info.word + ' ' + scatterMeter(info.n);
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.05, 1), demo: demo });
}

function makeWaterCluster(parent, ionPos, ionEl, charge, opts) {
  const o = opts || {};
  const ion = addAtom(parent, ionEl, ionPos, { r: ionEl === 'Na' ? 0.48 : 0.50, label: ionEl + (charge > 0 ? '⁺' : '⁻') });
  const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const items = [];
  dirs.forEach(function (d, idx) {
    const dv = new THREE.Vector3(d[0], d[1], d[2]);
    const oPos = new THREE.Vector3(ionPos[0], ionPos[1], ionPos[2]).add(dv.clone().multiplyScalar(1.85));
    const wg = new THREE.Group();
    addAtom(wg, 'O', [0, 0, 0], { r: 0.30, label: false });
    addAtom(wg, 'H', [0.72, 0.42, 0], { r: 0.18, label: false });
    addAtom(wg, 'H', [0.72, -0.42, 0], { r: 0.18, label: false });
    addBond(wg, [0, 0, 0], [0.72, 0.42, 0], { r: 0.055 });
    addBond(wg, [0, 0, 0], [0.72, -0.42, 0], { r: 0.055 });
    const hSide = ionEl === 'Na' ? dv.clone() : dv.clone().negate();
    wg.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), hSide);
    wg.position.copy(oPos);
    parent.add(wg);
    items.push({ obj: wg, dir: dv.clone(), phase: idx * 0.7 });
  });
  addLabel(parent, ionEl + (charge > 0 ? '⁺' : '⁻') + (ionEl === 'Na' ? ' 水合：O 朝向离子' : ' 水合：H 朝向离子'),
    [ionPos[0], ionPos[1] + 2.75, ionPos[2]], 'note-lbl');
  return { items: items, ionPos: ionPos, ionEl: ionEl };
}

function hydration() {
  const g = new THREE.Group();
  const clusters = [];
  clusters.push(makeWaterCluster(g, [-2.9, 0, 0], 'Na', 1));
  clusters.push(makeWaterCluster(g, [2.9, 0, 0], 'Cl', -1));
  addLabel(g, '水合离子示意 · 水分子个数与取向为示意', [0, -3.0, 0], 'note-lbl');
  const yAxis = new THREE.Vector3(0, 1, 0);
  const xAxis = new THREE.Vector3(1, 0, 0);
  const demo = {
    controls: [],
    note: '水分子绕离子缓慢公转，并保持 Na⁺ 周围 O 朝向离子、Cl⁻ 周围 H 朝向离子；不写水合数。',
    update: function (t, s) {
      clusters.forEach(function (cl) {
        cl.items.forEach(function (it) {
          const wobble = Math.sin(t * 0.55 + it.phase) * 0.24;
          const d = it.dir.clone().applyAxisAngle(yAxis, wobble).normalize();
          it.obj.position.set(cl.ionPos[0] + d.x * 1.85, cl.ionPos[1] + d.y * 1.85, cl.ionPos[2] + d.z * 1.85);
          const hSide = cl.ionEl === 'Na' ? d.clone() : d.clone().negate();
          it.obj.quaternion.setFromUnitVectors(xAxis, hSide);
        });
      });
    }
  };
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.15, 1), demo: demo });
}

/* ============================================================
   有机分子（必修二 + 选必3 + 硅氧四面体）
   ============================================================ */

function ringBenzene() {
  const atoms = [], bonds = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i;
    atoms.push(['C', Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0, '']);
    atoms.push(['H', Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0, '']);
  }
  for (let i = 0; i < 6; i++) {
    bonds.push([i * 2, ((i + 1) % 6) * 2, 1]);
    bonds.push([i * 2, i * 2 + 1, 1]);
  }
  return { atoms: atoms, bonds: bonds, note: '平面正六边形 · 12 个原子共平面 · 6 个 C—C 键完全相同' };
}

function butene(cis) {
  const s = cis ? 1 : -1;
  const atoms = [
    ['C', -1.72, 0.85, 0, 'CH₃'],
    ['C', -0.55, 0, 0, ''],
    ['C', 0.55, 0, 0, ''],
    ['C', 1.72, 0.85 * s, 0, 'CH₃'],
    ['H', -1.55, -0.95, 0, ''],
    ['H', 1.55, -0.95 * s, 0, ''],
    ['H', -2.42, 1.30, 0.52, ''],
    ['H', -2.42, 0.40, -0.62, ''],
    ['H', -1.82, 1.62, -0.22, ''],
    ['H', 2.42, 0.40 + 0.45 * s, 0.52 * s, ''],
    ['H', 2.42, -0.05 + 0.45 * s, -0.62 * s, ''],
    ['H', 1.82, 1.62 * s, -0.22, '']
  ];
  const bonds = [
    [0, 1, 1], [1, 2, 2], [2, 3, 1], [1, 4, 1], [2, 5, 1],
    [0, 6, 1], [0, 7, 1], [0, 8, 1],
    [3, 9, 1], [3, 10, 1], [3, 11, 1]
  ];
  return { atoms: atoms, bonds: bonds, note: cis ? '顺-2-丁烯 · 两个甲基在同侧 · C=C 不能旋转' : '反-2-丁烯 · 两个甲基在异侧 · C=C 不能旋转' };
}

function glucoseMol() {
  // 开链多羟基醛：C1 为醛基，C2—C5 各连 1 个 —OH，C6 为 —CH2OH（只连 C5、1 个 O 和 2 个 H）。
  // 每个碳都补齐 4 个价键，没有悬空键，也没有让同一个 H 同时挂在 C 和 O 上。
  const atoms = [
    ['C', -3.0, 0, 0, 'C1'], ['C', -1.8, 0.7, 0, 'C2'], ['C', -0.6, -0.1, 0, 'C3'],
    ['C', 0.6, 0.7, 0, 'C4'], ['C', 1.8, -0.1, 0, 'C5'], ['C', 3.0, 0.6, 0, 'C6'],
    ['O', -3.55, 0.95, 0, '醛基 O'], ['H', -3.55, -0.9, 0, ''],
    ['O', -2.0, 1.95, 0.35, 'OH'], ['H', -2.6, 2.35, 0.35, ''],
    ['O', -0.7, -1.35, 0.35, 'OH'], ['H', -1.2, -1.95, 0.35, ''],
    ['O', 0.7, 1.95, -0.25, 'OH'], ['H', 1.2, 2.45, -0.25, ''],
    ['O', 2.0, -1.35, 0.25, 'OH'], ['H', 2.6, -1.85, 0.25, ''],
    ['O', 3.55, 1.75, 0.25, 'OH'], ['H', 3.15, 2.5, 0.25, ''],
    ['H', -2.1, 0.0, -0.85, ''], ['H', -0.55, -0.3, -0.95, ''],
    ['H', 0.55, 0.6, 0.95, ''], ['H', 1.85, -0.4, -0.92, ''],
    ['H', 3.0, 1.1, 0.85, ''], ['H', 3.55, 0.0, 0.35, '']
  ];
  const bonds = [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1], [4, 5, 1],
    [0, 6, 2], [0, 7, 1], [1, 8, 1], [8, 9, 1], [2, 10, 1], [10, 11, 1],
    [3, 12, 1], [12, 13, 1], [4, 14, 1], [14, 15, 1], [5, 16, 1], [16, 17, 1],
    [1, 18, 1], [2, 19, 1], [3, 20, 1], [4, 21, 1], [5, 22, 1], [5, 23, 1]];
  return { atoms: atoms, bonds: bonds, note: '开链多羟基醛 · C6 为 —CH₂OH · 碳的价键完整（构象示意）' };
}

function ethylAcetateMol() {
  const atoms = [
    ['C', -2.45, 0.15, 0, 'CH₃'], ['C', -1.12, 0, 0, ''], ['O', -1.12, 1.12, 0, 'O'],
    ['O', 0.10, 0, 0, 'O'], ['C', 1.22, 0.68, 0, 'CH₂'], ['C', 2.48, 0.05, 0, 'CH₃'],
    ['H', -2.9, 1.0, 0.5], ['H', -2.95, -0.6, 0.45], ['H', -2.75, 0.1, -0.9],
    ['H', 1.25, 1.65, 0.5], ['H', 1.1, 0.55, -0.95],
    ['H', 3.0, 0.85, 0.55], ['H', 3.0, -0.55, 0.4], ['H', 2.75, 0.05, -0.9]
  ];
  const bonds = [[0, 1, 1], [1, 2, 2], [1, 3, 1], [3, 4, 1], [4, 5, 1],
    [0, 6, 1], [0, 7, 1], [0, 8, 1], [4, 9, 1], [4, 10, 1], [5, 11, 1], [5, 12, 1], [5, 13, 1]];
  return { atoms: atoms, bonds: bonds, note: '酯基 —COO— · 酸脱羟基、醇脱氢' };
}

const MOL_VARIANTS = {};

function defineMolVariants() {
  MOL_VARIANTS.methane = {
    atoms: [['C', 0, 0, 0], ['H', 1.08, 1.08, 1.08], ['H', 1.08, -1.08, -1.08], ['H', -1.08, 1.08, -1.08], ['H', -1.08, -1.08, 1.08]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    note: '正四面体 · 109°28′'
  };
  MOL_VARIANTS.ch3cl = {
    atoms: [['C', 0, 0, 0], ['Cl', 1.08, 1.08, 1.08], ['H', 1.08, -1.08, -1.08], ['H', -1.08, 1.08, -1.08], ['H', -1.08, -1.08, 1.08]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    note: '一氯甲烷 · 正四面体'
  };
  MOL_VARIANTS.ch2cl2 = {
    atoms: [['C', 0, 0, 0], ['Cl', 1.08, 1.08, 1.08], ['Cl', 1.08, -1.08, -1.08], ['H', -1.08, 1.08, -1.08], ['H', -1.08, -1.08, 1.08]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    note: '二氯甲烷只有一种结构，证明甲烷是正四面体'
  };
  MOL_VARIANTS.chcl3 = {
    atoms: [['C', 0, 0, 0], ['Cl', 1.08, 1.08, 1.08], ['Cl', 1.08, -1.08, -1.08], ['Cl', -1.08, 1.08, -1.08], ['H', -1.08, -1.08, 1.08]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    note: '三氯甲烷 · 正四面体'
  };
  MOL_VARIANTS.ccl4 = {
    atoms: [['C', 0, 0, 0], ['Cl', 1.08, 1.08, 1.08], ['Cl', 1.08, -1.08, -1.08], ['Cl', -1.08, 1.08, -1.08], ['Cl', -1.08, -1.08, 1.08]],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    note: '四氯化碳 · 正四面体'
  };
  MOL_VARIANTS.ethylene = {
    atoms: [['C', -0.75, 0, 0], ['C', 0.75, 0, 0], ['H', -1.55, 0.9, 0], ['H', -1.55, -0.9, 0], ['H', 1.55, 0.9, 0], ['H', 1.55, -0.9, 0]],
    bonds: [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]],
    note: '平面形 · 6 个原子共平面 · 约 120° · C=C 不能旋转'
  };
  MOL_VARIANTS.benzene = ringBenzene();
  MOL_VARIANTS.ethanol = {
    atoms: [
      ['C', -1.25, 0, 0, 'CH₃'], ['C', 0, 0.42, 0, 'CH₂'], ['O', 1.12, 0, 0, 'O'], ['H', 1.72, 0.62, 0, 'H'],
      ['H', -1.85, 0.85, 0.6], ['H', -1.85, -0.75, 0.55], ['H', -1.65, 0.1, -0.9],
      ['H', 0.15, 1.35, 0.62], ['H', 0.3, -0.2, -0.92]
    ],
    bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]],
    note: '羟基 —OH · 四面体—锯齿形'
  };
  MOL_VARIANTS.aceticAcid = {
    atoms: [
      ['C', -1.42, 0, 0, 'CH₃'], ['C', 0, 0, 0], ['O', 0.92, 0.82, 0, 'O'], ['O', 0.78, -1.0, 0, 'O'], ['H', 1.66, -0.78, 0, 'H'],
      ['H', -1.92, 0.9, 0.52], ['H', -1.98, -0.62, 0.45], ['H', -1.78, 0.02, -0.9]
    ],
    bonds: [[0, 1, 1], [1, 2, 2], [1, 3, 1], [3, 4, 1], [0, 5, 1], [0, 6, 1], [0, 7, 1]],
    note: '羧基 —COOH · 酸性来自 O—H'
  };
  MOL_VARIANTS.sio4 = {
    atoms: [['Si', 0, 0, 0, 'Si'], ['O', 1.55, 1.55, 1.55, 'O'], ['O', 1.55, -1.55, -1.55, 'O'], ['O', -1.55, 1.55, -1.55, 'O'], ['O', -1.55, -1.55, 1.55, 'O']],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
    note: 'SiO₄ 四面体 · Si 配位数 4'
  };
  MOL_VARIANTS.butaneSkeleton = {
    atoms: [['C', -2.1, 0, 0, 'C1'], ['C', -0.7, 0.65, 0, 'C2'], ['C', 0.7, -0.65, 0, 'C3'], ['C', 2.1, 0, 0, 'C4']],
    bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 1]],
    note: '正丁烷 · 直链碳骨架'
  };
  MOL_VARIANTS.isobutaneSkeleton = {
    atoms: [['C', 0, 0, 0, 'C'], ['C', 1.5, 1.5, 1.5, 'C'], ['C', 1.5, -1.5, -1.5, 'C'], ['C', -1.5, 1.5, -1.5, 'C']],
    bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
    note: '异丁烷（2-甲基丙烷）· 支链碳骨架'
  };
  MOL_VARIANTS.cis = butene(true);
  MOL_VARIANTS.trans = butene(false);
  MOL_VARIANTS.acetaldehyde = {
    atoms: [['C', -1.42, 0, 0, 'CH₃'], ['C', 0, 0, 0], ['O', 0.95, 0.82, 0, 'O'], ['H', 0, -1.05, 0, '醛基 H'],
      ['H', -1.92, 0.9, 0.52], ['H', -1.98, -0.62, 0.45], ['H', -1.78, 0.02, -0.9]],
    bonds: [[0, 1, 1], [1, 2, 2], [1, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1]],
    note: '醛基 —CHO · 银镜反应'
  };
  MOL_VARIANTS.ethylAcetate = ethylAcetateMol();
  MOL_VARIANTS.glucose = glucoseMol();
  MOL_VARIANTS.glycine = {
    atoms: [['N', -1.6, 0.55, 0, 'N'], ['C', -0.4, 0, 0, 'C'], ['C', 0.9, 0, 0, 'C'], ['O', 0.9, 1.1, 0, 'O'], ['O', 1.95, -0.62, 0, 'O'],
      ['H', -2.1, 1.3, 0.35], ['H', -2.15, 0.0, -0.62], ['H', -0.55, 0.92, 0.72], ['H', -0.55, -0.82, 0.72], ['H', 2.72, -0.3, 0]],
    bonds: [[0, 1, 1], [1, 2, 1], [2, 3, 2], [2, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1], [4, 9, 1]],
    note: 'α-氨基酸 · 氨基 —NH₂、羧基 —COOH'
  };
}

function buildOrganicData(parent, data) {
  data.atoms.forEach(function (a) {
    const labelText = a[4] === undefined ? (a[0] === 'H' ? null : a[0]) : (a[4] || null);
    addAtom(parent, a[0], [a[1], a[2], a[3]], {
      r: RADII[a[0]] == null ? 0.3 : RADII[a[0]],
      label: labelText,
      labelClass: 'atom-lbl'
    });
  });
  data.bonds.forEach(function (b) { addBond(parent, [data.atoms[b[0]][1], data.atoms[b[0]][2], data.atoms[b[0]][3]], [data.atoms[b[1]][1], data.atoms[b[1]][2], data.atoms[b[1]][3]], { order: b[2] || 1 }); });
  if (data.note) addLabel(parent, data.note, [0, 3.0, 0], 'note-lbl');
}

function organic(model, state) {
  const g = new THREE.Group();

  // 乙酸乙酯水解：单独一套“反应物 → 产物”演示，不叠在酯分子上。
  if (model.args.demo === 'hydrolysis') return esterHydrolysis(g);

  // 甲烷的“逐步取代”演示：五个正四面体构型同址叠放，只显示当前取代程度。
  // 不改变四面体骨架，也不画平面正方形。
  if (model.args.demo === 'substitution') {
    const keys = ['methane', 'ch3cl', 'ch2cl2', 'chcl3', 'ccl4'];
    const groups = keys.map(function (key) {
      const grp = new THREE.Group();
      buildOrganicData(grp, MOL_VARIANTS[key]);
      g.add(grp);
      return grp;
    });
    function showGroup(grp, on) {
      grp.visible = on;
      grp.traverse(function (o) {
        if (o.isCSS2DObject) {
          const visible = on && state.labels;
          o.visible = visible;
          if (o.element) o.element.style.display = visible ? '' : 'none';
        }
      });
    }
    const demo = {
      controls: [{
        type: 'seg', key: 'sub', label: '取代程度', value: '0',
        options: [
          { v: '0', label: 'CH₄' }, { v: '1', label: 'CH₃Cl' }, { v: '2', label: 'CH₂Cl₂' },
          { v: '3', label: 'CHCl₃' }, { v: '4', label: 'CCl₄' }
        ]
      }],
      note: '每一步用一个 Cl 取代一个 H；四个 H 完全等同，所以 CH₂Cl₂ 只有一种结构。始终保留正四面体，不画平面正方形。',
      update: function (t, s) {
        const idx = Math.max(0, Math.min(4, parseInt(s.sub, 10) || 0));
        groups.forEach(function (grp, i) { showGroup(grp, i === idx); });
      }
    };
    centerGroup(g);
    return result(g, { viewDir: new THREE.Vector3(0, 0.25, 1), demo: demo });
  }

  const key = state.example || model.args.variant;
  const data = MOL_VARIANTS[key];
  if (!data) return result(g);
  buildOrganicData(g, data);

  let demo = null;

  // 苯：默认显示“大 π 键”（上下两个离域 π 电子云环），可关闭；关闭后仍是平面正六边形。
  if (model.args.demo === 'delocal') {
    const piG = new THREE.Group();
    g.add(piG);
    [-1, 1].forEach(function (s) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.13, 10, 72),
        new THREE.MeshBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.30, depthWrite: false })
      );
      ring.position.set(0, 0, s * 0.70);
      piG.add(ring);
      const ring2 = new THREE.Mesh(
        new THREE.TorusGeometry(1.45, 0.055, 8, 72),
        new THREE.MeshBasicMaterial({ color: 0x4c1d95, transparent: true, opacity: 0.55, depthWrite: false })
      );
      ring2.position.set(0, 0, s * 0.70);
      piG.add(ring2);
    });
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i;
      addPOrbital(piG, [Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0], [0, 0, 1], 1.15, 0.15, 0x7c5cff, { opacity: 0.18 });
    }
    addLabel(piG, '大 π 键（离域 π 键）', [0, -1.95, 1.05], 'orb-lbl');
    addLabel(piG, '6 个 p 轨道侧面重叠，电子在整个环上离域', [0, 2.35, 0], 'note-lbl');
    demo = {
      controls: [{ type: 'toggle', key: 'pi', label: '大 π 键', value: true }],
      note: '默认显示上下两个离域 π 电子云环（示意）；关闭后仍是平面正六边形，6 个 C—C 键完全等同，不画单双键交替。',
      update: function (t, s) {
        setGroupVisible(piG, s.pi !== false);
      }
    };
  }

  if (model.args.demo === 'butene') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 8, 40), new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.55 }));
    ring.rotation.y = Math.PI / 2;
    ring.position.set(0, 0, 0);
    g.add(ring);
    const marker = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    marker.position.set(0, 0.56, 0);
    g.add(marker);
    const lockLabel = addLabel(g, '双键旋转锁定', [0, 1.05, 0], 'warn-lbl');
    demo = {
      controls: [{ type: 'toggle', key: 'tryRotate', label: '尝试旋转双键', value: false }],
      note: '双键不能自由旋转；单键可旋转。顺反异构的前提是双键两端每个碳连不同基团。',
      update: function (t, s) {
        if (s.tryRotate) {
          const a = (Math.sin(t * 2.8) * 0.5 + 0.5) * Math.PI / 2;
          marker.position.set(0, Math.cos(a) * 0.56, Math.sin(a) * 0.56);
          lockLabel.element.textContent = 'π 键阻止旋转';
        } else {
          marker.position.set(0, 0.56, 0);
          lockLabel.element.textContent = '双键旋转锁定';
        }
      }
    };
  }

  if (model.args.demo === 'bond') {
    function makeHighlight(bondIndex) {
      if (bondIndex < 0) return null;
      const b = data.bonds[bondIndex];
      const A = data.atoms[b[0]], B = data.atoms[b[1]];
      const a = new THREE.Vector3(A[1], A[2], A[3]);
      const c = new THREE.Vector3(B[1], B[2], B[3]);
      const d = c.clone().sub(a);
      const len = d.length();
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, len, 14), new THREE.MeshBasicMaterial({ color: 0xdc2626, transparent: true, opacity: 0.55, depthWrite: false }));
      m.position.copy(a).add(c).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      g.add(m);
      return m;
    }
    let ohBond = -1, coBond = -1;
    data.bonds.forEach(function (b, i) {
      const e0 = data.atoms[b[0]][0], e1 = data.atoms[b[1]][0];
      if ((e0 === 'O' && e1 === 'H') || (e0 === 'H' && e1 === 'O')) ohBond = i;
      if (b[2] === 1 && ((e0 === 'C' && e1 === 'O') || (e0 === 'O' && e1 === 'C'))) coBond = i;
    });
    const ohMesh = makeHighlight(ohBond);
    const coMesh = makeHighlight(coBond);
    const bondLabel = addLabel(g, '选择断键位置', [0, 2.25, 0], 'warn-lbl');
    const options = [{ v: 'none', label: '关闭' }];
    if (ohMesh) options.push({ v: 'oh', label: 'O—H' });
    if (coMesh) options.push({ v: 'co', label: 'C—O' });
    demo = {
      controls: [{ type: 'seg', key: 'bond', label: '断键', value: 'none', options: options }],
      note: model.args.variant === 'ethanol'
        ? '与钠反应断 O—H；催化氧化/消去还涉及 C—H、C—O。这里只高亮断键位置，不表示反应机理。'
        : '酸性来自 O—H 电离；酯化反应“酸脱羟基”断 C—O。这里只高亮断键位置。',
      update: function (t, s) {
        const b = s.bond || 'none';
        if (ohMesh) ohMesh.visible = b === 'oh';
        if (coMesh) coMesh.visible = b === 'co';
        bondLabel.element.textContent = b === 'oh' ? 'O—H 断键' : (b === 'co' ? 'C—O 断键' : '选择断键位置');
      }
    };
  }

  centerGroup(g);
  // 苯的离域 π 环在 z = ±0.70 两个平面上，稍微斜看才能看出“上下两环”
  const vd = model.args.demo === 'delocal' ? new THREE.Vector3(0.55, 0.42, 1) : new THREE.Vector3(0, 0.25, 1);
  return result(g, { viewDir: vd, demo: demo });
}

/* ---------- 乙酸乙酯水解演示 ---------- */
function sodiumAcetateData() {
  const src = MOL_VARIANTS.aceticAcid;
  const atoms = [];
  const atomIndex = {};
  src.atoms.forEach(function (a, i) {
    if (i === 4) return;
    atomIndex[i] = atoms.length;
    atoms.push(a.slice());
  });
  const bonds = src.bonds
    .filter(function (b) { return !(b[0] === 3 && b[1] === 4); })
    .map(function (b) { return [atomIndex[b[0]], atomIndex[b[1]], b[2]]; });
  atoms.push(['Na', 1.72, -1.28, 0.0, 'Na⁺']);
  return { atoms: atoms, bonds: bonds, note: null };
}

function esterHydrolysis(g) {
  const scene = new THREE.Group();
  g.add(scene);

  const A = {};
  function atomRec(key, el, r, start, end, labelText, labelDy) {
    const mesh = addAtom(scene, el, start, { r: r, label: false, outline: false });
    mesh.userData.key = key;
    const rec = { mesh: mesh, start: start.slice(), end: end.slice(), r: r };
    if (labelText) {
      rec.label = addLabel(scene, labelText, [start[0], start[1] + r + (labelDy == null ? 0.24 : labelDy), start[2]], 'atom-lbl');
      rec.labelDy = r + (labelDy == null ? 0.24 : labelDy);
    }
    A[key] = rec;
    return rec;
  }

  // 同一组原子贯穿始终：反应物、过渡过程和产物共用一个原子框架，不再整体淡入淡出。
  atomRec('C0', 'C', 0.32, [-2.45, 0.15, 0], [-2.85, 0.35, 0], 'CH₃');
  atomRec('C1', 'C', 0.32, [-1.12, 0.00, 0], [-1.55, 0.05, 0], 'C');
  atomRec('O2', 'O', 0.30, [-1.12, 1.13, 0], [-1.55, 1.18, 0], 'O');
  atomRec('O3', 'O', 0.30, [0.10, 0.00, 0], [1.15, -0.30, 0], 'O');
  atomRec('C4', 'C', 0.32, [1.22, 0.68, 0], [1.95, 0.42, 0], 'CH₂');
  atomRec('C5', 'C', 0.32, [2.48, 0.05, 0], [3.15, -0.18, 0], 'CH₃');

  const hSpecs = {
    H6: [[-2.90, 1.00, 0.50], [-3.30, 1.20, 0.50]],
    H7: [[-2.95, -0.60, 0.45], [-3.35, -0.40, 0.45]],
    H8: [[-2.75, 0.10, -0.90], [-3.10, 0.30, -0.90]],
    H9: [[1.25, 1.65, 0.50], [2.00, 1.35, 0.50]],
    H10: [[1.10, 0.55, -0.95], [1.85, 0.28, -0.95]],
    H11: [[3.00, 0.85, 0.55], [3.65, 0.60, 0.55]],
    H12: [[3.00, -0.55, 0.40], [3.65, -0.75, 0.40]],
    H13: [[2.75, 0.05, -0.90], [3.40, -0.18, -0.90]]
  };
  Object.keys(hSpecs).forEach(function (key) {
    atomRec(key, 'H', 0.16, hSpecs[key][0], hSpecs[key][1]);
  });

  // 水/OH⁻ 的 O，以及两个可能转移的 H：酸性时 Ow 保留 1 个 H；碱性时 Ht 转移到乙氧基 O。
  const OW_START = [-0.38, 1.86, 0.60];
  const OW_ATTACK = [-0.62, 0.92, 0.38];
  const OW_END = [-0.55, -0.72, 0.00];
  atomRec('Ow', 'O', 0.30, OW_START, OW_END, 'H₂O');
  atomRec('Ht', 'H', 0.16, [0.17, 2.14, 0.60], [0.65, -0.72, 0.00]);
  atomRec('Hs', 'H', 0.16, [-0.93, 2.04, 0.60], [-0.05, -1.35, 0.00]);
  atomRec('Na', 'Na', 0.28, [3.05, 1.85, 0.45], [3.05, 1.85, 0.45], null);

  // 动态键：所有键都随着原子位置实时更新。
  const B = {};
  function dyn(key, a, b, r, color) {
    const m = makeDynBond(scene, r, color == null ? BOND_COLOR : color);
    m.material.transparent = true;
    m.material.depthWrite = false;
    B[key] = { mesh: m, a: a, b: b };
    return m;
  }
  [
    ['C0C1', 'C0', 'C1', 0.075], ['C0H6', 'C0', 'H6', 0.040], ['C0H7', 'C0', 'H7', 0.040], ['C0H8', 'C0', 'H8', 0.040],
    ['O3C4', 'O3', 'C4', 0.072], ['C4H9', 'C4', 'H9', 0.040], ['C4H10', 'C4', 'H10', 0.040],
    ['C4C5', 'C4', 'C5', 0.075], ['C5H11', 'C5', 'H11', 0.040], ['C5H12', 'C5', 'H12', 0.040], ['C5H13', 'C5', 'H13', 0.040],
    ['OwHs', 'Ow', 'Hs', 0.040]
  ].forEach(function (d) { dyn(d[0], d[1], d[2], d[3]); });
  dyn('C1O3', 'C1', 'O3', 0.075);
  dyn('C1Ow', 'C1', 'Ow', 0.075);
  dyn('OwHt', 'Ow', 'Ht', 0.040);
  dyn('O3Ht', 'O3', 'Ht', 0.040);
  dyn('C1O2a', 'C1', 'O2', 0.055);
  dyn('C1O2b', 'C1', 'O2', 0.055);

  B.C1Ow.mesh.visible = false;
  B.O3Ht.mesh.visible = false;

  // 断裂/生成键的高亮。
  const hlBreak = makeDynBond(scene, 0.125, 0xdc2626);
  hlBreak.material.transparent = true;
  hlBreak.material.depthWrite = false;
  const hlForm = makeDynBond(scene, 0.105, 0x0f766e);
  hlForm.material.transparent = true;
  hlForm.material.depthWrite = false;
  hlForm.visible = false;

  const condLabel = addLabel(scene, '', [0, 3.08, 0], 'note-lbl');
  const phaseLabel = addLabel(scene, '', [0, -2.20, 0], 'warn-lbl');
  const eqLabel = addLabel(scene, '', [0, -3.95, 0], 'note-lbl');
  const acidTag = addLabel(scene, '', [-1.5, 2.16, 0], 'note-lbl');
  const ethanolTag = addLabel(scene, '', [2.25, 1.40, 0], 'note-lbl');
  const naTag = addLabel(scene, 'Na⁺', [3.05, 2.28, 0.45], 'ion-lbl');
  acidTag.element.style.opacity = '0';
  ethanolTag.element.style.opacity = '0';

  const Y_AXIS = new THREE.Vector3(0, 1, 0);
  function p3(rec) { return [rec.mesh.position.x, rec.mesh.position.y, rec.mesh.position.z]; }
  function lerp3(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function smooth(a, b, x) {
    const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return k * k * (3 - 2 * k);
  }
  function updateDouble(m, aKey, bKey, off) {
    const va = new THREE.Vector3(A[aKey].mesh.position.x, A[aKey].mesh.position.y, A[aKey].mesh.position.z);
    const vb = new THREE.Vector3(A[bKey].mesh.position.x, A[bKey].mesh.position.y, A[bKey].mesh.position.z);
    const dir = vb.clone().sub(va);
    const perp = new THREE.Vector3(-dir.y, dir.x, 0);
    if (perp.lengthSq() < 1e-8) perp.set(1, 0, 0);
    perp.normalize().multiplyScalar(off);
    setDynBond(m, [va.x + perp.x, va.y + perp.y, va.z + perp.z], [vb.x + perp.x, vb.y + perp.y, vb.z + perp.z]);
  }

  const demo = {
    controls: [{
      type: 'seg', key: 'cond', label: '水解条件', value: 'acid',
      options: [{ v: 'acid', label: '酸性（可逆）' }, { v: 'alkali', label: '碱性（不可逆）' }]
    }],
    note: '同一组原子连续显示水解：水/OH⁻ 靠近酯基碳 → 酯基 C—O 键断裂 → —OH 接到酯基碳、H 转向乙氧基 O → 生成乙酸（酸性）或乙酸根（碱性）和乙醇。酸性可逆、碱性不可逆；Na⁺ 是旁观离子，不画共价键。只表示断键与成键示意，不表示真实机理或速率。',
    update: function (t, s) {
      const alkali = (s.cond || 'acid') === 'alkali';
      const p = Math.min(1, (t % 14) / 11.0);

      const approach = smooth(0.00, 0.22, p);
      const coreMove = smooth(0.20, 0.68, p);
      const ethoxyMove = smooth(0.26, 0.72, p);
      const breakP = smooth(0.22, 0.44, p);
      const formP = smooth(0.43, 0.64, p);
      const transferP = smooth(0.42, 0.76, p);
      const labelOn = smooth(0.68, 0.86, p);

      // 主体骨架和乙氧基分别移动，形成“酯键被拉长、断裂”的可见过程。
      ['C0', 'C1', 'O2', 'H6', 'H7', 'H8'].forEach(function (key) {
        const rec = A[key];
        rec.mesh.position.set(
          rec.start[0] + (rec.end[0] - rec.start[0]) * coreMove,
          rec.start[1] + (rec.end[1] - rec.start[1]) * coreMove,
          rec.start[2] + (rec.end[2] - rec.start[2]) * coreMove
        );
      });
      ['O3', 'C4', 'C5', 'H9', 'H10', 'H11', 'H12', 'H13'].forEach(function (key) {
        const rec = A[key];
        rec.mesh.position.set(
          rec.start[0] + (rec.end[0] - rec.start[0]) * ethoxyMove,
          rec.start[1] + (rec.end[1] - rec.start[1]) * ethoxyMove,
          rec.start[2] + (rec.end[2] - rec.start[2]) * ethoxyMove
        );
      });

      // 水/OH⁻ 先靠近酯基碳，再随水解进入产物。
      const owA = lerp3(OW_START, OW_ATTACK, approach);
      const owPos = lerp3(owA, OW_END, coreMove);
      A.Ow.mesh.position.set(owPos[0], owPos[1], owPos[2]);

      // 转移到乙氧基的 H：先跟着水，断开后移动到乙氧基 O。
      const hFollow = [owPos[0] + 0.55, owPos[1] + 0.28, owPos[2]];
      const hPos = lerp3(hFollow, A.Ht.end, transferP);
      hPos[1] += Math.sin(Math.PI * transferP) * 0.28;
      A.Ht.mesh.position.set(hPos[0], hPos[1], hPos[2]);

      // 酸性时留在水 O 上的 H；碱性时没有这个 H。
      A.Hs.mesh.visible = !alkali;
      const hsOffset = lerp3([-0.55, 0.18, 0], [0.50, -0.63, 0], coreMove);
      A.Hs.mesh.position.set(owPos[0] + hsOffset[0], owPos[1] + hsOffset[1], owPos[2] + hsOffset[2]);

      // Na⁺ 只在碱性条件出现，保持无共价键的旁观离子。
      A.Na.mesh.visible = alkali;
      A.Na.mesh.position.set(3.05, 1.85, 0.45);

      // 所有动态键随原子移动；C1—O3 淡出，C1—Ow 与 O3—Ht 生成。
      Object.keys(B).forEach(function (key) {
        if (key === 'C1O2a' || key === 'C1O2b') return;
        const bond = B[key];
        setDynBond(bond.mesh, p3(A[bond.a]), p3(A[bond.b]));
      });
      updateDouble(B.C1O2a.mesh, 'C1', 'O2', -0.085);
      updateDouble(B.C1O2b.mesh, 'C1', 'O2', 0.085);

      B.C1O3.mesh.material.opacity = 1 - breakP;
      B.C1O3.mesh.visible = breakP < 0.985;
      B.C1Ow.mesh.material.opacity = formP;
      B.C1Ow.mesh.visible = formP > 0.015;
      B.OwHt.mesh.material.opacity = 1 - transferP;
      B.OwHt.mesh.visible = transferP < 0.985;
      B.O3Ht.mesh.material.opacity = transferP;
      B.O3Ht.mesh.visible = transferP > 0.015;
      B.OwHs.mesh.visible = !alkali;
      B.OwHs.mesh.material.opacity = alkali ? 0 : 1;

      setDynBond(hlBreak, p3(A.C1), p3(A.O3));
      hlBreak.visible = breakP < 0.92;
      hlBreak.material.opacity = 0.48 * (1 - breakP);
      setDynBond(hlForm, p3(A.C1), p3(A.Ow));
      hlForm.visible = formP > 0.02 && formP < 0.98;
      hlForm.material.opacity = 0.32 * formP * (1 - formP) * 4;

      // 原子标签跟随原子；关键 O 的标签按反应阶段改变含义。
      Object.keys(A).forEach(function (key) {
        const rec = A[key];
        if (!rec.label) return;
        rec.label.position.set(rec.mesh.position.x, rec.mesh.position.y + rec.labelDy, rec.mesh.position.z);
      });
      A.Ow.label.element.textContent = p < 0.52
        ? (alkali ? 'OH⁻' : 'H₂O')
        : (alkali ? 'O⁻' : 'O—H');
      naTag.position.set(3.05, 2.28, 0.45);
      naTag.element.style.opacity = (alkali && window.innerWidth >= 640) ? '1' : '0';

      acidTag.position.set(-1.5, 2.16, 0);
      ethanolTag.position.set(2.25, 1.40, 0);
      acidTag.element.textContent = alkali ? 'CH₃COO⁻（乙酸根）' : 'CH₃COOH（乙酸）';
      ethanolTag.element.textContent = 'C₂H₅OH（乙醇）';
      // 窄屏优先保证结构骨架和方程式可读，隐藏两个产物组标签，避免与原子标签重叠。
      const compact = window.innerWidth < 980;
      const tagAlpha = compact ? 0 : labelOn;
      acidTag.element.style.opacity = String(tagAlpha);
      ethanolTag.element.style.opacity = String(tagAlpha);

      if (p < 0.22) phaseLabel.element.textContent = alkali ? '① OH⁻ 靠近酯基碳' : '① H₂O 靠近酯基碳';
      else if (p < 0.44) phaseLabel.element.textContent = '② 酯基 C—O 键断裂';
      else if (p < 0.72) phaseLabel.element.textContent = '③ —OH 接到酯基碳，H 转向乙氧基 O';
      else phaseLabel.element.textContent = alkali ? '④ 生成乙酸根和乙醇' : '④ 生成乙酸和乙醇';

      condLabel.element.textContent = alkali
        ? '碱性（NaOH）：不可逆水解，生成乙酸钠和乙醇'
        : '酸性（稀硫酸）：可逆水解，生成乙酸和乙醇';
      eqLabel.element.textContent = alkali
        ? 'CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH（不可逆）'
        : 'CH₃COOC₂H₅ + H₂O ⇌ CH₃COOH + C₂H₅OH（可逆）';
    }
  };

  demo.update(0, { cond: 'acid' });
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.2, 1), demo: demo });
}

/* ============================================================
   选择性必修1 · 装置示意
   ============================================================ */

function tube(parent, points, radius, color, opacity) {
  const curve = new THREE.CatmullRomCurve3(points.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  const geo = new THREE.TubeGeometry(curve, 48, radius, 12, false);
  const m = new THREE.Mesh(geo, mat(color, { roughness: 0.35, transparent: opacity != null && opacity < 1, opacity: opacity == null ? 1 : opacity }));
  parent.add(m);
  return m;
}

function makeBeaker(parent, x, radius, height, liquidColor, liquidHeight) {
  const grp = new THREE.Group();
  parent.add(grp);
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.92, height, 36, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xbdd7f7, transparent: true, opacity: 0.18, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  glass.position.set(x, 0, 0);
  grp.add(glass);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.92, radius * 0.92, 0.06, 36), mat(0xbdd7f7, { transparent: true, opacity: 0.22, roughness: 0.1 }));
  bottom.position.set(x, -height / 2, 0);
  grp.add(bottom);
  let liquid = null;
  if (liquidHeight > 0) {
    liquid = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.93, radius * 0.9, liquidHeight, 36, 1, false),
      mat(liquidColor, { transparent: true, opacity: 0.38, roughness: 0.15, depthWrite: false })
    );
    liquid.position.set(x, -height / 2 + liquidHeight / 2 + 0.03, 0);
    grp.add(liquid);
    // 液面轮廓线：让盐桥末端是否浸入液体、气泡是否在液面逸出一眼可辨。
    const pts = [];
    for (let i = 0; i < 48; i++) {
      const a = Math.PI * 2 * i / 48;
      pts.push(new THREE.Vector3(x + Math.cos(a) * radius * 0.93, -height / 2 + liquidHeight + 0.03, Math.sin(a) * radius * 0.93));
    }
    const surface = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.6 })
    );
    grp.add(surface);
  }
  return { group: grp, glass: glass, liquid: liquid };
}

function galvanic() {
  const g = new THREE.Group();
  const leftB = makeBeaker(g, -2.5, 1.45, 3.4, 0xdbeafe, 2.3);
  const rightB = makeBeaker(g, 2.5, 1.45, 3.4, 0x60a5fa, 2.3);

  // 电极
  const zn = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.0, 0.62), mat(0x94a3b8, { metalness: 0.55, roughness: 0.35 }));
  zn.position.set(-2.5, 0.15, 0);
  g.add(zn);
  const cu = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.0, 0.62), mat(0xc2410c, { metalness: 0.55, roughness: 0.35 }));
  cu.position.set(2.5, 0.15, 0);
  g.add(cu);

  // 导线
  const wirePts = [[-2.5, 1.7, 0], [-2.5, 3.35, 0], [2.5, 3.35, 0], [2.5, 1.7, 0]];
  tube(g, wirePts, 0.065, 0x334155, 1);
  const wireCurve = new THREE.CatmullRomCurve3(wirePts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));

  // 电子箭头与移动电子
  const eArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1.7, 3.55, 0), 2.6, 0x1d4ed8, 0.3, 0.16);
  g.add(eArrow);
  addLabel(g, 'e⁻（Zn → Cu，经外电路）', [0, 3.85, 0], 'device-lbl');
  const eDots = [];
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
    g.add(d);
    eDots.push(d);
  }

  /* ---------------- 连接方式 1：盐桥（双杯） ---------------- */
  const bridgeG = new THREE.Group();
  g.add(bridgeG);
  const bridgePts = [
    [-2.02, -0.55, 0], [-2.02, 2.28, 0], [-1.42, 2.55, 0], [-0.50, 2.64, 0],
    [0.50, 2.64, 0], [1.42, 2.55, 0], [2.02, 2.28, 0], [2.02, -0.55, 0]
  ];
  const saltBridge = tube(bridgeG, bridgePts, 0.15, 0xcbd5e1, 0.72);
  const bridgeCurve = new THREE.CatmullRomCurve3(bridgePts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  const kDots = [], clDots = [];
  for (let i = 0; i < 4; i++) {
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), new THREE.MeshBasicMaterial({ color: 0x7c3aed }));
    const cl = new THREE.Mesh(new THREE.SphereGeometry(0.10, 10, 8), new THREE.MeshBasicMaterial({ color: 0x16a34a }));
    bridgeG.add(k); bridgeG.add(cl);
    kDots.push(k); clDots.push(cl);
  }
  const saltLabel = addLabel(bridgeG, '盐桥（KCl）', [0, 2.95, 0], 'device-lbl');
  addLabel(bridgeG, 'K⁺ →', [0.82, 2.25, 0], 'ion-lbl');
  addLabel(bridgeG, '← Cl⁻', [-0.82, 2.25, 0], 'ion-lbl');

  /* ---------------- 连接方式 2：阴离子交换膜（单槽双室） ---------------- */
  const tankG = new THREE.Group();
  tankG.visible = false;
  g.add(tankG);
  const tankW = 6.5, tankH = 3.4, tankD = 3.0, liqH = 2.3;
  const tankGlass = new THREE.Mesh(
    new THREE.BoxGeometry(tankW, tankH, tankD),
    new THREE.MeshPhysicalMaterial({ color: 0xbdd7f7, transparent: true, opacity: 0.16, roughness: 0.08, metalness: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  tankG.add(tankGlass);
  const tankBottom = new THREE.Mesh(new THREE.BoxGeometry(tankW, 0.06, tankD), mat(0xbdd7f7, { transparent: true, opacity: 0.22, roughness: 0.1 }));
  tankBottom.position.set(0, -tankH / 2, 0);
  tankG.add(tankBottom);
  const tankRim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(tankW, tankH, tankD)),
    new THREE.LineBasicMaterial({ color: 0x93b4d8, transparent: true, opacity: 0.65 })
  );
  tankG.add(tankRim);
  // 左右两室的溶液
  const tankLiquids = [];
  [[-1.62, 0xdbeafe, 3.1], [1.62, 0x60a5fa, 3.1]].forEach(function (pair) {
    const lq = new THREE.Mesh(
      new THREE.BoxGeometry(pair[2], liqH, 2.86),
      mat(pair[1], { transparent: true, opacity: 0.40, roughness: 0.15, depthWrite: false })
    );
    lq.position.set(pair[0], -tankH / 2 + liqH / 2 + 0.03, 0);
    tankG.add(lq);
    tankLiquids.push(lq);
  });
  // 阴离子交换膜（阴膜）：只允许阴离子通过，阻止 Zn²⁺、Cu²⁺ 等金属阳离子混合。
  const memMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  const membrane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.55, 2.9), memMat);
  membrane.position.set(0, -0.40, 0);
  tankG.add(membrane);
  const memFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.08, 2.55, 2.9)),
    new THREE.LineBasicMaterial({ color: 0x0284c7, transparent: true, opacity: 0.75 })
  );
  memFrame.position.copy(membrane.position);
  tankG.add(memFrame);
  addLabel(tankG, '阴离子交换膜（阴膜，只允许阴离子通过）', [0, 1.15, 0], 'device-lbl');
  addLabel(tankG, 'Zn²⁺、Cu²⁺ 不穿膜混合', [0, 1.72, 0], 'ion-lbl');
  addLabel(tankG, 'SO₄²⁻ 穿膜：右室 → 左室', [0.15, 0.15, 0.95], 'ion-lbl');
  // 能穿过阴膜的 SO₄²⁻：由 CuSO₄ 侧（右室）移向 ZnSO₄ 侧（左室）。
  const so4Ions = [];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0x0f766e, transparent: true, opacity: 0.9 }));
    s.userData.phase = i / 5;
    s.userData.z = (i % 2 ? 0.45 : -0.35);
    s.userData.y = -1.05 + i * 0.24;
    tankG.add(s);
    so4Ions.push(s);
  }

  // Cu 析出
  const cuDeposit = new THREE.Group();
  g.add(cuDeposit);
  for (let i = 0; i < 12; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.085 + (i % 3) * 0.022, 10, 8), mat(0xdc2626, { metalness: 0.4, roughness: 0.42 }));
    d.position.set(2.5 + (i % 2 ? 0.18 : -0.18), -0.9 + (i % 6) * 0.28, (i % 3 - 1) * 0.17);
    d.scale.setScalar(0.01);
    cuDeposit.add(d);
  }

  // Zn 溶解出的 Zn²⁺
  const znIons = [];
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshBasicMaterial({ color: 0xb8c2cf }));
    g.add(d);
    znIons.push(d);
  }
  // 溶液中的 Cu²⁺
  const cuIons = [];
  for (let i = 0; i < 8; i++) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), new THREE.MeshBasicMaterial({ color: 0x2563eb, transparent: true, opacity: 0.9 }));
    g.add(d);
    cuIons.push({ mesh: d, phase: i / 8, y: -1.15 + (i % 4) * 0.42, ang: i * 1.31 });
  }

  // 浓度条
  function concentrationBar(x, color, text) {
    const grp = new THREE.Group();
    const track = new THREE.Mesh(new THREE.BoxGeometry(0.26, 2.2, 0.26), new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.65 }));
    track.position.set(x, -0.55, 0);
    grp.add(track);
    const fill = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1, 0.27), mat(color, { roughness: 0.5 }));
    grp.add(fill);
    addLabel(grp, text, [x, 0.85, 0], 'device-lbl');
    g.add(grp);
    return { fill: fill, baseY: -1.65, maxH: 2.2 };
  }
  const znBar = concentrationBar(-4.35, 0x94a3b8, 'c(Zn²⁺) ↑');
  const cuBar = concentrationBar(4.35, 0x2563eb, 'c(Cu²⁺) ↓');
  const barNote = addLabel(g, '浓度变化：Zn²⁺ 增大、Cu²⁺ 减小（示意）', [0, -3.05, 0], 'note-lbl');

  addLabel(g, 'Zn（负极）', [-2.5, -1.95, 0], 'device-lbl');
  addLabel(g, 'Cu（正极）', [2.5, -1.95, 0], 'device-lbl');
  addLabel(g, 'Zn − 2e⁻ → Zn²⁺', [-2.5, -2.42, 0], 'note-lbl');
  addLabel(g, 'Cu²⁺ + 2e⁻ → Cu', [2.5, -2.42, 0], 'note-lbl');
  addLabel(g, 'ZnSO₄ 溶液', [-2.5, -0.85, 1.55], 'device-lbl');
  addLabel(g, 'CuSO₄ 溶液', [2.5, -0.85, 1.55], 'device-lbl');
  addLabel(g, 'Zn²⁺ 进入溶液', [-3.6, 0.5, 0.8], 'ion-lbl');
  addLabel(g, 'Cu²⁺ 得电子沉积', [3.6, 0.5, 0.8], 'ion-lbl');

  const cuBlue = new THREE.Color(0x60a5fa);
  const cuLight = new THREE.Color(0xbfdbfe);
  let onTime = 0, lastT = 0, lastMode = 'bridge';
  const demo = {
    controls: [{
      type: 'seg', key: 'connect', label: '连接方式', value: 'bridge',
      options: [
        { v: 'bridge', label: '盐桥（KCl）' },
        { v: 'membrane', label: '阴离子交换膜（阴膜）' },
        { v: 'off', label: '断开' }
      ]
    }],
    note: '盐桥与阴离子交换膜（阴膜）都能闭合回路、平衡电荷：盐桥中 K⁺ 移向 CuSO₄ 侧、Cl⁻ 移向 ZnSO₄ 侧；阴膜只让阴离子通过，所以 SO₄²⁻ 从 CuSO₄ 侧穿膜进入 ZnSO₄ 侧，Zn²⁺、Cu²⁺ 留在各自一室、不混合。若改用阳膜，Zn²⁺、Cu²⁺ 等金属阳离子会穿膜迁移而混合。电子只在导线中移动；离子数目与浓度条为示意。',
    onReset: function () { onTime = 0; lastT = 0; },
    update: function (t, s) {
      const mode = s.connect || 'bridge';
      const on = mode !== 'off';
      const membraneMode = mode === 'membrane';
      const dt = Math.max(0, Math.min(0.12, t - lastT));
      lastT = t;
      if (mode !== lastMode) { onTime = 0; lastMode = mode; }
      if (on) onTime += dt; else onTime = 0;
      const prog = Math.min(1, onTime / 12);

      setGroupVisible(leftB.group, !membraneMode);
      setGroupVisible(rightB.group, !membraneMode);
      setGroupVisible(bridgeG, mode === 'bridge');
      setGroupVisible(tankG, membraneMode);
      saltBridge.visible = mode === 'bridge';
      eArrow.visible = on;
      saltLabel.element.textContent = mode === 'off' ? '无连接：回路断开' : '盐桥（KCl）';
      if (rightB.liquid) rightB.liquid.material.color.copy(cuBlue).lerp(cuLight, prog * 0.75);
      tankLiquids.forEach(function (lq, i) {
        if (i === 1) lq.material.color.copy(cuBlue).lerp(cuLight, prog * 0.75);
      });
      eDots.forEach(function (d, i) {
        d.visible = on;
        if (!on) return;
        const u = (t * 0.16 + i / eDots.length) % 1;
        d.position.copy(wireCurve.getPointAt(u));
      });
      kDots.forEach(function (d, i) {
        d.visible = on;
        if (!on) return;
        const u = (t * 0.12 + i / kDots.length) % 1;
        d.position.copy(bridgeCurve.getPointAt(u));
      });
      clDots.forEach(function (d, i) {
        d.visible = on;
        if (!on) return;
        const u = (t * 0.12 + i / clDots.length) % 1;
        d.position.copy(bridgeCurve.getPointAt(1 - u));
      });
      cuDeposit.children.forEach(function (d, i) {
        const v = on ? Math.min(1, Math.max(0, prog * 12 - i)) : 0;
        d.scale.setScalar(Math.max(0.01, v));
      });
      // Zn²⁺：阴膜模式下留在左室；靠近阴膜后返回，不穿膜进入右室
      znIons.forEach(function (d, i) {
        const vis = on && (membraneMode || i < Math.round(6 * prog));
        d.visible = vis;
        if (!vis) return;
        if (membraneMode) {
          const u = (t * 0.13 + i / 6) % 1;
          const left = Math.abs(Math.sin(u * Math.PI));
          d.position.set(-0.22 - left * 1.55, -1.15 + (i % 3) * 0.42 + Math.sin(u * 3.14) * 0.18, (i % 2 ? 0.34 : -0.34));
        } else {
          const u = (t * 0.18 + i / 6) % 1;
          const r = 0.26 + u * 0.95;
          d.position.set(-2.5 + Math.cos(i * 1.7) * r, -1.2 + (i % 3) * 0.42 + u * 0.2, Math.sin(i * 1.7) * r * 0.7);
        }
      });
      // SO₄²⁻：阴膜只让阴离子通过，从 CuSO₄ 侧（右室）穿过阴膜进入 ZnSO₄ 侧（左室）
      so4Ions.forEach(function (sph, i) {
        const u = (t * 0.16 + sph.userData.phase) % 1;
        const x = 1.15 - u * 2.5;
        sph.position.set(x, sph.userData.y, sph.userData.z);
      });
      // Cu²⁺：向铜电极迁移，靠到表面后消失（得电子沉积）
      cuIons.forEach(function (c, i) {
        const alive = on && i < Math.round(8 * (1 - prog * 0.9));
        c.mesh.visible = alive;
        if (!alive) return;
        const u = (t * 0.22 + c.phase) % 1;
        const r = 1.05 - u * 0.85;
        c.mesh.position.set(2.5 + Math.cos(c.ang) * r * 0.9, c.y + u * 0.05, Math.sin(c.ang) * r * 0.75);
        c.mesh.material.opacity = 0.9 * (1 - Math.pow(u, 6));
      });
      const hZn = 0.3 + prog * 1.9;
      const hCu = 2.1 - prog * 1.8;
      znBar.fill.scale.set(1, hZn, 1);
      znBar.fill.position.set(-4.35, znBar.baseY + hZn / 2, 0);
      cuBar.fill.scale.set(1, hCu, 1);
      cuBar.fill.position.set(4.35, cuBar.baseY + hCu / 2, 0);
      barNote.element.textContent = on
        ? '浓度变化：c(Zn²⁺) 增大、c(Cu²⁺) 减小（示意）'
        : '回路断开：离子不迁移，浓度不变';
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.25, 1), demo: demo });
}

function electrolysis() {
  const g = new THREE.Group();
  makeBeaker(g, 0, 2.05, 3.5, 0x7ec8e3, 2.4);

  // 电极：石墨为黑灰色
  [-1.05, 1.05].forEach(function (x) {
    const el = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.0, 0.52), mat(0x191c21, { roughness: 0.72, metalness: 0.1 }));
    el.position.set(x, 0.1, 0);
    g.add(el);
  });

  // 电源
  const src = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.8, 0.62), mat(0x1e293b, { roughness: 0.5 }));
  src.position.set(0, 3.35, 0);
  g.add(src);
  addLabel(g, '+', [-0.55, 3.35, 0.4], 'device-lbl');
  addLabel(g, '−', [0.55, 3.35, 0.4], 'device-lbl');

  // 导线与电子路径
  const leftPts = [[-1.05, 1.6, 0], [-1.05, 2.55, 0], [-0.55, 2.55, 0], [-0.55, 3.0, 0]];
  const rightPts = [[0.55, 3.0, 0], [0.55, 2.55, 0], [1.05, 2.55, 0], [1.05, 1.6, 0]];
  tube(g, leftPts, 0.06, 0x334155, 1);
  tube(g, rightPts, 0.06, 0x334155, 1);
  const leftCurve = new THREE.CatmullRomCurve3(leftPts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  const rightCurve = new THREE.CatmullRomCurve3(rightPts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  addLabel(g, 'e⁻', [-1.55, 2.55, 0], 'device-lbl');

  const eDots = [];
  for (let i = 0; i < 6; i++) {
    const a = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
    g.add(a); g.add(b);
    eDots.push({ mesh: a, curve: leftCurve, off: 0 });
    eDots.push({ mesh: b, curve: rightCurve, off: 0.5 });
  }

  // 阳极气泡：Cl₂ 为黄绿色气体
  let seed = 19;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  const bubbles = [];
  for (let i = 0; i < 14; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.08 + rnd() * 0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xb9d43a, transparent: true, opacity: 0.88 }));
    b.userData.phase = rnd();
    b.userData.x = -1.05 + (rnd() - 0.5) * 0.45;
    b.userData.z = (rnd() - 0.5) * 0.55;
    b.userData.startY = -1.35 + rnd() * 0.85;
    g.add(b);
    bubbles.push(b);
  }
  // 阴极析出铜：红色
  const deposits = [];
  for (let i = 0; i < 24; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.085 + rnd() * 0.06, 10, 8), mat(0xdc2626, { metalness: 0.35, roughness: 0.45 }));
    // 铜只在浸入液面以下的阴极表面析出；优先铺在朝前的电极面上，保证看得出来。
    const y = -1.25 + rnd() * 1.55;
    let x, z;
    if (i % 3 === 0) {
      x = 1.18 + rnd() * 0.05;
      z = (rnd() - 0.5) * 0.34;
    } else {
      x = 1.05 + (rnd() - 0.5) * 0.20;
      z = 0.28 + rnd() * 0.03;
    }
    c.position.set(x, y, z);
    c.scale.setScalar(0.01);
    g.add(c);
    deposits.push(c);
  }
  // 溶液中的离子：Cu²⁺ 蓝色；Cl⁻ 无色，用浅灰白小球 + 细边示意
  function ionMesh(color, r, withOutline) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: 0.92 }));
    if (withOutline) {
      const shell = new THREE.Mesh(
        new THREE.SphereGeometry(r * 1.32, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.42, side: THREE.BackSide, depthWrite: false })
      );
      m.add(shell);
    }
    return m;
  }
  const ions = [];
  for (let i = 0; i < 10; i++) {
    const cu = ionMesh(0x2563eb, 0.085, false);
    const cl = ionMesh(0xe8edf5, 0.075, true);
    cu.userData.kind = 'cu'; cu.userData.phase = rnd(); cu.userData.z = (rnd() - 0.5) * 0.8; cu.userData.y = -1.0 + rnd() * 1.7;
    cl.userData.kind = 'cl'; cl.userData.phase = rnd(); cl.userData.z = (rnd() - 0.5) * 0.8; cl.userData.y = -1.0 + rnd() * 1.7;
    g.add(cu); g.add(cl);
    ions.push(cu, cl);
  }

  addLabel(g, '阳极（石墨）：2Cl⁻ − 2e⁻ → Cl₂↑', [-1.05, -1.85, 0], 'device-lbl');
  addLabel(g, '阴极（石墨）：Cu²⁺ + 2e⁻ → Cu', [1.05, -2.38, 0], 'device-lbl');
  addLabel(g, 'Cu²⁺（蓝色）', [1.5, 0.75, 0.95], 'ion-lbl');
  addLabel(g, 'Cl⁻（无色，浅灰白示意）', [-1.35, 0.35, 0.95], 'ion-lbl');
  addLabel(g, 'Cl₂（黄绿色）', [-2.25, 1.15, 0], 'ion-lbl');
  addLabel(g, '析出 Cu（红色）', [1.95, -0.6, 0.85], 'ion-lbl');
  addLabel(g, '石墨电极（黑灰色）', [0, 1.95, 0], 'device-lbl');
  const title = addLabel(g, '电解 CuCl₂ 溶液 · 通电', [0, -2.95, 0], 'note-lbl');

  const demo = {
    controls: [{ type: 'toggle', key: 'power', label: '通电', value: true }],
    note: 'Cu²⁺ 用蓝色小球、Cl⁻ 用无色的浅灰白小球（只加细边以便看清）；Cl₂ 为黄绿色气体，阴极析出的铜为红色，石墨电极为黑灰色。通电时 Cl₂ 在液面逸出，Cu 只在液面以下的阴极析出；电子经导线、离子在溶液中迁移，气泡/析出量为示意。',
    update: function (t, s) {
      const on = !!s.power;
      title.element.textContent = on ? '电解 CuCl₂ 溶液 · 通电' : '电解 CuCl₂ 溶液 · 断电';
      const prog = on ? (t % 10) / 10 : 0;
      bubbles.forEach(function (b) {
        b.visible = on;
        if (!on) return;
        const u = (t * 0.35 + b.userData.phase) % 1;
        const y = b.userData.startY + (0.54 - b.userData.startY) * u;
        // 气泡离开电极后向左侧漂移，到液面附近逐渐消失，不再贴着电极升到液面外。
        const drift = u > 0.55 ? (u - 0.55) * 0.62 : 0;
        b.position.set(
          b.userData.x - drift,
          y,
          b.userData.z + Math.sin(t * 1.8 + b.userData.phase * 6.28) * 0.035
        );
        const fade = Math.min(1, u / 0.08) * Math.min(1, (1 - u) / 0.12);
        b.material.opacity = 0.9 * fade;
      });
      deposits.forEach(function (d, i) {
        const v = on ? Math.min(1, Math.max(0, prog * deposits.length - i)) : 0;
        d.scale.setScalar(Math.max(0.01, v));
      });
      eDots.forEach(function (e, i) {
        e.mesh.visible = on;
        if (!on) return;
        const u = (t * 0.18 + (i % 6) / 6) % 1;
        e.mesh.position.copy(e.curve.getPointAt(u));
      });
      ions.forEach(function (io) {
        io.visible = on;
        if (!on) return;
        const u = (t * 0.14 + io.userData.phase) % 1;
        if (io.userData.kind === 'cu') {
          io.position.set(-1.0 + u * 2.0, io.userData.y, io.userData.z);
          io.material.opacity = 0.9 * (1 - Math.abs(u - 0.5) * 0.8);
        } else {
          io.position.set(1.0 - u * 2.0, io.userData.y, io.userData.z);
          io.material.opacity = 0.9 * (1 - Math.abs(u - 0.5) * 0.8);
        }
      });
    }
  };

  centerGroup(g);
  return result(g, {
    viewDir: new THREE.Vector3(0, 0.22, 1), demo: demo,
    marks: [
      { label: 'Cu²⁺（蓝）', color: '#2563eb' },
      { label: 'Cl⁻（无色）', color: '#e8edf5' },
      { label: 'Cl₂（黄绿）', color: '#b9d43a' },
      { label: '析出 Cu（红）', color: '#dc2626' }
    ]
  });
}

function corrosion(model, state) {
  const mode = state.example || 'oxygen';
  const g = new THREE.Group();
  const iron = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.55, 3.0), mat(0x6b7280, { metalness: 0.55, roughness: 0.5 }));
  iron.position.set(0, -0.7, 0);
  g.add(iron);

  // 水膜：覆盖在金属表面的一层电解质溶液薄膜（厚度可调，半透明、明显可见）
  const filmMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc, transparent: true, opacity: 0.42, roughness: 0.08, metalness: 0,
    depthWrite: false, side: THREE.DoubleSide
  });
  const FILM_H = 0.30;
  const film = new THREE.Mesh(new THREE.BoxGeometry(5.0, FILM_H, 2.8), filmMat);
  film.position.set(0, -0.425 + FILM_H / 2, 0);
  g.add(film);
  const filmRim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(5.0, FILM_H, 2.8)),
    new THREE.LineBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.55 })
  );
  filmRim.position.copy(film.position);
  g.add(filmRim);
  const filmLabel = addLabel(g, '水膜（电解质溶液薄膜）', [-1.75, -0.05, 1.55], 'layer-lbl');

  // 微电池：Fe 阳极 + C 阴极
  const fe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 14), mat(0xb45309, { metalness: 0.4 }));
  fe.position.set(-0.9, -0.25, 0);
  g.add(fe);
  const c = new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), mat(0x1f2937, { roughness: 0.6 }));
  c.position.set(0.85, -0.2, 0.25);
  g.add(c);
  addLabel(g, 'Fe（阳极）', [-0.9, 0.25, 0], 'ion-lbl');
  addLabel(g, 'C（阴极）', [0.85, 0.28, 0.25], 'ion-lbl');
  const eArrow = new THREE.ArrowHelper(new THREE.Vector3(1, 0, 0), new THREE.Vector3(-0.55, 0.0, 0), 1.15, 0x1d4ed8, 0.2, 0.12);
  g.add(eArrow);
  addLabel(g, 'e⁻', [0.05, 0.3, 0], 'device-lbl');
  const eDot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }));
  g.add(eDot);

  let movers = [], hIons = [], hBubbles = [], ohIons = [], o2Label = null, ohLabel = null;

  if (mode === 'oxygen') {
    [[-1.4, 2.1, 0.7], [0.3, 2.55, -0.5], [1.6, 2.2, 0.8]].forEach(function (p, idx) {
      const mg = new THREE.Group();
      const a = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), mat(0xef4444));
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8), mat(0xef4444));
      a.position.set(-0.18, 0, 0);
      b.position.set(0.18, 0, 0);
      mg.add(a); mg.add(b);
      addLine(mg, [[-0.18, 0, 0], [0.18, 0, 0]], 0xef4444, 0.7);
      const ar = new THREE.ArrowHelper(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, -0.3, 0), 0.95, 0xef4444, 0.16, 0.1);
      mg.add(ar);
      mg.position.set(p[0], p[1], p[2]);
      g.add(mg);
      movers.push({ obj: mg, base: p, phase: idx / 3 });
    });
    o2Label = addLabel(g, 'O₂（被消耗）', [-1.5, 2.9, 0.7], 'device-lbl');
    // OH⁻ 生成：在水膜内的阴极附近出现，向水膜中扩散
    for (let i = 0; i < 6; i++) {
      const oh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 }));
      oh.userData.phase = i / 6;
      oh.userData.x = 1.28 + (i % 3) * 0.30;
      oh.userData.z = (i % 2 ? 0.42 : -0.18) + (i % 3 - 1) * 0.12;
      g.add(oh);
      ohIons.push(oh);
    }
    ohLabel = addLabel(g, '生成 OH⁻', [1.55, -0.05, 0.55], 'ion-lbl');
    addLabel(g, 'O₂ + 2H₂O + 4e⁻ → 4OH⁻', [1.4, 0.95, 0], 'note-lbl');
    addLabel(g, 'Fe − 2e⁻ → Fe²⁺', [-2.1, 0.95, 0], 'note-lbl');
    addLabel(g, '吸氧腐蚀（中性/弱酸性）', [0, -1.55, 0], 'note-lbl');
  } else {
    // H⁺ 在水膜中移向阴极（C），得电子生成 H₂
    for (let i = 0; i < 6; i++) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 1 }));
      h.userData.phase = i / 6;
      h.userData.y = -0.36 + (i % 3) * 0.07;
      h.userData.z = (i % 2 ? 0.35 : -0.2);
      g.add(h);
      hIons.push(h);
    }
    for (let i = 0; i < 8; i++) {
      const br = 0.12 + (i % 3) * 0.035;
      const b = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), new THREE.MeshBasicMaterial({ color: 0x9dc3dd, transparent: true, opacity: 0.9 }));
      b.userData.phase = i / 8;
      g.add(b);
      hBubbles.push(b);
    }
    addLabel(g, 'H⁺', [-1.55, -0.28, 0.55], 'device-lbl');
    addLabel(g, 'H₂↑（气泡）', [0.9, 1.55, 0], 'device-lbl');
    addLabel(g, '2H⁺ + 2e⁻ → H₂↑', [1.4, 0.95, 0], 'note-lbl');
    addLabel(g, 'Fe − 2e⁻ → Fe²⁺', [-2.1, 0.95, 0], 'note-lbl');
    addLabel(g, '析氢腐蚀（酸性）', [0, -1.55, 0], 'note-lbl');
  }

  const demo = {
    controls: [{ type: 'slider', key: 'thickness', label: '水膜厚度/高亮', min: 0, max: 1, step: 0.01, value: 0.4 }],
    note: mode === 'oxygen'
      ? '水膜覆盖在钢铁表面（半透明蓝色层，可拖滑块调厚度/亮度）。中性或弱酸性时发生吸氧腐蚀：O₂ 被消耗，在阴极生成 OH⁻；电子由 Fe 流向 C。水膜、微电池为示意。'
      : '水膜覆盖在钢铁表面（半透明蓝色层，可拖滑块调厚度/亮度）。酸性较强时发生析氢腐蚀：H⁺ 在阴极得电子生成 H₂ 气泡；电子由 Fe 流向 C。气泡量为示意。',
    update: function (t, s) {
      const k = s.thickness == null ? 0.4 : s.thickness;
      const h = 0.16 + k * 0.42;
      film.scale.y = h / FILM_H;
      film.position.y = -0.425 + h / 2;
      filmRim.scale.y = film.scale.y;
      filmRim.position.y = film.position.y;
      filmMat.opacity = 0.26 + k * 0.32;
      filmRim.material.opacity = 0.35 + k * 0.4;
      filmLabel.position.set(-1.75, -0.425 + h + 0.22, 1.55);
      if (mode === 'oxygen') {
        movers.forEach(function (m) {
          const u = (t * 0.20 + m.phase) % 1;
          m.obj.position.set(m.base[0], 2.45 - u * 2.05, m.base[2]);
          // 到达水膜表面后被消耗（缩小消失），表示 O₂ 被还原
          const sc = Math.max(0.02, Math.min(1, (1 - u) * 2.6));
          m.obj.scale.setScalar(sc);
          m.obj.visible = sc > 0.05;
        });
        ohIons.forEach(function (oh) {
          const u = (t * 0.34 + oh.userData.phase) % 1;
          oh.position.set(oh.userData.x - u * 0.62, -0.28 + u * 0.20, oh.userData.z + Math.sin(t + oh.userData.phase * 6) * 0.10);
          oh.material.opacity = 0.25 + 0.75 * Math.min(1, u * 3) * Math.min(1, (1 - u) * 2);
        });
      } else {
        hIons.forEach(function (h) {
          // H⁺ 从水膜中移向阴极（C，x≈0.85），到达电极后消失（得电子）
          const u = (t * 0.45 + h.userData.phase) % 1;
          h.position.set(-0.35 + u * 1.15, h.userData.y + u * 0.02, h.userData.z);
          h.material.opacity = Math.min(1, (1 - u) * 3);
        });
        hBubbles.forEach(function (b) {
          const u = (t * 0.38 + b.userData.phase) % 1;
          b.position.set(0.85 + Math.sin(t * 2 + b.userData.phase * 6) * 0.09, -0.25 + u * 2.3, 0.25 + (b.userData.phase - 0.5) * 0.3);
          b.material.opacity = 0.9 * Math.min(1, u * 6) * Math.min(1, (1 - u) * 2);
        });
      }
      eDot.position.set(-0.55 + ((t * 0.35) % 1) * 1.2, 0.0, 0);
    }
  };

  centerGroup(g);
  return result(g, {
    viewDir: new THREE.Vector3(0, 0.35, 1), demo: demo,
    marks: [{ label: '水膜', color: '#7dd3fc' }]
  });
}

/* ============================================================
   选择性必修2 · 原子轨道、杂化、σ/π、VSEPR
   ============================================================ */

defineMolVariants();

function orbitals() {
  const g = new THREE.Group();
  const outlineG = new THREE.Group();
  const cloudG = new THREE.Group();
  g.add(outlineG);
  g.add(cloudG);
  let seed = 37;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

  // 原子核位置（两种表示共用）
  function addNucleusAt(x) {
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    nuc.position.set(x, 0, 0);
    nuc.userData.legendMark = { label: '原子核', color: '#dc2626' };
    g.add(nuc);
  }
  addNucleusAt(-2.55);
  addNucleusAt(2.2);
  addLabel(g, '原子核', [-2.55, 0.36, 0], 'atom-lbl');

  // s 轨道：球壳轮廓
  const s1 = new THREE.Mesh(new THREE.SphereGeometry(1.35, 28, 18), new THREE.MeshBasicMaterial({ color: 0x5b8def, transparent: true, opacity: 0.18, depthWrite: false }));
  s1.position.set(-2.55, 0, 0);
  outlineG.add(s1);
  const s2 = new THREE.Mesh(new THREE.SphereGeometry(1.35, 18, 12), new THREE.MeshBasicMaterial({ color: 0x5b8def, wireframe: true, transparent: true, opacity: 0.20 }));
  s2.position.set(-2.55, 0, 0);
  outlineG.add(s2);
  addLabel(g, 's 轨道 · 球形', [-2.55, 1.85, 0], 'orb-lbl');

  // p 轨道：三个方向、三种颜色，与参考图一致
  const pColors = [0x2563eb, 0x0d9488, 0x7c3aed];
  const pAxes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  addPOrbital(outlineG, [2.2, 0, 0], [1, 0, 0], 2.7, 0.46, pColors[0], { opacity: 0.34 });
  addPOrbital(outlineG, [2.2, 0, 0], [0, 1, 0], 2.7, 0.46, pColors[1], { opacity: 0.30 });
  addPOrbital(outlineG, [2.2, 0, 0], [0, 0, 1], 2.7, 0.46, pColors[2], { opacity: 0.28 });
  addHtmlLabel(g, 'p<sub>x</sub>', [2.2 + 1.95, 0.2, 0], 'orb-lbl');
  addHtmlLabel(g, 'p<sub>y</sub>', [2.2, 1.95, 0], 'orb-lbl');
  addHtmlLabel(g, 'p<sub>z</sub>', [2.2 + 0.55, 0.25, 1.95], 'orb-lbl');
  addLabel(g, 'p 轨道 · 哑铃形，三个方向互相垂直', [2.2, 2.55, 0], 'orb-lbl');
  addLine(g, [[2.2, -1.5, 0], [2.2, 1.5, 0]], 0x9aa8bd, 0.35);
  addLine(g, [[0.8, 0, 0], [3.6, 0, 0]], 0x9aa8bd, 0.35);

  // 电子云点阵：点越密，电子出现概率越大；不是电子本身，也不是运动轨迹。
  function addPoints(positions, color) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: color, size: 0.062, transparent: true, opacity: 0.9,
      depthWrite: false, sizeAttenuation: true
    }));
    cloudG.add(pts);
  }

  const sPts = [];
  for (let i = 0; i < 780; i++) {
    const u = rnd() * 2 - 1;
    const phi = rnd() * Math.PI * 2;
    const rr = Math.sqrt(Math.max(0, 1 - u * u));
    const r = 1.30 * Math.pow(rnd(), 0.65);
    sPts.push(-2.55 + rr * Math.cos(phi) * r, u * r, rr * Math.sin(phi) * r);
  }
  addPoints(sPts, 0x0ea5e9);

  pAxes.forEach(function (raw, ai) {
    const d = new THREE.Vector3(raw[0], raw[1], raw[2]).normalize();
    // 注意：d 是 Vector3，必须用 d.y；写 d[1] 会得到 undefined，
    // 对 p_y（d = (0,1,0)）会算出零向量，整团电子云塌成一条线。
    const side = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(d, side).normalize();
    const pts = [];
    for (let s = -1; s <= 1; s += 2) {
      for (let i = 0; i < 320; i++) {
        const ax = (rnd() * 2 - 1) * 1.02;
        const radial = 0.44 * Math.sqrt(Math.max(0, 1 - Math.pow(ax / 1.10, 2))) * Math.sqrt(rnd());
        const ang = rnd() * Math.PI * 2;
        const base = 1.28 + ax;
        pts.push(
          2.2 + d.x * s * base + side.x * Math.cos(ang) * radial + up.x * Math.sin(ang) * radial,
          d.y * s * base + side.y * Math.cos(ang) * radial + up.y * Math.sin(ang) * radial,
          d.z * s * base + side.z * Math.cos(ang) * radial + up.z * Math.sin(ang) * radial
        );
      }
    }
    addPoints(pts, pColors[ai]);
  });

  addLabel(g, '点密 = 电子出现概率；轮廓面 ≈ 90% 概率界面', [0, -2.85, 0], 'note-lbl');

  const demo = {
    controls: [{
      type: 'seg', key: 'mode', label: '表示方式', value: 'both',
      options: [{ v: 'both', label: '两者对照' }, { v: 'cloud', label: '电子云' }, { v: 'outline', label: '轮廓' }]
    }],
    note: '电子云用点密表示概率密度；轮廓图是约 90% 概率的人为界面。两者都不是电子运动轨迹，点密也不表示电子数多。',
    update: function (t, s) {
      const mode = s.mode || 'both';
      cloudG.visible = mode !== 'outline';
      outlineG.visible = mode !== 'cloud';
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.2, 1), demo: demo });
}

function tetraDirs() {
  return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (d) {
    return new THREE.Vector3(d[0], d[1], d[2]).normalize();
  });
}

function trigDirs() {
  return [0, 1, 2].map(function (i) {
    const a = Math.PI * 2 / 3 * i;
    return new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
  });
}

function hybrid(model, state) {
  const kind = model.args.kind;
  const defaults = { sp: 'becl2', sp2: 'bf3', sp3: 'ch4' };
  const ex = state.example || defaults[kind];
  const g = new THREE.Group();
  const lobeG = new THREE.Group();
  const loneG = new THREE.Group();
  g.add(lobeG);
  g.add(loneG);
  const HYB_COLOR = 0x0d9488;
  const P_COLOR = 0x7c3aed;
  const LONE_COLOR = 0xa21caf;
  let hasLone = false;
  const dirs = tetraDirs();

  if (kind === 'sp') {
    if (ex === 'becl2') {
      addAtom(g, 'Be', [0, 0, 0], { r: 0.38, label: 'Be' });
      addAtom(g, 'Cl', [-2.55, 0, 0], { r: 0.45, label: 'Cl' });
      addAtom(g, 'Cl', [2.55, 0, 0], { r: 0.45, label: 'Cl' });
      addLobe(lobeG, [0, 0, 0], [1, 0, 0], 1.95, 0.34, HYB_COLOR);
      addLobe(lobeG, [0, 0, 0], [-1, 0, 0], 1.95, 0.34, HYB_COLOR);
      addPOrbital(g, [0, 0, 0], [0, 1, 0], 2.4, 0.40, P_COLOR, { opacity: 0.30 });
      addPOrbital(g, [0, 0, 0], [0, 0, 1], 2.4, 0.40, P_COLOR, { opacity: 0.26 });
      addLabel(g, 'sp 杂化轨道', [1.15, 0.55, 0], 'orb-lbl');
      addLabel(g, 'sp 杂化轨道', [-1.15, 0.55, 0], 'orb-lbl');
      addLabel(g, '未杂化 p（空轨道，无电子）', [0, 1.75, 0], 'orb-lbl');
      addLabel(g, 'Be 的 2p 上没有电子：与 C 的 sp 杂化不同', [0, 2.45, 0], 'note-lbl');
    } else {
      addAtom(g, 'C', [-0.68, 0, 0], { r: 0.36, label: 'C' });
      addAtom(g, 'C', [0.68, 0, 0], { r: 0.36, label: 'C' });
      addAtom(g, 'H', [-2.05, 0, 0], { r: 0.22, label: 'H' });
      addAtom(g, 'H', [2.05, 0, 0], { r: 0.22, label: 'H' });
      addBond(g, [-2.05, 0, 0], [-0.68, 0, 0], { r: 0.075 });
      addBond(g, [-0.68, 0, 0], [0.68, 0, 0], { order: 3, r: 0.065 });
      addBond(g, [0.68, 0, 0], [2.05, 0, 0], { r: 0.075 });
      addLobe(lobeG, [-0.68, 0, 0], [1, 0, 0], 1.15, 0.28, HYB_COLOR);
      addLobe(lobeG, [-0.68, 0, 0], [-1, 0, 0], 1.25, 0.28, HYB_COLOR);
      addLobe(lobeG, [0.68, 0, 0], [1, 0, 0], 1.25, 0.28, HYB_COLOR);
      addLobe(lobeG, [0.68, 0, 0], [-1, 0, 0], 1.15, 0.28, HYB_COLOR);
      [-0.68, 0.68].forEach(function (x) {
        addPOrbital(g, [x, 0, 0], [0, 1, 0], 2.0, 0.34, P_COLOR, { opacity: 0.26 });
        addPOrbital(g, [x, 0, 0], [0, 0, 1], 2.0, 0.34, P_COLOR, { opacity: 0.22 });
        // C 原子的 2p_y、2p_z 各剩余 1 个电子（单电子），与相邻 C 的 p 轨道肩并肩成 2 个 π 键
        addSpinElectron(g, [x, 0, 0], [0, 1, 0], 0.96);
        addSpinElectron(g, [x, 0, 0], [0, 0, 1], 0.96);
      });
      addLabel(g, 'C≡C：1 个 σ + 2 个 π', [0, 2.65, 0], 'note-lbl');
      addLabel(g, 'sp 杂化轨道（成 σ 键）', [-1.95, -0.55, 0.6], 'orb-lbl');
      addHtmlLabel(g, '未杂化 p：p<sub>y</sub>、p<sub>z</sub> 各 1 个单电子（↑）', [0, 1.35, 0.85], 'orb-lbl');
      addLabel(g, '未杂化 p 轨道中的电子用 ↑ 标出；杂化轨道不放未参与杂化的 p 电子', [0, -2.45, 0], 'note-lbl');
    }
  } else if (kind === 'sp2') {
    if (ex === 'bf3') {
      addAtom(g, 'B', [0, 0, 0], { r: 0.36, label: 'B' });
      const td = trigDirs();
      td.forEach(function (d, i) {
        addAtom(g, 'F', [d.x * 2.55, d.y * 2.55, 0], { r: 0.40, label: 'F' });
        addLobe(lobeG, [0, 0, 0], [d.x, d.y, 0], 2.0, 0.28, HYB_COLOR);
        addLabel(g, 'sp²', [d.x * 1.1, d.y * 1.1 + 0.35, 0], 'orb-lbl');
      });
      addPOrbitalSafe(g, [0, 0, 0], [0, 0, 1], 2.3, 0.40, P_COLOR, 0.27);
    } else if (ex === 'c2h4') {
      addAtom(g, 'C', [-0.72, 0, 0], { r: 0.36, label: 'C' });
      addAtom(g, 'C', [0.72, 0, 0], { r: 0.36, label: 'C' });
      addAtom(g, 'H', [-1.62, 0.88, 0], { r: 0.21, label: 'H' });
      addAtom(g, 'H', [-1.62, -0.88, 0], { r: 0.21, label: 'H' });
      addAtom(g, 'H', [1.62, 0.88, 0], { r: 0.21, label: 'H' });
      addAtom(g, 'H', [1.62, -0.88, 0], { r: 0.21, label: 'H' });
      addBond(g, [-0.72, 0, 0], [0.72, 0, 0], { order: 2, r: 0.07 });
      addBond(g, [-0.72, 0, 0], [-1.62, 0.88, 0], { r: 0.065 });
      addBond(g, [-0.72, 0, 0], [-1.62, -0.88, 0], { r: 0.065 });
      addBond(g, [0.72, 0, 0], [1.62, 0.88, 0], { r: 0.065 });
      addBond(g, [0.72, 0, 0], [1.62, -0.88, 0], { r: 0.065 });
      [-0.72, 0.72].forEach(function (x) {
        addLobe(lobeG, [x, 0, 0], [(x > 0 ? 1 : -1), 0, 0], 0.95, 0.26, HYB_COLOR);
        addPOrbital(g, [x, 0, 0], [0, 0, 1], 2.2, 0.40, P_COLOR, { opacity: 0.30 });
      });
      addLabel(g, 'sp²', [-1.35, 0.55, 0], 'orb-lbl');
      addLabel(g, '未杂化 p 肩并肩 → π 键', [0, 2.35, 0], 'note-lbl');
      addLabel(g, 'C=C 不能自由旋转', [0, -2.1, 0], 'warn-lbl');
    } else {
      const ring = ringBenzene();
      const C = [];
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i;
        C.push([Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0]);
      }
      C.forEach(function (p, i) {
        addAtom(g, 'C', p, { r: 0.32, label: false });
        addPOrbital(g, p, [0, 0, 1], 2.0, 0.34, P_COLOR, { opacity: 0.30 });
      });
      for (let i = 0; i < 6; i++) {
        addBond(g, C[i], C[(i + 1) % 6], { r: 0.075 });
        const a = Math.PI / 3 * i;
        addAtom(g, 'H', [Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0], { r: 0.20, label: false });
        addBond(g, C[i], [Math.cos(a) * 2.45, Math.sin(a) * 2.45, 0], { r: 0.06 });
      }
      // 离域 π 示意：上下两个半透明环
      [-1, 1].forEach(function (s) {
        const torus = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.10, 8, 64), new THREE.MeshBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.28, depthWrite: false }));
        torus.rotation.x = Math.PI / 2;
        torus.position.set(0, 0, s * 0.72);
        g.add(torus);
      });
      addLabel(g, '苯 · 6 个平行 p 轨道 → 离域 π 键', [0, 2.95, 0], 'note-lbl');
      addLabel(g, '离域 π（大 π 键）', [0, 0.1, 1.15], 'orb-lbl');
    }
  } else {
    // sp3
    const center = [0, 0, 0];
    if (ex === 'ch4') {
      addAtom(g, 'C', center, { r: 0.36, label: 'C' });
      dirs.forEach(function (d) {
        addAtom(g, 'H', [d.x * 2.0, d.y * 2.0, d.z * 2.0], { r: 0.21, label: 'H' });
        addLobe(lobeG, center, [d.x, d.y, d.z], 1.5, 0.30, HYB_COLOR);
        addBond(g, center, [d.x * 2.0, d.y * 2.0, d.z * 2.0], { r: 0.06 });
      });
      addLabel(g, '4 个 sp³：4 个成 σ 键', [0, -2.75, 0], 'orb-lbl');

    } else if (ex === 'nh3') {
      addAtom(g, 'N', center, { r: 0.38, label: 'N' });
      dirs.slice(0, 3).forEach(function (d) {
        addAtom(g, 'H', [d.x * 2.0, d.y * 2.0, d.z * 2.0], { r: 0.21, label: 'H' });
        addLobe(lobeG, center, [d.x, d.y, d.z], 1.5, 0.30, HYB_COLOR);
        addBond(g, center, [d.x * 2.0, d.y * 2.0, d.z * 2.0], { r: 0.06 });
      });
      addLobe(lobeG, center, [dirs[3].x, dirs[3].y, dirs[3].z], 1.55, 0.34, LONE_COLOR, { opacity: 0.30 });
      addLonePair(loneG, [dirs[3].x * 1.55, dirs[3].y * 1.55, dirs[3].z * 1.55], [dirs[3].x, dirs[3].y, dirs[3].z], { color: LONE_COLOR, electronColor: LONE_COLOR, opacity: 0.42, label: '孤对电子（占 sp³）' });
      addLabel(g, '4 个 sp³：3 个成 σ 键，1 个容纳孤对', [0, -2.85, 0], 'orb-lbl');
      hasLone = true;
    } else {
      addAtom(g, 'O', center, { r: 0.38, label: 'O' });
      dirs.slice(0, 2).forEach(function (d) {
        addAtom(g, 'H', [d.x * 2.0, d.y * 2.0, d.z * 2.0], { r: 0.21, label: 'H' });
        addLobe(lobeG, center, [d.x, d.y, d.z], 1.5, 0.30, HYB_COLOR);
        addBond(g, center, [d.x * 2.0, d.y * 2.0, d.z * 2.0], { r: 0.06 });
      });
      dirs.slice(2).forEach(function (d, i) {
        addLobe(lobeG, center, [d.x, d.y, d.z], 1.45, 0.30, LONE_COLOR, { opacity: 0.30 });
        addLonePair(loneG, [d.x * 1.55, d.y * 1.55, d.z * 1.55], [d.x, d.y, d.z], { color: LONE_COLOR, electronColor: LONE_COLOR, opacity: 0.42, label: i === 0 ? '孤对电子（占 sp³）' : null });
      });
      addLabel(g, '4 个 sp³：2 个成 σ 键，2 个容纳孤对', [0, -2.85, 0], 'orb-lbl');
      hasLone = true;
    }
  }

  // “杂化前”示意：s + 被消耗的 p 轨道
  const preG = new THREE.Group();
  g.add(preG);
  let preCenters = [], preAxes = [];
  if (kind === 'sp') {
    preAxes = [[1, 0, 0]];
    preCenters = ex === 'becl2' ? [[0, 0, 0]] : [[-0.68, 0, 0], [0.68, 0, 0]];
  } else if (kind === 'sp2') {
    preAxes = [[1, 0, 0], [0, 1, 0]];
    if (ex === 'bf3') preCenters = [[0, 0, 0]];
    else if (ex === 'c2h4') preCenters = [[-0.72, 0, 0], [0.72, 0, 0]];
    else {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 3 * i;
        preCenters.push([Math.cos(a) * 1.45, Math.sin(a) * 1.45, 0]);
      }
    }
  } else {
    preAxes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    preCenters = [[0, 0, 0]];
  }
  preCenters.forEach(function (c, ci) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.48, 18, 12), new THREE.MeshBasicMaterial({ color: 0x5b8def, transparent: true, opacity: 0.20, depthWrite: false }));
    s.position.set(c[0], c[1], c[2]);
    preG.add(s);
    preAxes.forEach(function (ax) {
      addPOrbital(preG, c, ax, 2.1, 0.30, P_COLOR, { opacity: 0.22 });
    });
    if (ci === 0 && preCenters.length === 1) addLabel(preG, 's', [c[0], c[1] + 0.85, c[2]], 'orb-lbl');
  });

  const demo = {
    controls: [{ type: 'slider', key: 'morph', label: '杂化前/后', min: 0, max: 1, step: 0.01, value: 1 }],
    note: kind === 'sp3'
      ? '0 = 杂化前（s + p 轨道），1 = 杂化后（4 个 sp³）。青绿为成键 sp³ 轨道，品红为容纳孤对的 sp³ 轨道；只表示轨道类型，不表示真实时间演化。'
      : (kind === 'sp'
        ? '0 = 杂化前（s + p 轨道），1 = 杂化后（2 个 sp 杂化轨道 + 2 个未杂化 p）。青绿为 sp 杂化轨道，紫色为未杂化 p；C₂H₂ 中未杂化的 p_y、p_z 各剩 1 个单电子（↑），用自旋箭头标出；BeCl₂ 中 Be 的 2p 为空轨道（无电子）。只表示轨道类型，不表示真实时间演化。'
        : '0 = 杂化前（s + p 轨道），1 = 杂化后（杂化轨道 + 未杂化 p）。青绿为杂化轨道，紫色为未杂化 p；只表示轨道类型，不表示真实时间演化。'),
    update: function (t, s) {
      const k = s.morph == null ? 1 : s.morph;
      preG.visible = k < 0.96;
      preG.scale.setScalar(Math.max(0.25, 1 - k * 0.75));
      preG.traverse(function (o) {
        if (o.isCSS2DObject) {
          o.visible = k < 0.96;
          if (o.element) o.element.style.opacity = String(Math.max(0, 1 - k / 0.96));
        }
      });
      lobeG.visible = k > 0.02;
      lobeG.scale.setScalar(0.35 + 0.65 * k);
      const showLone = hasLone && state.lone && k > 0.02;
      loneG.visible = showLone;
      loneG.traverse(function (o) {
        if (o.isCSS2DObject) o.visible = showLone;
      });
    }
  };

  centerGroup(g);
  var vd = new THREE.Vector3(0, 0.3, 1);
  if (kind === 'sp2' && ex === 'bf3') vd.set(0.65, 0.45, 1);
  if (kind === 'sp2' && ex === 'c2h4') vd.set(0, 0.25, 1);
  if (kind === 'sp2' && ex === 'benzene') vd.set(0, 0.35, 1);
  if (kind === 'sp3' && ex === 'ch4') vd.set(0.15, 0.3, 1);
  var hybridMarks = [{ label: '杂化轨道', color: '#0d9488' }];
  if (kind !== 'sp3') hybridMarks.push({ label: '未杂化 p', color: '#7c3aed' });
  if (kind === 'sp') hybridMarks.push({ label: '未杂化 p 中的单电子', color: '#b45309' });
  if (hasLone) hybridMarks.push({ label: '孤对电子', color: '#a21caf' });
  return result(g, { viewDir: vd, demo: demo, lone: hasLone ? loneG : null, marks: hybridMarks });
}

// 兼容拼写：addPOrbital
function addPOrbitalSafe(parent, center, dir, len, rad, color, opacity) {
  return addPOrbital(parent, center, dir, len, rad, color, { opacity: opacity });
}

function sigmaPi(model, state) {
  const variant = model.args.variant;
  const g = new THREE.Group();
  const clouds = [];
  if (variant === 'ethylene') {
    addAtom(g, 'C', [-0.72, 0, 0], { r: 0.36, label: 'C' });
    addAtom(g, 'C', [0.72, 0, 0], { r: 0.36, label: 'C' });
    addAtom(g, 'H', [-1.62, 0.9, 0], { r: 0.21, label: 'H' });
    addAtom(g, 'H', [-1.62, -0.9, 0], { r: 0.21, label: 'H' });
    addAtom(g, 'H', [1.62, 0.9, 0], { r: 0.21, label: 'H' });
    addAtom(g, 'H', [1.62, -0.9, 0], { r: 0.21, label: 'H' });
    addBond(g, [-0.72, 0, 0], [0.72, 0, 0], { order: 1, r: 0.10, color: 0x2f5bd3 });
    addBond(g, [-0.72, 0, 0], [-1.62, 0.9, 0], { r: 0.065 });
    addBond(g, [-0.72, 0, 0], [-1.62, -0.9, 0], { r: 0.065 });
    addBond(g, [0.72, 0, 0], [1.62, 0.9, 0], { r: 0.065 });
    addBond(g, [0.72, 0, 0], [1.62, -0.9, 0], { r: 0.065 });
    [-0.72, 0.72].forEach(function (x) {
      addPOrbital(g, [x, 0, 0], [0, 0, 1], 2.0, 0.34, 0xf59e0b, { opacity: 0.32 });
    });
    [-1, 1].forEach(function (s) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshBasicMaterial({ color: 0x7c5cff, transparent: true, opacity: 0.18, depthWrite: false }));
      cloud.scale.set(1.28, 0.38, 0.42);
      cloud.position.set(0, 0, s * 0.92);
      g.add(cloud);
      clouds.push(cloud);
    });
    addLabel(g, 'σ 键', [0, 0.38, 0], 'orb-lbl');
    addLabel(g, 'π 键（p 肩并肩）', [0, 1.55, 0.85], 'orb-lbl');
    addLabel(g, 'C=C 不能自由旋转', [0, -2.05, 0], 'warn-lbl');
  } else {
    addAtom(g, 'C', [-0.65, 0, 0], { r: 0.36, label: 'C' });
    addAtom(g, 'C', [0.65, 0, 0], { r: 0.36, label: 'C' });
    addAtom(g, 'H', [-2.0, 0, 0], { r: 0.21, label: 'H' });
    addAtom(g, 'H', [2.0, 0, 0], { r: 0.21, label: 'H' });
    addBond(g, [-2.0, 0, 0], [-0.65, 0, 0], { r: 0.07 });
    addBond(g, [-0.65, 0, 0], [0.65, 0, 0], { order: 3, r: 0.075 });
    addBond(g, [0.65, 0, 0], [2.0, 0, 0], { r: 0.07 });
    [-0.65, 0.65].forEach(function (x) {
      addPOrbital(g, [x, 0, 0], [0, 1, 0], 1.9, 0.32, 0xf59e0b, { opacity: 0.30 });
      addPOrbital(g, [x, 0, 0], [0, 0, 1], 1.9, 0.32, 0x10b981, { opacity: 0.28 });
    });
    [-1, 1].forEach(function (s) {
      const cy = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.15, depthWrite: false }));
      cy.scale.set(1.65, 0.32, 0.30);
      cy.position.set(0, s * 0.72, 0);
      g.add(cy);
      clouds.push(cy);
      const cz = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14), new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.15, depthWrite: false }));
      cz.scale.set(1.65, 0.30, 0.32);
      cz.position.set(0, 0, s * 0.72);
      g.add(cz);
      clouds.push(cz);
    });
    addLabel(g, 'σ 键', [0, 0.3, 0], 'orb-lbl');
    addLabel(g, '2 个 π 键互相垂直', [0, 1.9, 0], 'orb-lbl');
    addLabel(g, '乙炔 · 直线形 180°', [0, 2.55, 0], 'note-lbl');
  }
  const demo = {
    controls: [{ type: 'slider', key: 'form', label: 'π 电子云形成', min: 0, max: 1, step: 0.01, value: 1 }],
    note: 'p 轨道已平行；滑块只表示 π 电子云的形成程度（示意），不改变 σ/π 的定性关系。',
    update: function (t, s) {
      const k = s.form == null ? 1 : s.form;
      clouds.forEach(function (c) {
        c.visible = k > 0.02;
        c.material.opacity = (variant === 'ethylene' ? 0.18 : 0.15) * k;
      });
    }
  };
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0.6, 0.42, 1), demo: demo });
}

const VSEPR_POS = {
  linear: [[1, 0, 0], [-1, 0, 0]],
  trigonal: [[1, 0, 0], [-0.5, 0.866025, 0], [-0.5, -0.866025, 0]],
  tetra: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (d) {
    const v = new THREE.Vector3(d[0], d[1], d[2]).normalize();
    return [v.x, v.y, v.z];
  }),
  tbp: [[1, 0, 0], [-0.5, 0.866025, 0], [-0.5, -0.866025, 0], [0, 0, 1], [0, 0, -1]],
  octa: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]
};

function vsepr(model, state) {
  const a = model.args;
  const g = new THREE.Group();
  const loneGroup = new THREE.Group();
  const vseprGroup = new THREE.Group();
  const pairG = new THREE.Group();
  vseprGroup.add(pairG);
  g.add(loneGroup);
  g.add(vseprGroup);
  const pos = VSEPR_POS[a.geometry];
  const L = 2.0;
  const pts = pos.map(function (p) { return new THREE.Vector3(p[0] * L, p[1] * L, p[2] * L); });

  addAtom(g, a.central, [0, 0, 0], { r: 0.46, label: a.central });

  const ligandPivots = [];
  for (let i = 0; i < a.ligands; i++) {
    const p = pts[i];
    const lp = new THREE.Group();
    g.add(lp);
    addAtom(lp, a.ligand, [p.x, p.y, p.z], { r: RADII[a.ligand] || 0.3, label: a.ligand });
    addBond(lp, [0, 0, 0], [p.x, p.y, p.z], { order: a.bondOrder, r: 0.085 });
    const pairCloud = new THREE.Mesh(
      new THREE.SphereGeometry(1, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.13, depthWrite: false })
    );
    pairCloud.scale.set(0.36, 0.36, 0.36);
    pairCloud.position.copy(p).multiplyScalar(0.62);
    pairG.add(pairCloud);
    ligandPivots.push(lp);
  }
  for (let i = a.ligands; i < pos.length; i++) {
    const p = pts[i];
    const near = p.clone().multiplyScalar(0.55);
    addLonePair(loneGroup, [near.x, near.y, near.z], [p.x, p.y, p.z], { label: i === a.ligands ? '孤对电子' : null });
  }

  // NH₃ / H₂O：孤对排斥使实际键角小于理想四面体角。
  // 0 = VSEPR 理想电子对骨架（109°28′）；1 = 教材给出的分子实际键角（107° / 105°）。
  // 关键：几何是否压缩只由“当前展示的是 VSEPR 模型还是分子构型”决定，
  // 关掉孤对电子时一定落到分子构型（约 107° / 约 105°），不会回到 109°28′。
  const DEG = Math.PI / 180;
  let compress = null;
  if (a.geometry === 'tetra' && (a.ligands === 2 || a.ligands === 3)) {
    const targetDeg = parseFloat(a.angle);
    if (a.ligands === 2) {
      const d0 = pts[0].clone().normalize();
      const d1 = pts[1].clone().normalize();
      const currentDeg = Math.acos(Math.max(-1, Math.min(1, d0.dot(d1)))) / DEG;
      compress = {
        mode: 'bisector',
        bisector: d0.clone().add(d1).normalize(),
        max: Math.max(0, (currentDeg - targetDeg) / 2) * DEG
      };
    } else {
      const d0 = pts[0].clone().normalize();
      const awayFromLone = pts[3].clone().normalize().negate();
      const currentPolar = Math.acos(Math.max(-1, Math.min(1, d0.dot(awayFromLone))));
      const cosTarget = Math.sqrt(Math.max(0, (Math.cos(targetDeg * DEG) + 0.5) / 1.5));
      const targetPolar = Math.acos(Math.max(-1, Math.min(1, cosTarget)));
      compress = {
        mode: 'cone',
        axis: awayFromLone,
        max: Math.max(0, currentPolar - targetPolar)
      };
    }
  }
  // 压缩后的分子构型顶点位置（与 update 中的旋转一致），用于画“分子构型”的键角弧
  let molPts = null;
  if (compress) {
    const targetAxis = compress.mode === 'bisector' ? compress.bisector : compress.axis;
    molPts = [];
    for (let i = 0; i < a.ligands; i++) {
      const baseDir = pts[i].clone().normalize();
      const axis = new THREE.Vector3().crossVectors(baseDir, targetAxis);
      const dir = axis.lengthSq() < 1e-8 ? baseDir.clone() : baseDir.applyAxisAngle(axis.normalize(), compress.max);
      molPts.push(dir.multiplyScalar(L));
    }
  }

  // VSEPR 电子对骨架（含孤对）
  if (a.geometry === 'linear') {
    addLine(vseprGroup, [[-L, 0, 0], [L, 0, 0]], 0x7c5cff, 0.45);
    addLabel(vseprGroup, '180°', [0.35, 0.35, 0], 'angle-lbl');
  } else {
    addPolyhedron(vseprGroup, pts, 0x7c5cff, 0.40);
  }

  // 键角弧：理想电子对（109°28′）与分子构型（约 107°/105°）分开画、分开显示
  const idealArcG = new THREE.Group();
  const molArcG = new THREE.Group();
  g.add(idealArcG);
  g.add(molArcG);
  const angleText = String(a.angle).indexOf('约') === 0 ? String(a.angle) : ('约 ' + a.angle);
  if (molPts) {
    addAngleArc(idealArcG, [0, 0, 0], pts[0].toArray(), pts[1].toArray(), 0.85, '109°28′', 0x2f5bd3);
    addAngleArc(molArcG, [0, 0, 0], molPts[0].toArray(), molPts[1].toArray(), 0.85, angleText, 0x0f766e);
  } else if (a.geometry === 'trigonal' && a.ligands === 3) {
    addAngleArc(idealArcG, [0, 0, 0], pts[0].toArray(), pts[1].toArray(), 0.85, '120°', 0x2f5bd3);
  } else if (a.geometry === 'octa') {
    addAngleArc(idealArcG, [0, 0, 0], pts[0].toArray(), pts[2].toArray(), 0.85, '90°', 0x2f5bd3);
  } else if (a.geometry === 'tetra' && a.ligands === 4) {
    addAngleArc(idealArcG, [0, 0, 0], pts[0].toArray(), pts[1].toArray(), 0.85, '109°28′', 0x2f5bd3);
  }

  var infoY = (a.geometry === 'tbp' || a.geometry === 'octa') ? -2.35 : 3.15;
  let vseprLabel = null, molLabel = null;
  if (molPts) {
    vseprLabel = addLabel(g, 'VSEPR 模型：' + a.vsepr + '（含孤对）· 理想键角 109°28′', [0, infoY, 0], 'note-lbl');
    molLabel = addLabel(g, '分子构型：' + a.shape + ' · 键角 ' + angleText + '（孤对电子排斥使键角压缩）', [0, infoY, 0], 'note-lbl');
  } else {
    addLabel(g, 'VSEPR 电子对构型：' + a.vsepr + '　|　分子构型：' + a.shape + '　|　键角：' + a.angle, [0, infoY, 0], 'note-lbl');
  }
  if (a.lp > 0) {
    addLabel(g, '孤对电子对成键电子对排斥更大，实际键角略小', [0, -2.15, 0], 'note-lbl');
  }

  function fadeDemoGroup(root, factor) {
    root.traverse(function (o) {
      if (o.material) {
        if (o.userData.__baseOpacity == null) o.userData.__baseOpacity = o.material.opacity;
        o.material.transparent = true;
        o.material.opacity = o.userData.__baseOpacity * factor;
      }
      if (o.isCSS2DObject) {
        o.visible = state.labels && factor > 0.02;
        if (o.element) o.element.style.opacity = String(factor);
      }
    });
  }
  function arcVisible(group, on) {
    group.visible = on;
    group.traverse(function (o) {
      if (o.isCSS2DObject) o.visible = on;
    });
  }
  const demo = {
    controls: [{ type: 'slider', key: 'morph', label: 'VSEPR → 分子', min: 0, max: 1, step: 0.01, value: 0 }],
    note: molPts
      ? '0 = 显示 VSEPR 电子对骨架与孤对（理想 109°28′）；1 = 只看分子构型（' + angleText + '）。关闭工具栏“孤对电子”时自动切到分子构型，键角固定为' + angleText + '，不会再变回 109°28′；不提供任意键角调节。'
      : '0 = 显示 VSEPR 电子对骨架与孤对；1 = 只看分子构型。不提供任意键角调节。',
    update: function (t, s) {
      const raw = s.morph == null ? 0 : s.morph;
      // 关掉孤对电子 = 只看分子构型：几何与键角标签都必须落在实际分子构型上
      const k = state.lone ? raw : Math.max(raw, 1);
      if (compress) {
        const targetAxis = compress.mode === 'bisector' ? compress.bisector : compress.axis;
        ligandPivots.forEach(function (lp, i) {
          const baseDir = pts[i].clone().normalize();
          const axis = new THREE.Vector3().crossVectors(baseDir, targetAxis);
          if (axis.lengthSq() < 1e-8) {
            lp.quaternion.identity();
            return;
          }
          axis.normalize();
          lp.quaternion.setFromAxisAngle(axis, compress.max * k);
        });
      }
      const fl = state.lone ? Math.max(0, 1 - k) : 0;
      const fv = state.vsepr ? Math.max(0, 1 - k) : 0;
      loneGroup.visible = fl > 0.015;
      vseprGroup.visible = fv > 0.015;
      fadeDemoGroup(loneGroup, fl);
      fadeDemoGroup(vseprGroup, fv);
      if (vseprLabel) {
        arcVisible(idealArcG, k < 0.5);
        arcVisible(molArcG, k >= 0.5);
        vseprLabel.visible = k < 0.5 && state.labels;
        molLabel.visible = k >= 0.5 && state.labels;
      }
    }
  };

  centerGroup(g);
  var vv = new THREE.Vector3(0, 0.25, 1);
  if (a.geometry === 'tbp' || a.geometry === 'octa') vv.set(0.85, 0.45, 0.85);
  return result(g, {
    lone: loneGroup,
    vsepr: vseprGroup,
    viewDir: vv,
    demo: demo,
    marks: [{ label: '成键电子对', color: '#0ea5e9' }].concat(a.lp > 0 ? [{ label: '孤对电子', color: '#a21caf' }] : [])
  });
}

/* ============================================================
   选择性必修2 · 晶体、晶胞、金属堆积
   ============================================================ */

function addCellBox(parent, size, color, opacity) {
  const box = new THREE.BoxGeometry(size, size, size);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(box),
    new THREE.LineBasicMaterial({ color: color == null ? 0x7d8ba3 : color, transparent: true, opacity: opacity == null ? 0.60 : opacity, depthTest: false })
  );
  edges.renderOrder = 20;
  parent.add(edges);
  return edges;
}

function fracToWorld(f, size) {
  return [(f[0] - 0.5) * size, (f[1] - 0.5) * size, (f[2] - 0.5) * size];
}

function shareInfo(f) {
  let b = 0;
  for (let i = 0; i < 3; i++) if (Math.abs(f[i]) < 1e-6 || Math.abs(f[i] - 1) < 1e-6) b++;
  if (b === 3) return { n: 8, kind: '顶点', share: 1 / 8, text: '1/8' };
  if (b === 2) return { n: 4, kind: '棱心', share: 1 / 4, text: '1/4' };
  if (b === 1) return { n: 2, kind: '面心', share: 1 / 2, text: '1/2' };
  return { n: 1, kind: '内部', share: 1, text: '1' };
}

function cellSite(g, sites, f, el, element, size, opt) {
  const o = opt || {};
  const p = fracToWorld(f, size);
  const info = shareInfo(f);
  const kind = o.kind || info.kind;
  const mesh = addAtom(g, el, p, { r: o.r, color: o.color, label: false, data: { site: true } });
  const site = { mesh: mesh, share: info.share, n: info.n, kind: kind, element: element, frac: f, text: info.text, obj: mesh, base: new THREE.Vector3(p[0], p[1], p[2]), targets: [mesh] };
  mesh.userData.siteData = site;
  sites.push(site);
  return mesh;
}

function cell(model) {
  const variant = model.args.variant;
  const g = new THREE.Group();
  const sites = [];
  let size = 4.2;
  let topLabel = '';

  if (variant === 'nacl') {
    size = 4.2;
    const corners = [];
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) { corners.push([x, y, z]); }); }); });
    corners.forEach(function (f) { cellSite(g, sites, f, 'Cl', 'Cl⁻', size, { r: 0.46, color: 0x16a34a }); });
    const faces = [[0, 0.5, 0.5], [1, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 0], [0.5, 0.5, 1]];
    faces.forEach(function (f) { cellSite(g, sites, f, 'Cl', 'Cl⁻', size, { r: 0.46, color: 0x16a34a }); });
    const edges = [];
    [0, 1].forEach(function (a) { [0, 1].forEach(function (b) {
      edges.push([0.5, a, b]); edges.push([a, 0.5, b]); edges.push([a, b, 0.5]);
    }); });
    edges.forEach(function (f) { cellSite(g, sites, f, 'Na', 'Na⁺', size, { r: 0.40, color: 0x8b5cf6 }); });
    cellSite(g, sites, [0.5, 0.5, 0.5], 'Na', 'Na⁺', size, { r: 0.40, color: 0x8b5cf6, kind: '体心' });
    // 体心 Na 的 6 个 Cl 邻居
    faces.forEach(function (f) {
      addLine(g, [fracToWorld([0.5, 0.5, 0.5], size), fracToWorld(f, size)], 0x8b5cf6, 0.55);
    });
    topLabel = 'NaCl 型晶胞 · Na⁺ 4 个、Cl⁻ 4 个 · 配位数 6';
    addLabel(g, 'Na⁺', [fracToWorld([0.5, 0.5, 0.5], size)[0], fracToWorld([0.5, 0.5, 0.5], size)[1] + 0.85, fracToWorld([0.5, 0.5, 0.5], size)[2]], 'atom-lbl');
    addLabel(g, 'Cl⁻', [fracToWorld([0, 0, 0], size)[0], fracToWorld([0, 0, 0], size)[1] + 0.9, fracToWorld([0, 0, 0], size)[2]], 'atom-lbl');
  } else if (variant === 'cscl') {
    size = 4.0;
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) {
      cellSite(g, sites, [x, y, z], 'Cl', 'Cl⁻', size, { r: 0.46, color: 0x16a34a });
    }); }); });
    cellSite(g, sites, [0.5, 0.5, 0.5], 'Cs', 'Cs⁺', size, { r: 0.58, color: 0x7c3aed, kind: '体心' });
    const c = fracToWorld([0.5, 0.5, 0.5], size);
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) {
      addLine(g, [c, fracToWorld([x, y, z], size)], 0x7c3aed, 0.50);
    }); }); });
    topLabel = 'CsCl 型晶胞 · Cs⁺ 1 个、Cl⁻ 1 个 · 配位数 8';
  } else if (variant === 'dryice') {
    size = 4.8;
    const fcc = [];
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) { fcc.push([x, y, z]); }); }); });
    [[0, 0.5, 0.5], [1, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 0], [0.5, 0.5, 1]].forEach(function (f) { fcc.push(f); });
    const dirs = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(function (d) { return new THREE.Vector3(d[0], d[1], d[2]).normalize(); });
    fcc.forEach(function (f, idx) {
      const p = fracToWorld(f, size);
      const m = new THREE.Group();
      const C = addAtom(m, 'C', [0, 0, 0], { r: 0.28, label: false, data: { site: true } });
      addAtom(m, 'O', [0, 0, 1.12], { r: 0.24, label: false });
      addAtom(m, 'O', [0, 0, -1.12], { r: 0.24, label: false });
      addBond(m, [0, 0, 0], [0, 0, 1.12], { order: 2, r: 0.05 });
      addBond(m, [0, 0, 0], [0, 0, -1.12], { order: 2, r: 0.05 });
      m.position.set(p[0], p[1], p[2]);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dirs[idx % 4]);
      g.add(m);
      const info = shareInfo(f);
      const targets = [];
      m.traverse(function (o) { if (o.isMesh) targets.push(o); });
      const site = { mesh: C, share: info.share, n: info.n, kind: info.kind, element: 'CO₂', frac: f, text: info.text, obj: m, base: new THREE.Vector3(p[0], p[1], p[2]), targets: targets };
      C.userData.siteData = site;
      sites.push(site);
    });
    topLabel = '干冰晶胞 · 4 个 CO₂ · 每个 CO₂ 周围 12 个 CO₂ · 分子取向示意';
  } else if (variant === 'diamond') {
    size = 4.2;
    const corners = [];
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) { corners.push([x, y, z]); }); }); });
    corners.forEach(function (f) { cellSite(g, sites, f, 'C', 'C', size, { r: 0.30, color: 0x3b4658 }); });
    [[0, 0.5, 0.5], [1, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 1, 0.5], [0.5, 0.5, 0], [0.5, 0.5, 1]].forEach(function (f) {
      cellSite(g, sites, f, 'C', 'C', size, { r: 0.30, color: 0x3b4658 });
    });
    [[0.25, 0.25, 0.25], [0.75, 0.75, 0.25], [0.75, 0.25, 0.75], [0.25, 0.75, 0.75]].forEach(function (f) {
      cellSite(g, sites, f, 'C', 'C', size, { r: 0.30, color: 0x3b4658, kind: '内部' });
    });
    // 最近邻 C—C 键
    const pts = sites.map(function (s) { return fracToWorld(s.frac, size); });
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1], dz = pts[i][2] - pts[j][2];
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d > 1.5 && d < 2.0) addBond(g, pts[i], pts[j], { r: 0.07 });
      }
    }
    topLabel = '金刚石晶胞 · 8 个 C · 配位数 4 · 最小环 6 元环';
  }

  addCellBox(g, size);
  addLabel(g, topLabel, [0, size * 0.5 + 0.95, 0], 'note-lbl');
  addLabel(g, '点击粒子查看均摊', [0, -size * 0.5 - 0.85, 0], 'hint-lbl');

  const kindOrder = ['顶点', '棱心', '面心', '体心', '内部', '上下面心'];
  const kinds = [];
  sites.forEach(function (s) { if (kinds.indexOf(s.kind) < 0) kinds.push(s.kind); });
  kinds.sort(function (a, b) { return kindOrder.indexOf(a) - kindOrder.indexOf(b); });
  const stepOptions = [{ v: 'all', label: '全部' }].concat(kinds.map(function (k) { return { v: k, label: k }; }));
  const demo = {
    controls: [
      { type: 'slider', key: 'explode', label: '拆解/合拢', min: 0, max: 1, step: 0.01, value: 0 },
      { type: 'seg', key: 'step', label: '高亮', value: 'all', options: stepOptions }
    ],
    note: '拆解与逐步高亮只改变观察方式；均摊系数仍是顶点 1/8、棱 1/4、面心 1/2、体心 1。',
    update: function (t, s) {
      const k = s.explode == null ? 0 : s.explode;
      const step = s.step || 'all';
      sites.forEach(function (site) {
        const base = site.base;
        const len = base.length();
        if (len > 1e-6) {
          const v = base.clone().normalize();
          site.obj.position.copy(base).addScaledVector(v, k * 1.4);
        } else {
          site.obj.position.copy(base);
        }
        const show = step === 'all' || step === site.kind;
        site.targets.forEach(function (m) {
          if (!m.material) return;
          m.material.transparent = true;
          m.material.opacity = show ? 1 : 0.10;
          m.material.depthWrite = show;
        });
      });
    }
  };

  centerGroup(g);
  return result(g, { countSites: sites, viewDir: new THREE.Vector3(1, 0.7, 1.1), demo: demo });
}

function graphite() {
  const g = new THREE.Group();
  function honeycomb(radius) {
    const centers = [[0, 0]];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i;
      centers.push([Math.cos(a) * Math.sqrt(3) * radius, Math.sin(a) * Math.sqrt(3) * radius]);
    }
    const map = {};
    centers.forEach(function (c) {
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 3 * k + Math.PI / 6;
        const x = c[0] + Math.cos(a) * radius, y = c[1] + Math.sin(a) * radius;
        const key = Math.round(x * 100) + ',' + Math.round(y * 100);
        if (!map[key]) map[key] = [x, y];
      }
    });
    return Object.keys(map).map(function (k) { return map[k]; });
  }
  const base = honeycomb(1.35);
  const layers = [
    { z: -1.9, shift: [0, 0], name: 'A' },
    { z: 0, shift: [1.35, 0.78], name: 'B' },
    { z: 1.9, shift: [0, 0], name: 'A' }
  ];
  const layerGroups = [];
  layers.forEach(function (layer, li) {
    const lg = new THREE.Group();
    g.add(lg);
    layerGroups.push(lg);
    const pts = base.map(function (p) { return [p[0] + layer.shift[0], p[1] + layer.shift[1], layer.z]; });
    pts.forEach(function (p) { addAtom(lg, 'C', p, { r: 0.20, label: false }); });
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i][0] - pts[j][0], dy = pts[i][1] - pts[j][1];
        const d = Math.sqrt(dx * dx + dy * dy);
        if (d > 1.2 && d < 1.6) addBond(lg, pts[i], pts[j], { r: 0.055, color: 0x6b7280 });
      }
    }
    addLabel(lg, layer.name, [-4.4, 0, layer.z], 'layer-lbl');
  });
  // 层间作用示意
  const interlayer = [];
  for (let i = 0; i < base.length; i += 5) {
    const p = base[i];
    interlayer.push(addDashedBond(g, [p[0], p[1], -1.9], [p[0] + 1.35, p[1] + 0.78, 0], 0x8b95a7, { dash: 0.10, gap: 0.10, opacity: 0.45 }));
    interlayer.push(addDashedBond(g, [p[0] + 1.35, p[1] + 0.78, 0], [p[0], p[1], 1.9], 0x8b95a7, { dash: 0.10, gap: 0.10, opacity: 0.45 }));
  }
  addLabel(g, '层内：sp² 杂化、键角 120°、共价键', [0, 3.0, 0], 'note-lbl');
  addLabel(g, '层间：范德华力（层间距放大示意）', [0, -3.0, 0], 'note-lbl');
  addLabel(g, '每个 C 被 3 个六元环共用；每个六元环平均 2 个 C', [0, 3.55, 0], 'note-lbl');

  const demo = {
    controls: [{ type: 'slider', key: 'slide', label: '层间滑动', min: 0, max: 1, step: 0.01, value: 0 }],
    note: '层间滑动只表示范德华力作用下的相对移动；层内共价键不断裂。层间距为放大示意。',
    update: function (t, s) {
      const k = s.slide == null ? 0 : s.slide;
      layerGroups[0].position.x = -k * 0.22;
      layerGroups[1].position.x = k * 1.5;
      layerGroups[2].position.x = k * 0.22;
      interlayer.forEach(function (l) { l.material.opacity = 0.45 * (1 - 0.55 * k); });
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(1, 0.6, 0.28), demo: demo });
}

/* ---------- 必修二：SiO₂ 晶体网络片段（3 个硅氧四面体共顶点） ---------- */
function sio2fragment() {
  const g = new THREE.Group();
  const tetraG = new THREE.Group();
  const sharedG = new THREE.Group();
  g.add(tetraG);
  g.add(sharedG);

  const d0 = tetraDirs();
  const L = 1.7;
  const Si1 = new THREE.Vector3(0, 0, 0);

  function tetraO(center, backDir) {
    const q = new THREE.Quaternion().setFromUnitVectors(d0[0].clone(), backDir.clone().normalize());
    return d0.map(function (d) { return d.clone().applyQuaternion(q).multiplyScalar(L).add(center); });
  }

  // 共用氧上再接一个 Si：Si—O—Si 约 145°（示意）
  function neighborSi(Opos, from) {
    const u = Opos.clone().sub(from).normalize();          // 上一个 Si → O
    const perp = new THREE.Vector3().crossVectors(u, Math.abs(u.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0));
    if (perp.lengthSq() < 1e-6) perp.crossVectors(u, new THREE.Vector3(1, 0, 0));
    perp.normalize();
    const ang = 145 * Math.PI / 180;
    // O→新 Si 与 O→上一个 Si（= -u）成 145°
    const w = u.clone().multiplyScalar(-Math.cos(ang)).add(perp.clone().multiplyScalar(Math.sin(ang))).normalize();
    return { Si: Opos.clone().add(w.clone().multiplyScalar(L)), back: w.clone().negate() };
  }

  // 三个四面体连成一条“共顶点”链：Si1—O1—Si2—O2—Si3
  const t1 = d0.map(function (d) { return d.clone().multiplyScalar(L); });
  const n1 = neighborSi(t1[0], Si1);
  const t2 = tetraO(n1.Si, n1.back);
  // Si2 上离共用氧最远的那个 O，作为与第三个四面体的共用氧
  let o2 = null, bestDot = 2;
  const back2 = t1[0].clone().sub(n1.Si).normalize();
  for (let i = 1; i < 4; i++) {
    const dv = t2[i].clone().sub(n1.Si).normalize();
    const dot = dv.dot(back2);
    if (dot < bestDot) { bestDot = dot; o2 = t2[i]; }
  }
  const n2 = neighborSi(o2, n1.Si);
  const t3 = tetraO(n2.Si, n2.back);

  const tets = [
    { center: Si1, os: t1 },
    { center: n1.Si, os: t2 },
    { center: n2.Si, os: t3 }
  ];
  const sharedO = [t1[0].clone(), o2.clone()];

  const oKeys = {}, oList = [];
  function pushO(v) {
    const key = [Math.round(v.x * 100), Math.round(v.y * 100), Math.round(v.z * 100)].join(',');
    if (!oKeys[key]) { oKeys[key] = true; oList.push(v); }
    return v;
  }
  tets.forEach(function (t) {
    t.os.forEach(pushO);
    addPolyhedron(tetraG, t.os, 0x7c5cff, 0.55);
  });

  oList.forEach(function (p) {
    let shared = false;
    sharedO.forEach(function (q) { if (p.distanceTo(q) < 0.01) shared = true; });
    addAtom(g, 'O', p.toArray(), { r: shared ? 0.26 : 0.22, label: false });
    if (shared) {
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(0.40, 16, 10),
        new THREE.MeshBasicMaterial({ color: 0x7c5cff, wireframe: true, transparent: true, opacity: 0.75 })
      );
      halo.position.copy(p);
      sharedG.add(halo);
      addLabel(sharedG, '共用 O', [p.x, p.y + 0.95, p.z + 0.15], 'orb-lbl');
    }
  });
  tets.forEach(function (t) {
    addAtom(g, 'Si', t.center.toArray(), { r: 0.34, label: 'Si' });
    t.os.forEach(function (p) { addBond(g, t.center.toArray(), p.toArray(), { r: 0.075 }); });
  });

  addLabel(g, 'SiO₂：表示 Si∶O = 1∶2 的原子个数比，不是单个分子', [0, 3.35, 0], 'warn-lbl');
  addLabel(g, '3 个 SiO₄ 四面体共顶点连接（共用 O）· 网络片段示意', [0, 2.75, 0], 'note-lbl');
  addLabel(g, '每个共用 O 被 2 个四面体共用 → 1 个 Si 对应 2 个 O；端氧在晶体中继续与 Si 相连', [0, -3.15, 0], 'note-lbl');

  const demo = {
    controls: [
      { type: 'toggle', key: 'frame', label: '四面体骨架', value: true },
      { type: 'toggle', key: 'shared', label: '标出共用 O', value: true }
    ],
    note: '四面体骨架只帮助看出“共顶点连接”；关掉骨架后只剩 Si—O 连接关系。共用氧（被 2 个四面体共用）用紫色网格圈出。SiO₂ 表示原子个数比，不是 Si 加 2 个 O 的孤立分子。',
    update: function (t, s) {
      setGroupVisible(tetraG, s.frame !== false);
      setGroupVisible(sharedG, s.shared !== false);
    }
  };

  centerGroup(g);
  return result(g, {
    viewDir: new THREE.Vector3(0.95, 0.4, 0.42), demo: demo,
    marks: [{ label: 'SiO₄ 四面体', color: '#7c5cff' }]
  });
}

function sio2net() {
  const g = new THREE.Group();
  const a = 3.2;
  const basis = [
    [0, 0, 0], [0, 0.5, 0.5], [0.5, 0, 0.5], [0.5, 0.5, 0],
    [0.25, 0.25, 0.25], [0.25, 0.75, 0.75], [0.75, 0.25, 0.75], [0.75, 0.75, 0.25]
  ];
  const siMap = {};
  const si = [];
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j++) {
      for (let k = -1; k <= 1; k++) {
        basis.forEach(function (b) {
          const p = [(i + b[0]) * a, (j + b[1]) * a, (k + b[2]) * a];
          const r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
          if (r < 3.8) {
            const key = Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100) + ',' + Math.round(p[2] * 100);
            if (!siMap[key]) { siMap[key] = true; si.push(p); }
          }
        });
      }
    }
  }
  const oMap = {};
  const o = [];
  const nearest = a * Math.sqrt(3) / 4;
  for (let i = 0; i < si.length; i++) {
    for (let j = i + 1; j < si.length; j++) {
      const dx = si[i][0] - si[j][0], dy = si[i][1] - si[j][1], dz = si[i][2] - si[j][2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > nearest - 0.15 && d < nearest + 0.15) {
        const p = [(si[i][0] + si[j][0]) / 2, (si[i][1] + si[j][1]) / 2, (si[i][2] + si[j][2]) / 2];
        const key = Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100) + ',' + Math.round(p[2] * 100);
        if (!oMap[key]) { oMap[key] = true; o.push(p); }
      }
    }
  }
  si.forEach(function (p) { addAtom(g, 'Si', p, { r: 0.31, label: false }); });
  o.forEach(function (p) { addAtom(g, 'O', p, { r: 0.20, label: false }); });
  o.forEach(function (p) {
    si.forEach(function (s) {
      const dx = p[0] - s[0], dy = p[1] - s[1], dz = p[2] - s[2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < nearest * 0.65) addBond(g, p, s, { r: 0.065 });
    });
  });
  addLabel(g, 'SiO₂ 空间网状 · Si 4 配位、O 2 配位', [0, 4.15, 0], 'note-lbl');
  addLabel(g, '最小环 12 元环（6 Si + 6 O）· 非分子晶体', [0, -4.15, 0], 'note-lbl');
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(1, 0.55, 1.1) });
}

function c60Cage(parent, R, opts) {
  const o = opts || {};
  const phi = (1 + Math.sqrt(5)) / 2;
  const raw = [
    [0, 1, phi], [0, 1, -phi], [0, -1, phi], [0, -1, -phi],
    [1, phi, 0], [1, -phi, 0], [-1, phi, 0], [-1, -phi, 0],
    [phi, 0, 1], [phi, 0, -1], [-phi, 0, 1], [-phi, 0, -1]
  ];
  const ico = raw.map(function (v) {
    const l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return [v[0] / l * R, v[1] / l * R, v[2] / l * R];
  });
  const edges = [];
  for (let i = 0; i < ico.length; i++) {
    for (let j = i + 1; j < ico.length; j++) {
      const dx = ico[i][0] - ico[j][0], dy = ico[i][1] - ico[j][1], dz = ico[i][2] - ico[j][2];
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) < R * 1.12) edges.push([i, j]);
    }
  }
  const verts = {};
  const points = [];
  function addPoint(p) {
    const key = Math.round(p[0] * 100) + ',' + Math.round(p[1] * 100) + ',' + Math.round(p[2] * 100);
    if (!verts[key]) { verts[key] = true; points.push(p); }
  }
  edges.forEach(function (e) {
    const a = ico[e[0]], b = ico[e[1]];
    [1 / 3, 2 / 3].forEach(function (t) {
      addPoint([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
    });
  });
  points.forEach(function (p) { addAtom(parent, 'C', p, { r: o.r == null ? 0.17 : o.r, label: false }); });
  let min = Infinity;
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[i][0] - points[j][0], dy = points[i][1] - points[j][1], dz = points[i][2] - points[j][2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > 1e-6 && d < min) min = d;
    }
  }
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const dx = points[i][0] - points[j][0], dy = points[i][1] - points[j][1], dz = points[i][2] - points[j][2];
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d < min * 1.18) addBond(parent, points[i], points[j], { r: o.r == null ? 0.045 : o.r * 0.27 });
    }
  }
  return { points: points, bonds: edges };
}

function c60() {
  const g = new THREE.Group();
  c60Cage(g, 2.45);
  addLabel(g, 'C₆₀ · 60 个 C · 12 个五边形 + 20 个六边形', [0, 3.7, 0], 'note-lbl');
  addLabel(g, '每个 C 与 3 个 C 相连 · 分子晶体', [0, -3.7, 0], 'note-lbl');
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0.9, 0.55, 1.1) });
}

/* ---------- C₆₀ 分子晶体密堆积（面心立方） ---------- */
function c60fcc() {
  const g = new THREE.Group();
  const size = 6.0;
  const molR = 1.16;
  const latticeG = new THREE.Group();
  const singleG = new THREE.Group();
  const fvdwG = new THREE.Group();
  g.add(latticeG);
  g.add(singleG);
  g.add(fvdwG);

  const shellGeo = new THREE.SphereGeometry(molR, 20, 14);
  const edgeGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(molR * 0.99, 1));
  const molGroups = [];
  const sites = [];

  const fracs = [];
  [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) { fracs.push([x, y, z]); }); }); });
  [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]].forEach(function (f) { fracs.push(f); });

  fracs.forEach(function (f, idx) {
    const p = fracToWorld(f, size);
    const mg = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({
      color: 0x475569, roughness: 0.45, metalness: 0.06, transparent: true, opacity: 0.62, depthWrite: false
    });
    const wireMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.78 });
    const shell = new THREE.Mesh(shellGeo, shellMat);
    mg.add(shell);
    const wire = new THREE.LineSegments(edgeGeo, wireMat);
    mg.add(wire);
    mg.position.set(p[0], p[1], p[2]);
    latticeG.add(mg);
    molGroups.push(mg);
    mg.userData.frac = f;
    mg.userData.basePos = new THREE.Vector3(p[0], p[1], p[2]);

    const info = shareInfo(f);
    const site = {
      mesh: shell, share: info.share, n: info.n, kind: info.kind, element: 'C₆₀', frac: f,
      text: info.text, obj: mg, base: new THREE.Vector3(p[0], p[1], p[2]),
      targets: [shell, wire], shell: shell, wire: wire
    };
    shell.userData.siteData = site;
    sites.push(site);
  });
  const kinds = [];
  sites.forEach(function (s) { if (kinds.indexOf(s.kind) < 0) kinds.push(s.kind); });
  const kindOrder = ['顶点', '棱心', '面心', '体心', '内部'];
  kinds.sort(function (a, b) { return kindOrder.indexOf(a) - kindOrder.indexOf(b); });
  const stepOptions = [{ v: 'all', label: '全部' }].concat(kinds.map(function (k) { return { v: k, label: k }; }));

  // 单个 C₆₀ 分子（真实球棍骨架），用于“单分子”视图
  c60Cage(singleG, 2.55, { r: 0.19 });
  addLabel(singleG, '单个 C₆₀ 分子（60 个 C，不是晶体）', [0, 3.35, 0], 'note-lbl');

  // 范德华力：近邻分子之间的虚线
  const neighbors = [[[0, 0, 0], [0.5, 0.5, 0]], [[0.5, 0.5, 0], [1, 1, 0]], [[0.5, 0.5, 0], [0.5, 0, 0.5]], [[0, 0.5, 0.5], [0.5, 0.5, 0]]];
  neighbors.forEach(function (pair) {
    addDashedBond(fvdwG, fracToWorld(pair[0], size), fracToWorld(pair[1], size), 0x8b95a7, { dash: 0.11, gap: 0.10, opacity: 0.7 });
  });
  addLabel(fvdwG, '分子间：范德华力（分子晶体）', [0, size * 0.5 + 0.75, 0], 'hb-lbl');

  addCellBox(latticeG, size, 0x64748b, 0.85);
  const headLabel = addLabel(g, '', [0, -size * 0.5 - 0.9, 0], 'note-lbl');
  addLabel(g, '面心立方：8×1/8 + 6×1/2 = 4 个 C₆₀ · 分子大小与间距为示意', [0, size * 0.5 + 1.25, 0], 'note-lbl');

  const demo = {
    controls: [
      {
        type: 'seg', key: 'view', label: '视图', value: 'cell',
        options: [{ v: 'single', label: '单分子' }, { v: 'cell', label: '晶胞' }, { v: 'layer', label: '抽层' }]
      },
      { type: 'seg', key: 'step', label: '高亮', value: 'all', options: stepOptions }
    ],
    note: '晶胞视图显示 C₆₀ 按面心立方排列、分子间只有范德华力，均摊 4 个 C₆₀；抽层把 z 方向三层拉开显示密堆积层序；单分子只看 C₆₀ 本身。点“均摊法”后会用与其它晶胞相同的方式逐步高亮顶点 / 面心并画出相邻晶胞虚线框。',
    update: function (t, s) {
      const step = s.step || 'all';
      // 均摊法逐步高亮时自动回到晶胞视图
      const v = step !== 'all' ? 'cell' : (s.view || 'cell');
      setGroupVisible(latticeG, v !== 'single');
      setGroupVisible(singleG, v === 'single');
      setGroupVisible(fvdwG, v === 'cell' && step === 'all');
      molGroups.forEach(function (mg) {
        const f = mg.userData.frac;
        const b = mg.userData.basePos;
        const dz = v === 'layer' ? (f[2] - 0.5) * 3.4 : 0;
        mg.position.set(b.x, b.y, b.z + dz);
      });
      // 与 cell() 一致：非当前步的粒子淡出
      sites.forEach(function (site) {
        const show = step === 'all' || step === site.kind;
        site.shell.material.transparent = true;
        site.shell.material.opacity = show ? 0.62 : 0.10;
        site.shell.material.depthWrite = show;
        site.wire.material.transparent = true;
        site.wire.material.opacity = show ? 0.78 : 0.10;
      });
      headLabel.element.textContent = v === 'single'
        ? '单分子视图：C₆₀ 是分子，不是共价晶体'
        : (v === 'layer' ? '抽层视图：沿 z 方向拉开，看密堆积层序'
          : (step === 'all' ? '晶胞视图：面心立方 + 分子间范德华力'
            : '高亮：' + step + '的 C₆₀（' + sites.filter(function (x) { return x.kind === step; }).length + ' 个）'));
    }
  };

  centerGroup(g);
  return result(g, { countSites: sites, viewDir: new THREE.Vector3(1, 0.6, 1.1), demo: demo });
}

function addHexPrism(parent, R, h, color) {
  const top = [], bottom = [];
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i;
    top.push([Math.cos(a) * R, h / 2, Math.sin(a) * R]);
    bottom.push([Math.cos(a) * R, -h / 2, Math.sin(a) * R]);
  }
  for (let i = 0; i < 6; i++) {
    addLine(parent, [top[i], top[(i + 1) % 6]], color, 0.55);
    addLine(parent, [bottom[i], bottom[(i + 1) % 6]], color, 0.55);
    addLine(parent, [top[i], bottom[i]], color, 0.40);
  }
}

function metal(model) {
  const variant = model.args.variant;
  const g = new THREE.Group();
  const sites = [];
  const layerLabels = [];
  let top = '';
  if (variant === 'simple') {
    const size = 3.6, r = 1.00;
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) {
      const p = fracToWorld([x, y, z], size);
      const mesh = addAtom(g, 'Fe', p, { r: r, label: false });
      const si = { mesh: mesh, share: 1 / 8, n: 8, kind: '顶点', element: '原子', frac: [x, y, z], text: '1/8' };
      mesh.userData.siteData = si; sites.push(si);
    }); }); });
    addCellBox(g, size);
    top = '简单立方堆积 · 配位数 6 · 空间利用率约 52% · 非最密';
  } else if (variant === 'bcc') {
    const size = 3.6, r = 0.90;
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) {
      const p = fracToWorld([x, y, z], size);
      const mesh = addAtom(g, 'Fe', p, { r: r, label: false });
      const si = { mesh: mesh, share: 1 / 8, n: 8, kind: '顶点', element: '原子', frac: [x, y, z], text: '1/8' };
      mesh.userData.siteData = si; sites.push(si);
    }); }); });
    const p = fracToWorld([0.5, 0.5, 0.5], size);
    const bm = addAtom(g, 'Fe', p, { r: r, label: false });
    const bsi = { mesh: bm, share: 1, n: 1, kind: '体心', element: '原子', frac: [0.5, 0.5, 0.5], text: '1' };
    bm.userData.siteData = bsi; sites.push(bsi);
    addCellBox(g, size);
    top = '体心立方堆积 · 配位数 8 · 68% · 非最密堆积';
    addLabel(g, '非最密堆积', [0, 2.55, 0], 'warn-lbl');
  } else if (variant === 'fcc') {
    // 面心立方最密堆积：相邻原子沿面对角线相切。
    // 立方体棱长 a = size，面对角线 a√2 = 4r，故 r = a√2/4。
    const size = 3.8, r = size * Math.SQRT2 / 4;
    [0, 1].forEach(function (x) { [0, 1].forEach(function (y) { [0, 1].forEach(function (z) {
      const p = fracToWorld([x, y, z], size);
      const mesh = addAtom(g, 'Cu', p, { r: r, color: 0xc2410c, label: false });
      const si = { mesh: mesh, share: 1 / 8, n: 8, kind: '顶点', element: '原子', frac: [x, y, z], text: '1/8' };
      mesh.userData.siteData = si; sites.push(si);
    }); }); });
    [[0.5, 0.5, 0], [0.5, 0.5, 1], [0.5, 0, 0.5], [0.5, 1, 0.5], [0, 0.5, 0.5], [1, 0.5, 0.5]].forEach(function (f) {
      const p = fracToWorld(f, size);
      const mesh = addAtom(g, 'Cu', p, { r: r, color: 0xc2410c, label: false });
      const si = { mesh: mesh, share: 1 / 2, n: 2, kind: '面心', element: '原子', frac: f, text: '1/2' };
      mesh.userData.siteData = si; sites.push(si);
    });
    addCellBox(g, size);
    top = '面心立方最密堆积 · ABCABC… · 配位数 12 · 74.05%';
  } else {
    // 六方最密堆积：面内最近邻距离 a = R，球半径 r = a/2；
    // A-B-A 层间距为 a√(2/3)，所以六棱柱高 h = 2a√(2/3)。
    const R = 2.2, r = R / 2, h = 2 * R * Math.sqrt(2 / 3);
    const midR = R / Math.sqrt(3);
    const topPts = [], botPts = [], midPts = [];
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 3 * i;
      topPts.push([Math.cos(a) * R, h / 2, Math.sin(a) * R]);
      botPts.push([Math.cos(a) * R, -h / 2, Math.sin(a) * R]);
    }
    [[0, h / 2, 0], [0, -h / 2, 0]].forEach(function (p) {
      const mesh = addAtom(g, 'Mg', p, { r: r, label: false });
      const si = { mesh: mesh, share: 1 / 2, n: 2, kind: '上下面心', element: '原子', frac: [0.5, 0.5, 0], text: '1/2' };
      mesh.userData.siteData = si; sites.push(si);
    });
    for (let i = 0; i < 3; i++) {
      // B 层三个原子位于 A 层三角形的空隙中，相邻夹角 120°。
      const a = Math.PI * 2 / 3 * i + Math.PI / 6;
      midPts.push([Math.cos(a) * midR, 0, Math.sin(a) * midR]);
    }
    topPts.concat(botPts).forEach(function (p) {
      const mesh = addAtom(g, 'Mg', p, { r: r, label: false });
      const si = { mesh: mesh, share: 1 / 6, n: 6, kind: '顶点', element: '原子', frac: [0.5, 0.5, 0], text: '1/6' };
      mesh.userData.siteData = si; sites.push(si);
    });
    midPts.forEach(function (p) {
      const mesh = addAtom(g, 'Mg', p, { r: r, label: false });
      const si = { mesh: mesh, share: 1, n: 1, kind: '内部', element: '原子', frac: [0.5, 0.5, 0.5], text: '1' };
      mesh.userData.siteData = si; sites.push(si);
    });
    addHexPrism(g, R, h, 0x7d8ba3);
    const layerLabelX = -R - 1.55;
    layerLabels.push({ obj: addLabel(g, 'A', [layerLabelX, h / 2, 0], 'layer-lbl'), dir: 1, baseY: h / 2 });
    layerLabels.push({ obj: addLabel(g, 'B', [layerLabelX, 0, 0], 'layer-lbl'), dir: 0, baseY: 0 });
    layerLabels.push({ obj: addLabel(g, 'A', [layerLabelX, -h / 2, 0], 'layer-lbl'), dir: -1, baseY: -h / 2 });
    top = '六方最密堆积 · ABAB… · 配位数 12 · 74.05%';
  }
  const atomBases = sites.map(function (s) { return { mesh: s.mesh, base: s.mesh.position.clone() }; });
  const demo = {
    controls: [{ type: 'slider', key: 'explode', label: variant === 'hcp' ? '层间距' : '拆解', min: 0, max: 1, step: 0.01, value: 0 }],
    note: variant === 'hcp'
      ? '六方最密堆积 ABAB…；配位数 12、74.05%。3D 按相邻原子相切的真实半径和真实层间距显示；拖动“层间距”只用于暂时观察 ABAB 层序，回到 0 即恢复相切。'
      : (variant === 'fcc'
        ? '原子按面心立方最密堆积的相切半径显示：顶点原子与面心原子沿面对角线相切，没有人为缩小球半径。拆解滑块只用于暂时观察内部位置，不改变实际相切关系和晶胞参数。'
        : '球半径缩小以便观察晶胞；拆解只为看清内部位置，不改变晶胞参数。'),
    update: function (t, s) {
      const k = s.explode == null ? 0 : s.explode;
      atomBases.forEach(function (a) {
        if (variant === 'hcp') {
          const sign = a.base.y > 0.2 ? 1 : (a.base.y < -0.2 ? -1 : 0);
          a.mesh.position.set(a.base.x, a.base.y + sign * k * 0.9, a.base.z);
        } else {
          const v = new THREE.Vector3(a.base.x, a.base.y, a.base.z);
          const len = v.length();
          if (len > 1e-6) {
            v.normalize();
            a.mesh.position.set(a.base.x + v.x * k * 1.3, a.base.y + v.y * k * 1.3, a.base.z + v.z * k * 1.3);
          }
        }
      });
      if (variant === 'hcp') {
        layerLabels.forEach(function (l) {
          if (l.dir !== 0) l.obj.position.y = l.baseY + l.dir * k * 0.9;
        });
      }
    }
  };

  const metalAtomName = variant === 'fcc' ? 'Cu' : (variant === 'hcp' ? 'Mg' : 'Fe');
  sites.forEach(function (s) { s.element = metalAtomName; });

  centerGroup(g);
  var mvd = new THREE.Vector3(1, 0.55, 1.1);
  if (variant === 'bcc') mvd.set(1, 0.18, 0.18);
  return result(g, { countSites: sites, viewDir: mvd, demo: demo });
}

function ice() {
  const g = new THREE.Group();
  const hbonds = [];
  const dirs = tetraDirs();
  const O0 = [0, 0, 0];
  addAtom(g, 'O', O0, { r: 0.34, label: 'O' });
  const neighbors = dirs.map(function (d) { return [d.x * 2.8, d.y * 2.8, d.z * 2.8]; });
  neighbors.forEach(function (p, i) {
    addAtom(g, 'O', p, { r: 0.34, label: 'O' });
  });
  // 中心 O 向 0/1 号邻居提供 H；2/3 号邻居向中心提供 H
  [0, 1].forEach(function (i) {
    const p = neighbors[i];
    const h = [p[0] * 0.34, p[1] * 0.34, p[2] * 0.34];
    addAtom(g, 'H', h, { r: 0.18, label: false });
    addBond(g, O0, h, { r: 0.055 });
    hbonds.push(addDashedBond(g, h, p, 0x7c5cff, { dash: 0.12, gap: 0.10, opacity: 0.7 }));
  });
  [2, 3].forEach(function (i) {
    const p = neighbors[i];
    const h = [p[0] * 0.66, p[1] * 0.66, p[2] * 0.66];
    addAtom(g, 'H', h, { r: 0.18, label: false });
    addBond(g, p, h, { r: 0.055 });
    hbonds.push(addDashedBond(g, O0, h, 0x7c5cff, { dash: 0.12, gap: 0.10, opacity: 0.7 }));
  });
  // 每个外围水分子再补一个朝外的 H
  neighbors.forEach(function (p, i) {
    const d = new THREE.Vector3(p[0], p[1], p[2]).normalize();
    const side = new THREE.Vector3(-d.y, d.x, 0);
    if (side.lengthSq() < 0.01) side.set(0, 0, 1);
    side.normalize();
    const h = [p[0] + d.x * 0.55 + side.x * 0.5, p[1] + d.y * 0.55 + side.y * 0.5, p[2] + d.z * 0.55];
    addAtom(g, 'H', h, { r: 0.16, label: false });
    addBond(g, p, h, { r: 0.05 });
  });
  addLabel(g, '每个水分子周围 4 个水分子', [0, 3.1, 0], 'note-lbl');
  const hbLabel = addLabel(g, 'O—H···O 氢键（虚线）· 氢键不是共价键', [0, -3.1, 0], 'note-lbl');

  const demo = {
    controls: [{ type: 'slider', key: 'strength', label: '氢键形成', min: 0, max: 1, step: 0.01, value: 1 }],
    note: '滑块只表示氢键的形成/断裂（示意）；氢键不是共价键，水分子间仍是分子间作用力。',
    update: function (t, s) {
      const k = s.strength == null ? 1 : s.strength;
      hbonds.forEach(function (l) {
        l.visible = k > 0.02;
        l.material.opacity = 0.7 * k;
      });
      hbLabel.element.textContent = k < 0.1 ? '氢键断裂（示意）· 氢键不是共价键' : 'O—H···O 氢键（虚线）· 氢键不是共价键';
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.25, 1), demo: demo });
}

/* ============================================================
   配合物、氢键、极性、手性
   ============================================================ */

function addNH3(parent, pos, dir) {
  const p = new THREE.Vector3(pos[0], pos[1], pos[2]);
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  addAtom(parent, 'N', [p.x, p.y, p.z], { r: 0.30, label: 'N' });
  let side = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(d, side).normalize();
  for (let k = 0; k < 3; k++) {
    const a = Math.PI * 2 / 3 * k;
    const hv = d.clone().multiplyScalar(0.55).add(side.clone().multiplyScalar(Math.cos(a) * 0.72)).add(up.clone().multiplyScalar(Math.sin(a) * 0.72));
    const h = p.clone().add(hv);
    addAtom(parent, 'H', [h.x, h.y, h.z], { r: 0.16, label: false });
    addBond(parent, [p.x, p.y, p.z], [h.x, h.y, h.z], { r: 0.05 });
  }
}

// 作为氢键给体的 NH3：让其中一根 N—H 指向受体 N，避免把虚线画成 N···N。
function addNH3Donor(parent, pos, dir) {
  const p = new THREE.Vector3(pos[0], pos[1], pos[2]);
  const d = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  addAtom(parent, 'N', [p.x, p.y, p.z], { r: 0.30, label: 'N' });
  let side = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(d, side).normalize();
  const hDirs = [
    d.clone(),
    d.clone().multiplyScalar(-0.34).add(side.clone().multiplyScalar(0.80)).add(up.clone().multiplyScalar(0.40)).normalize(),
    d.clone().multiplyScalar(-0.34).add(side.clone().multiplyScalar(-0.80)).add(up.clone().multiplyScalar(0.40)).normalize()
  ];
  let donorH = null;
  hDirs.forEach(function (hv) {
    const h = p.clone().add(hv.clone().multiplyScalar(0.98));
    addAtom(parent, 'H', [h.x, h.y, h.z], { r: 0.16, label: false });
    addBond(parent, [p.x, p.y, p.z], [h.x, h.y, h.z], { r: 0.05 });
    if (!donorH) donorH = h;
  });
  return donorH;
}

function complex(model) {
  const variant = model.args.variant;
  const g = new THREE.Group();
  if (variant === 'cu') {
    addAtom(g, 'Cu', [0, 0, 0], { r: 0.50, color: 0xc2410c, label: 'Cu' });
    const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
    dirs.forEach(function (d) {
      const p = [d[0] * 1.85, d[1] * 1.85, 0];
      addNH3(g, p, d);
      addBond(g, [0, 0, 0], p, { r: 0.055, color: 0x7c5cff });
    });
    addLine(g, [[-1.85, -1.85, 0], [1.85, -1.85, 0], [1.85, 1.85, 0], [-1.85, 1.85, 0], [-1.85, -1.85, 0]], 0x7c5cff, 0.35);
    addLabel(g, '平面正方形（教材图示，示意）', [0, 3.1, 0], 'note-lbl');
    addLabel(g, '配位数 4 · Cu²⁺ 与 4 个 NH₃ 的 N 配位', [0, -3.0, 0], 'note-lbl');
  } else if (variant === 'ag') {
    addAtom(g, 'Ag', [0, 0, 0], { r: 0.52, color: 0x94a3b8, label: 'Ag' });
    [[1, 0, 0], [-1, 0, 0]].forEach(function (d) {
      const p = [d[0] * 1.65, 0, 0];
      addNH3(g, p, d);
      addBond(g, [0, 0, 0], p, { r: 0.055, color: 0x7c5cff });
    });
    addLabel(g, '直线形（教材图示，示意）', [0, 2.75, 0], 'note-lbl');
    addLabel(g, '配位数 2 · [Ag(NH₃)₂]⁺', [0, -2.65, 0], 'note-lbl');
  } else {
    // 生物大分子中的配位：两个卟啉环示意
    function porphyrin(cx, metal, color, name) {
      addAtom(g, metal, [cx, 0, 0], { r: 0.42, color: color, label: metal });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.075, 8, 56), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
      ring.rotation.x = 0;
      ring.position.set(cx, 0, 0);
      g.add(ring);
      [[1.55, 0], [-1.55, 0], [0, 1.55], [0, -1.55]].forEach(function (p) {
        addAtom(g, 'N', [cx + p[0], p[1], 0], { r: 0.25, color: 0x3b5bdb, label: 'N' });
        addBond(g, [cx, 0, 0], [cx + p[0], p[1], 0], { r: 0.05, color: 0x7c5cff });
      });
      addLabel(g, name, [cx, 2.35, 0], 'note-lbl');
    }
    porphyrin(-2.2, 'Fe', 0xb45309, '血红素（Fe，示意）');
    porphyrin(2.2, 'Mg', 0x84cc16, '叶绿素（Mg，示意）');
    addLabel(g, '只说明有配位键，不标精确配位数与构型', [0, -2.55, 0], 'note-lbl');
  }
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.3, 1) });
}

function waterMol(parent, pos, orient) {
  const p = new THREE.Vector3(pos[0], pos[1], pos[2]);
  const g = new THREE.Group();
  addAtom(g, 'O', [0, 0, 0], { r: 0.30, label: 'O' });
  addAtom(g, 'H', [0.72, 0.42, 0], { r: 0.18, label: false });
  addAtom(g, 'H', [0.72, -0.42, 0], { r: 0.18, label: false });
  addBond(g, [0, 0, 0], [0.72, 0.42, 0], { r: 0.05 });
  addBond(g, [0, 0, 0], [0.72, -0.42, 0], { r: 0.05 });
  if (orient) {
    g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(orient[0], orient[1], orient[2]).normalize());
  }
  g.position.copy(p);
  parent.add(g);
  return g;
}

function hbond(model) {
  const variant = model.args.variant;
  const g = new THREE.Group();
  if (variant === 'water') {
    // 局部水簇示意：只放 3 个水分子、2 条氢键（虚线），不是冰的完整四面体网络。
    // 每个水分子严格保持 H—O—H ≈ 104.5°（教材值约 105°），不因摆放位置被压扁。
    const HOH = 104.5 * Math.PI / 180;
    function perpOf(d) {
      const up = Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      return new THREE.Vector3().crossVectors(d, up).normalize();
    }
    // mode = 'donor'：h1 沿 dir 指向受体，h2 与 h1 成 104.5°
    // mode = 'acceptor'：两根 O—H 关于 dir 对称，夹角 104.5°
    function waterAt(O, dir, mode, withLabel) {
      const Ov = new THREE.Vector3(O[0], O[1], O[2]);
      const d = dir.clone().normalize();
      const perp = perpOf(d);
      let h1, h2;
      if (mode === 'donor') {
        h1 = d.clone();
        h2 = d.clone().applyAxisAngle(perp, HOH);
      } else {
        h1 = d.clone().applyAxisAngle(perp, HOH / 2);
        h2 = d.clone().applyAxisAngle(perp, -HOH / 2);
      }
      const p1 = Ov.clone().add(h1.multiplyScalar(0.72));
      const p2 = Ov.clone().add(h2.multiplyScalar(0.72));
      addAtom(g, 'O', [Ov.x, Ov.y, Ov.z], { r: 0.30, label: withLabel ? 'O' : false });
      addAtom(g, 'H', [p1.x, p1.y, p1.z], { r: 0.18 });
      addAtom(g, 'H', [p2.x, p2.y, p2.z], { r: 0.18 });
      addBond(g, [Ov.x, Ov.y, Ov.z], [p1.x, p1.y, p1.z], { r: 0.05 });
      addBond(g, [Ov.x, Ov.y, Ov.z], [p2.x, p2.y, p2.z], { r: 0.05 });
      return { O: Ov, h1: p1, h2: p2 };
    }
    const OA = new THREE.Vector3(-2.45, -0.5, 0);
    const OB = new THREE.Vector3(0, 0.4, 0);
    const OC = new THREE.Vector3(2.45, -0.5, 0);
    const dirAB = OB.clone().sub(OA).normalize();
    const dirBC = OC.clone().sub(OB).normalize();
    // A → B：A 的一个 H 指向 B 的 O（O—H···O 近似直线）
    const wA = waterAt(OA.toArray(), dirAB, 'donor', true);
    addDashedBond(g, [wA.h1.x, wA.h1.y, wA.h1.z], OB.toArray(), 0x7c5cff, { dash: 0.12, gap: 0.09, opacity: 0.85 });
    // B → C：B 的一个 H 指向 C 的 O
    const wB = waterAt(OB.toArray(), dirBC, 'donor', true);
    addDashedBond(g, [wB.h1.x, wB.h1.y, wB.h1.z], OC.toArray(), 0x7c5cff, { dash: 0.12, gap: 0.09, opacity: 0.85 });
    // C 只作为受体：两根 O—H 背向 B，夹角仍为 104.5°
    waterAt(OC.toArray(), OB.clone().sub(OC).normalize().negate(), 'acceptor', true);
    addLabel(g, 'O—H···O（虚线，氢键）', [-1.2, 0.95, 0], 'hb-lbl');
    addLabel(g, '局部氢键（示意）：只画 1—2 条氢键', [0, 2.05, 0], 'note-lbl');
    addLabel(g, '每个水分子都保持 H—O—H 约 105°；氢键不是共价键', [0, -1.95, 0], 'note-lbl');
    addLabel(g, '冰中每个水分子周围 4 个水分子（完整网络见冰晶体模型）', [0, -2.5, 0], 'note-lbl');
  } else {
    // HF 链：F—H···F 是给体方向，近直线；受体 F 处还有一根共价 F—H，
    // 受孤对电子方向控制，H···F—H 呈约 120° 的 V 形。
    const F1 = new THREE.Vector3(-2.90, 0.95, 0);
    const F2 = new THREE.Vector3(-0.55, 0.25, 0);
    const dir12 = F2.clone().sub(F1).normalize();
    const H1 = F1.clone().add(dir12.clone().multiplyScalar(0.98));
    const inDir = H1.clone().sub(F2).normalize();
    const h2Dir = inDir.clone().applyAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI * 2 / 3);
    const H2 = F2.clone().add(h2Dir.clone().multiplyScalar(0.95));
    const F3 = H2.clone().add(h2Dir.clone().multiplyScalar(1.62));
    [[F1, H1], [F2, H2], [F3, null]].forEach(function (pair, i) {
      addAtom(g, 'F', pair[0].toArray(), { r: 0.34, label: 'F' + (i + 1) });
      if (pair[1]) {
        addAtom(g, 'H', pair[1].toArray(), { r: 0.18, label: 'H' + (i + 1) });
        addBond(g, pair[0].toArray(), pair[1].toArray(), { r: 0.055 });
      }
    });
    addDashedBond(g, H1.toArray(), F2.toArray(), 0x7c5cff, { dash: 0.11, gap: 0.09, opacity: 0.9 });
    addDashedBond(g, H2.toArray(), F3.toArray(), 0x7c5cff, { dash: 0.11, gap: 0.09, opacity: 0.9 });
    function angleDeg(v, w) {
      return Math.acos(Math.max(-1, Math.min(1, v.clone().normalize().dot(w.clone().normalize())))) * 180 / Math.PI;
    }
    const a1 = Math.round(angleDeg(F1.clone().sub(H1), F2.clone().sub(H1)));
    const a2 = Math.round(angleDeg(H1.clone().sub(F2), H2.clone().sub(F2)));
    addAngleArc(g, H1.toArray(), F1.toArray(), F2.toArray(), 0.40, '', 0x2f5bd3);
    addAngleArc(g, F2.toArray(), H1.toArray(), H2.toArray(), 0.62, '', 0xdc2626);
    addLabel(g, 'F—H···F 约 ' + a1 + '°（虚线，氢键）· 有方向性', [0, 3.30, 0], 'hb-lbl');
    addLabel(g, 'H···F—H 约 ' + a2 + '°（V 形）', [F2.x - 0.1, F2.y - 0.78, 0.2], 'angle-lbl');
    // NH3 二聚：左侧 NH3 以一根 N—H 指向右侧 N 的孤对电子。
    const donorH = addNH3Donor(g, [-1.55, -1.85, 0], [1, 0, 0]);
    addNH3(g, [1.35, -1.85, 0], [1, 0, 0]);
    addDashedBond(g, [donorH.x, donorH.y, donorH.z], [1.35, -1.85, 0], 0x7c5cff, { dash: 0.12, gap: 0.10, opacity: 0.75 });
    addLabel(g, 'NH₃：N—H···N', [0, -2.75, 0], 'hb-lbl');
    addLabel(g, '氢键有方向性、饱和性', [0, -3.25, 0], 'note-lbl');
  }
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.2, 1) });
}

function polarity(model) {
  const variant = model.args.variant;
  const g = new THREE.Group();
  function polarArrow(from, to, color, head) {
    const dir = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const len = dir.length();
    if (len < 1e-6) return;
    const h = head == null ? 0.18 : head;
    g.add(new THREE.ArrowHelper(dir.normalize(), new THREE.Vector3(from[0], from[1], from[2]), len, color, h, h * 0.55));
  }
  if (variant === 'co2h2o') {
    // CO2
    addAtom(g, 'C', [-2.3, 0, 0], { r: 0.36, label: 'C' });
    addAtom(g, 'O', [-3.55, 0, 0], { r: 0.38, label: 'O' });
    addAtom(g, 'O', [-1.05, 0, 0], { r: 0.38, label: 'O' });
    addBond(g, [-2.3, 0, 0], [-3.55, 0, 0], { order: 2, r: 0.07 });
    addBond(g, [-2.3, 0, 0], [-1.05, 0, 0], { order: 2, r: 0.07 });
    polarArrow([-2.3, 0.25, 0.30], [-3.18, 0.25, 0.30], 0x2563eb);
    polarArrow([-2.3, 0.25, 0.30], [-1.42, 0.25, 0.30], 0x2563eb);
    addLabel(g, 'δ−', [-3.55, 1.05, 0], 'charge-lbl');
    addLabel(g, 'δ−', [-1.05, 1.05, 0], 'charge-lbl');
    addLabel(g, 'δ+', [-2.3, -0.7, 0], 'charge-lbl');
    addLabel(g, 'CO₂ · 直线对称 · 非极性分子', [-2.3, 2.45, 0], 'note-lbl');
    // H2O
    addAtom(g, 'O', [2.3, 0.1, 0], { r: 0.38, label: 'O' });
    addAtom(g, 'H', [1.55, 0.95, 0], { r: 0.20, label: 'H' });
    addAtom(g, 'H', [3.05, 0.95, 0], { r: 0.20, label: 'H' });
    addBond(g, [2.3, 0.1, 0], [1.55, 0.95, 0], { r: 0.065 });
    addBond(g, [2.3, 0.1, 0], [3.05, 0.95, 0], { r: 0.065 });
    polarArrow([1.65, 0.88, 0.34], [2.12, 0.35, 0.34], 0x2563eb);
    polarArrow([2.95, 0.88, 0.34], [2.48, 0.35, 0.34], 0x2563eb);
    polarArrow([2.3, 0.82, 0.50], [2.3, 0.06, 0.50], 0xdc2626);
    addLabel(g, 'δ−', [2.3, -0.55, 0], 'charge-lbl');
    addLabel(g, 'δ+', [1.55, 1.90, 0], 'charge-lbl');
    addLabel(g, 'δ+', [3.05, 1.90, 0], 'charge-lbl');
    addLabel(g, 'H₂O · V 形 · 极性分子', [1.15, 2.45, 0], 'note-lbl');
    addLabel(g, '键有极性 ≠ 分子有极性：对称抵消 / 不对称不抵消', [0, -1.7, 0], 'note-lbl');
  } else {
    // BF3
    addAtom(g, 'B', [-2.3, 0, 0], { r: 0.34, label: 'B' });
    const td = trigDirs();
    td.forEach(function (d) {
      addAtom(g, 'F', [-2.3 + d.x * 1.5, d.y * 1.5, 0], { r: 0.34, label: 'F' });
      addBond(g, [-2.3, 0, 0], [-2.3 + d.x * 1.5, d.y * 1.5, 0], { r: 0.06 });
      polarArrow([-2.3, 0, 0.30], [-2.3 + d.x * 1.1, d.y * 1.1, 0.30], 0x2563eb, 0.16);
    });
    addLabel(g, 'BF₃ · 平面三角对称 · 非极性分子', [-2.3, 2.75, 0], 'note-lbl');
    // NH3：三角锥，孤对在顶点反侧
    addAtom(g, 'N', [2.3, 0, 0], { r: 0.36, label: 'N' });
    const L = 1.65, v = 0.372, rad = 0.928;
    for (let k = 0; k < 3; k++) {
      const a = Math.PI / 2 + Math.PI * 2 * k / 3;
      const hp = [2.3 + rad * L * Math.cos(a), -v * L, rad * L * Math.sin(a)];
      addAtom(g, 'H', hp, { r: 0.20, label: 'H' });
      addBond(g, [2.3, 0, 0], hp, { r: 0.06 });
      polarArrow([hp[0], hp[1], hp[2] + 0.24], [2.3, 0, 0.24], 0x2563eb, 0.16);
    }
    addLonePair(g, [2.3, 0.55, 0], [0, 1, 0], { opacity: 0.30 });
    polarArrow([2.3, -0.38, 0.42], [2.3, 0.58, 0.42], 0xdc2626);
    addLabel(g, 'NH₃ · 三角锥 · 极性分子', [1.2, 1.65, 0], 'note-lbl');
    addLabel(g, 'BF₃、NH₃ 的键都有极性，但空间对称性不同', [0, -1.75, 0], 'note-lbl');
  }
  centerGroup(g);
  return result(g, {
    viewDir: new THREE.Vector3(0, 0.2, 1),
    marks: [
      { label: '键的极性', color: '#2563eb' },
      { label: '分子极性', color: '#dc2626' }
    ]
  });
}

function chirality() {
  const g = new THREE.Group();
  const gA = new THREE.Group();
  const gB = new THREE.Group();
  g.add(gA); g.add(gB);

  function buildLactic(target, cx, mirror) {
    const s = mirror ? -1 : 1;
    const dirs = tetraDirs();
    const C = [cx, 0, 0];
    addAtom(target, 'C', C, { r: 0.34, label: 'C' });
    let p = [C[0] + dirs[0].x * 1.2 * s, dirs[0].y * 1.2, dirs[0].z * 1.2];
    addAtom(target, 'H', p, { r: 0.18, label: 'H' }); addBond(target, C, p, { r: 0.05 });
    p = [C[0] + dirs[1].x * 1.5 * s, dirs[1].y * 1.5, dirs[1].z * 1.5];
    addAtom(target, 'O', p, { r: 0.30, label: 'O' }); addBond(target, C, p, { r: 0.06 });
    const hp = [p[0] + 0.55 * s, p[1] + 0.35, p[2]];
    addAtom(target, 'H', hp, { r: 0.16, label: 'H' }); addBond(target, p, hp, { r: 0.045 });
    p = [C[0] + dirs[2].x * 1.85 * s, dirs[2].y * 1.85, dirs[2].z * 1.85];
    addAtom(target, 'C', p, { r: 0.30, label: 'C' });
    addBond(target, C, p, { r: 0.06 });
    [[0.55, 0.55, 0.55], [0.55, -0.55, -0.55], [-0.55, 0.55, -0.55]].forEach(function (q) {
      const h = [p[0] + q[0] * s, p[1] + q[1], p[2] + q[2]];
      addAtom(target, 'H', h, { r: 0.15, label: false }); addBond(target, p, h, { r: 0.04 });
    });
    p = [C[0] + dirs[3].x * 1.85 * s, dirs[3].y * 1.85, dirs[3].z * 1.85];
    addAtom(target, 'C', p, { r: 0.30, label: 'C' });
    addBond(target, C, p, { r: 0.06 });
    const o1 = [p[0] + 0.72 * s, p[1] + 0.55, p[2]];
    const o2 = [p[0] + 0.72 * s, p[1] - 0.55, p[2]];
    addAtom(target, 'O', o1, { r: 0.26, label: 'O' }); addBond(target, p, o1, { order: 2, r: 0.05 });
    addAtom(target, 'O', o2, { r: 0.26, label: 'O' }); addBond(target, p, o2, { r: 0.05 });
    const oh = [o2[0] + 0.55 * s, o2[1] - 0.35, o2[2]];
    addAtom(target, 'H', oh, { r: 0.15, label: 'H' }); addBond(target, o2, oh, { r: 0.04 });
    addLabel(target, mirror ? '对映体 B' : '对映体 A', [cx, 2.7, 0], 'note-lbl');
  }
  buildLactic(gA, -2.4, false);
  buildLactic(gB, 2.4, true);

  // 镜像面
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.2), new THREE.MeshBasicMaterial({ color: 0x9db8ff, transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false }));
  plane.rotation.y = Math.PI / 2;
  g.add(plane);
  const overlayLabel = addLabel(g, '互为镜像，不能重合', [0, -2.8, 0], 'note-lbl');
  addLabel(g, '手性碳连 —H、—OH、—CH₃、—COOH', [0, 3.3, 0], 'note-lbl');

  const demo = {
    controls: [{ type: 'slider', key: 'overlay', label: '叠加检查', min: 0, max: 1, step: 0.01, value: 0 }],
    note: '把对映体 B 平移叠加到 A 上：镜像不能重合。只识别手性碳，不展开 R/S。',
    update: function (t, s) {
      const k = s.overlay == null ? 0 : s.overlay;
      gB.position.x = -4.8 * k;
      plane.material.opacity = 0.10 * (1 - k);
      overlayLabel.element.textContent = k > 0.85 ? '叠加后仍不能重合' : '互为镜像，不能重合';
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.2, 1), demo: demo });
}

/* ============================================================
   选择性必修3 · 高分子与生物大分子示意
   ============================================================ */

function poletheneMini(parent, y, color) {
  const C = [];
  for (let i = 0; i < 4; i++) C.push([-2.1 + i * 1.4, y + (i % 2 ? 0.28 : -0.28), 0]);
  C.forEach(function (p, i) {
    addAtom(parent, 'C', p, { r: 0.24, label: false });
    const s = i % 2 ? 1 : -1;
    [[0, 0.42 * s, 0.5], [0, -0.42 * s, -0.5]].forEach(function (q) {
      const h = [p[0] + q[0], p[1] + q[1], p[2] + q[2]];
      addAtom(parent, 'H', h, { r: 0.14, label: false });
      addBond(parent, p, h, { r: 0.04 });
    });
  });
  for (let i = 0; i < C.length - 1; i++) addBond(parent, C[i], C[i + 1], { r: 0.065 });
  addLine(parent, [[-2.7, y - 0.75, 0], [-2.7, y + 0.75, 0]], color, 0.7);
  addLine(parent, [[2.7, y - 0.75, 0], [2.7, y + 0.75, 0]], color, 0.7);
  return C;
}

function polycondensation() {
  const g = new THREE.Group();
  const chainG = new THREE.Group();
  const addG = new THREE.Group();
  g.add(chainG);
  g.add(addG);

  const unitLen = 4.2;
  const x0base = -6.0;

  // 每个重复单元的关键原子坐标（示意几何，不写键长）
  function geom(k) {
    const x0 = x0base + k * unitLen;
    return {
      x0: x0,
      Oa: [x0 + 0.00, -0.30, 0],
      Cb: [x0 + 0.72, 0.30, 0],
      Cc: [x0 + 1.44, -0.30, 0],
      Od: [x0 + 2.16, 0.30, 0],
      Ce: [x0 + 2.88, -0.30, 0],
      Of: [x0 + 2.88, -1.18, 0],
      Cg: [x0 + 3.60, 0.30, 0],
      Oh: [x0 + 3.60, 1.16, 0]
    };
  }
  const G = [geom(0), geom(1), geom(2)];

  function buildUnit(k) {
    const p = G[k];
    const ug = new THREE.Group();
    chainG.add(ug);
    addAtom(ug, 'O', p.Oa, { r: 0.24 });
    addAtom(ug, 'C', p.Cb, { r: 0.26 });
    addAtom(ug, 'C', p.Cc, { r: 0.26 });
    addAtom(ug, 'O', p.Od, { r: 0.24 });
    addAtom(ug, 'C', p.Ce, { r: 0.26 });
    addAtom(ug, 'O', p.Of, { r: 0.23 });
    addAtom(ug, 'C', p.Cg, { r: 0.26 });
    addAtom(ug, 'O', p.Oh, { r: 0.23 });
    addBond(ug, p.Oa, p.Cb, { r: 0.07 });
    addBond(ug, p.Cb, p.Cc, { r: 0.07 });
    addBond(ug, p.Cc, p.Od, { r: 0.07 });
    addBond(ug, p.Od, p.Ce, { r: 0.07 });
    addBond(ug, p.Ce, p.Of, { order: 2, r: 0.06 });
    addBond(ug, p.Ce, p.Cg, { r: 0.07 });
    addBond(ug, p.Cg, p.Oh, { order: 2, r: 0.06 });
    // —CH₂— 上的 H
    [[p.Cb, 1], [p.Cc, -1]].forEach(function (pair) {
      const c = pair[0];
      [-1, 1].forEach(function (s) {
        // H 放在碳的上方（Cb）或下方（Cc），并前后错开，避免投影里糊住碳原子
        const h = [c[0] + 0.16 * s, c[1] + 0.58 * pair[1], 0.46 * s];
        addAtom(ug, 'H', h, { r: 0.14 });
        addBond(ug, c, h, { r: 0.04 });
      });
    });
    return ug;
  }
  const uGroups = [buildUnit(0), buildUnit(1), buildUnit(2)];

  // 两个“酯键形成点”：乙二酸的 —OH 与乙二醇羟基上的 —H 脱去，结合成 H₂O
  const junctions = [];
  for (let k = 0; k < 2; k++) {
    const cg = G[k].Cg;
    const oa = G[k + 1].Oa;
    const ohO = [cg[0] + 0.50, cg[1] - 0.22, 0.42];
    const ohH = [ohO[0] + 0.44, ohO[1] + 0.38, 0.16];
    const oMesh = addAtom(chainG, 'O', ohO, { r: 0.22 });
    const hMesh = addAtom(chainG, 'H', ohH, { r: 0.14 });
    const ohBond = makeDynBond(chainG, 0.05);
    setDynBond(ohBond, ohO, ohH);
    // 醇羟基上的 —H（只脱 H，O 留着形成酯键）
    const hA = [oa[0] - 0.34, oa[1] - 0.44, 0.36];
    const hAMesh = addAtom(chainG, 'H', hA, { r: 0.14 });
    const oaBond = makeDynBond(chainG, 0.05);
    setDynBond(oaBond, oa, hA);
    // 酯键：脱水之后才生成
    const esterBond = makeDynBond(chainG, 0.07);
    esterBond.visible = false;
    const ohLabel = addLabel(chainG, '—OH', [ohO[0] + 0.15, ohO[1] + 0.55, ohO[2] + 0.12], 'warn-lbl');
    const hLabel = addLabel(chainG, '—H', [hA[0] - 0.12, hA[1] - 0.42, hA[2]], 'warn-lbl');
    [oMesh, hMesh, hAMesh].forEach(function (m) { m.material.transparent = true; });
    junctions.push({
      cg: cg, oa: oa, ohO: ohO, ohH: ohH, hA: hA,
      oMesh: oMesh, hMesh: hMesh, hAMesh: hAMesh,
      ohBond: ohBond, oaBond: oaBond, esterBond: esterBond,
      ohLabel: ohLabel, hLabel: hLabel
    });
  }

  // 重复单元括号
  addLine(chainG, [[x0base - 0.42, -1.45, 0], [x0base - 0.42, 1.45, 0]], 0x475569, 0.8);
  addLine(chainG, [[x0base - 0.42, 1.45, 0], [x0base - 0.18, 1.45, 0]], 0x475569, 0.8);
  addLine(chainG, [[x0base - 0.42, -1.45, 0], [x0base - 0.18, -1.45, 0]], 0x475569, 0.8);
  addLine(chainG, [[x0base + 3.95, -1.45, 0], [x0base + 3.95, 1.45, 0]], 0x475569, 0.8);
  addLine(chainG, [[x0base + 3.95, 1.45, 0], [x0base + 3.70, 1.45, 0]], 0x475569, 0.8);
  addLine(chainG, [[x0base + 3.95, -1.45, 0], [x0base + 3.70, -1.45, 0]], 0x475569, 0.8);
  addLabel(chainG, 'n', [x0base - 0.78, -0.55, 0], 'orb-lbl');
  addLabel(chainG, '重复单元（括号内）：O—CH₂CH₂—O—CO—CO　端基/连接键在括号外', [x0base + 1.7, -1.60, 0], 'note-lbl');

  // 加聚对照（并排）
  addLabel(addG, '加聚（对照）：n CH₂=CH₂ → H—[CH₂—CH₂]ₙ—H　端基/连接键在括号外', [0.5, -2.65, 0], 'note-lbl');
  poletheneMini(addG, -3.15, 0x475569);
  addLabel(addG, '加聚：只加成，无小分子生成', [0.5, -4.15, 0], 'note-lbl');

  addLabel(g, 'n HOOC—COOH + n HO—CH₂CH₂—OH → H—[O—CH₂CH₂—O—CO—CO]ₙ—OH + (2n−1) H₂O', [0, 3.95, 0], 'note-lbl');
  addLabel(g, '缩聚：乙二酸 + 乙二醇 → 聚乙二酸乙二酯 + H₂O', [0, 3.15, 0], 'note-lbl');
  const stepLabel = addLabel(g, '', [0, 2.45, 0], 'warn-lbl');

  const lerp3 = function (a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };

  function updateJunction(J, j, vis, oa) {
    const show = vis && j < 0.995;
    const oaNow = oa || J.oa;
    // 醇羟基上的 —H 始终跟着（可能正在移动的）Oa
    const hA0 = [oaNow[0] - 0.34, oaNow[1] - 0.44, 0.36];
    J.oMesh.visible = show;
    J.hMesh.visible = show;
    J.hAMesh.visible = show;
    J.ohBond.visible = show && j < 0.72;
    J.oaBond.visible = show && j < 0.62;
    J.ohLabel.visible = show;
    J.hLabel.visible = show;
    J.hLabel.position.set(hA0[0] - 0.12, hA0[1] - 0.42, hA0[2]);
    if (!show) {
      const gAll = Math.max(0, Math.min(1, (j - 0.66) / 0.24));
      J.esterBond.visible = gAll > 0.01;
      if (J.esterBond.visible) {
        setDynBond(J.esterBond, J.cg, oaNow);
        J.esterBond.scale.y = Math.max(0.0001, J.esterBond.scale.y * gAll);
      }
      return;
    }
    const mergeAt = [(J.cg[0] + oaNow[0]) / 2 - 0.1, J.cg[1] + 1.05, 0.15];
    let oPos = J.ohO.slice(), hPos = J.ohH.slice(), hAPos = hA0.slice();
    let alpha = 1;
    if (j > 0.30) {
      const t = Math.min(1, (j - 0.30) / 0.42);
      oPos = lerp3(J.ohO, mergeAt, t);
      hPos = lerp3(J.ohH, [mergeAt[0] + 0.40, mergeAt[1] + 0.30, mergeAt[2] + 0.12], t);
      hAPos = lerp3(hA0, [mergeAt[0] + 0.08, mergeAt[1] - 0.40, mergeAt[2] + 0.26], t);
    }
    if (j > 0.62) {
      const t = (j - 0.62) / 0.38;
      const rise = t * 1.15;
      oPos = [oPos[0], oPos[1] + rise, oPos[2]];
      hPos = [hPos[0], hPos[1] + rise, hPos[2]];
      hAPos = [hAPos[0], hAPos[1] + rise, hAPos[2]];
      alpha = Math.max(0, 1 - t * 1.15);
    }
    J.oMesh.position.set(oPos[0], oPos[1], oPos[2]);
    J.hMesh.position.set(hPos[0], hPos[1], hPos[2]);
    J.hAMesh.position.set(hAPos[0], hAPos[1], hAPos[2]);
    setDynBond(J.ohBond, oPos, hPos);
    setDynBond(J.oaBond, oaNow, hAPos);
    J.oMesh.material.opacity = alpha;
    J.hMesh.material.opacity = alpha;
    J.hAMesh.material.opacity = alpha;
    // 反应前把要断的基团“加热”提示
    const heat = j < 0.32 ? 0.55 : Math.max(0, 0.55 * (1 - (j - 0.32) / 0.3));
    [J.oMesh, J.hMesh, J.hAMesh].forEach(function (m) {
      if (m.material.emissive) {
        m.material.emissive.setHex(0xf97316);
        m.material.emissiveIntensity = heat;
      }
    });
    J.ohLabel.element.style.opacity = String(Math.max(0, 1 - j / 0.35));
    J.hLabel.element.style.opacity = String(Math.max(0, 1 - j / 0.35));
    const gBond = Math.max(0, Math.min(1, (j - 0.66) / 0.24));
    J.esterBond.visible = gBond > 0.01;
    if (J.esterBond.visible) {
      setDynBond(J.esterBond, J.cg, oaNow);
      const full = J.esterBond.scale.y;
      J.esterBond.scale.y = Math.max(0.0001, full * gBond);
    }
  }

  const demo = {
    controls: [{ type: 'toggle', key: 'add', label: '加聚对照', value: true }],
    note: '播放时按三步进行：①乙二酸脱 —OH、乙二醇脱 —H（暖色高亮）；②两者结合成 H₂O 并脱去；③形成酯键、链段增长。加聚只加成、不脱小分子，可并排对照；结构为示意。',
    update: function (t, s) {
      const p = Math.min(1, (t % 15) / 10);
      setGroupVisible(addG, s.add !== false);
      const j0 = Math.max(0, Math.min(1, (p - 0.10) / 0.32));
      const j1 = Math.max(0, Math.min(1, (p - 0.50) / 0.32));
      const ease = function (x) { return x * x * (3 - 2 * x); };
      // 未缩合前，后一个重复单元停在右侧；缩合时靠近，体现“链增长”
      const off0 = (1 - ease(Math.min(1, j0 * 1.15))) * 0.95;
      const off1 = (1 - ease(Math.min(1, j1 * 1.15))) * 0.95;
      setGroupVisible(uGroups[0], true);
      setGroupVisible(uGroups[1], p > 0.04);
      setGroupVisible(uGroups[2], p > 0.44);
      uGroups[1].position.x = off0;
      uGroups[2].position.x = off0 + off1;
      const oa1 = [G[1].Oa[0] + off0, G[1].Oa[1], G[1].Oa[2]];
      const oa2 = [G[2].Oa[0] + off0 + off1, G[2].Oa[1], G[2].Oa[2]];
      updateJunction(junctions[0], j0, p > 0.04, oa1);
      updateJunction(junctions[1], j1, p > 0.44, oa2);
      const aj = p < 0.46 ? j0 : j1;
      stepLabel.element.textContent = (p < 0.08 || (p >= 0.46 && p < 0.5))
        ? '单体：乙二酸 HOOC—COOH + 乙二醇 HO—CH₂CH₂—OH'
        : (aj < 0.32
          ? '第 1 步：乙二酸脱 —OH、乙二醇羟基脱 —H（暖色高亮）'
          : (aj < 0.62
            ? '第 2 步：—OH 与 —H 结合成 H₂O 并脱去'
            : (aj < 0.95 ? '第 3 步：形成酯键（—COO—），链段增长' : '重复进行：每形成一个酯键就脱去 1 个 H₂O')));
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.18, 1), demo: demo });
}

function polymer() {
  const g = new THREE.Group();
  const N = 4;
  const unitLen = 2.0;
  const monoLen = 3.4;
  const chainX = [], monoX = [];
  for (let k = 0; k < N; k++) {
    chainX.push((k - (N - 1) / 2) * unitLen);
    monoX.push((k - (N - 1) / 2) * monoLen);
  }

  const units = [];
  for (let k = 0; k < N; k++) {
    const ug = new THREE.Group();
    ug.position.set(monoX[k], 0, 0);
    g.add(ug);
    const C1 = [0, 0, 0], C2 = [1.0, 0, 0];
    addAtom(ug, 'C', C1, { r: 0.28 });
    addAtom(ug, 'C', C2, { r: 0.28 });
    addBond(ug, C1, C2, { r: 0.075 });
    // π 键：与 σ 键平行的第二根，π 键打开后淡出
    const pi = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.055, 1.0, 12),
      mat(0xf59e0b, { roughness: 0.5, transparent: true, opacity: 0.95 })
    );
    pi.rotation.z = Math.PI / 2;
    pi.position.set(0.5, 0, 0.17);
    ug.add(pi);
    // 每个 C 上 2 个 H（H—C—C 约 120°）
    [[-0.325, 1], [-0.325, -1], [1.325, 1], [1.325, -1]].forEach(function (q, i) {
      const c = i < 2 ? C1 : C2;
      const h = [q[0], q[1] * 0.563, 0];
      addAtom(ug, 'H', h, { r: 0.16 });
      addBond(ug, c, h, { r: 0.045 });
    });
    units.push({ g: ug, pi: pi });
  }

  // 单体结合时新生成的 C—C σ 键（长度随单体靠近而变）
  const links = [];
  for (let k = 0; k < N - 1; k++) {
    const m = makeDynBond(g, 0.075, BOND_COLOR);
    m.material.transparent = true;
    links.push(m);
  }

  const leftX = chainX[0] - 0.55, rightX = chainX[N - 1] + 1.0 + 0.55;
  const bracket = [
    addLine(g, [[leftX, -0.95, 0], [leftX, 0.95, 0]], 0x475569, 0.8),
    addLine(g, [[leftX, 0.95, 0], [leftX + 0.22, 0.95, 0]], 0x475569, 0.8),
    addLine(g, [[leftX, -0.95, 0], [leftX + 0.22, -0.95, 0]], 0x475569, 0.8),
    addLine(g, [[rightX, -0.95, 0], [rightX, 0.95, 0]], 0x475569, 0.8),
    addLine(g, [[rightX, 0.95, 0], [rightX - 0.22, 0.95, 0]], 0x475569, 0.8),
    addLine(g, [[rightX, -0.95, 0], [rightX - 0.22, -0.95, 0]], 0x475569, 0.8)
  ];
  const nLabel = addLabel(g, 'n', [rightX + 0.32, -0.95, 0], 'orb-lbl');
  addLabel(g, '加聚：n CH₂=CH₂ → H—[CH₂—CH₂]ₙ—H（只加成，不脱小分子）', [0, 2.15, 0], 'note-lbl');
  addLabel(g, '链节 —CH₂—CH₂— 在括号内；端基/连接键在括号外（H—、—H）· 高分子是混合物', [0, -1.55, 0], 'note-lbl');
  const stepLabel = addLabel(g, '', [0, 1.55, 0], 'warn-lbl');
  const piLabel = addLabel(g, 'π 键', [0, 0.62, 0.3], 'orb-lbl');

  const demo = {
    controls: [],
    note: '播放时按三步进行：①单体 CH₂=CH₂（C=C 含 1 个 σ 键 + 1 个 π 键）；②π 键打开，C=C 变 C—C，单体相互靠近；③相邻碳之间形成新的 C—C σ 键，链段增长。加聚只加成、不脱小分子。',
    update: function (t, s) {
      const p = Math.min(1, (t % 15) / 10);
      const ease = function (x) { return x * x * (3 - 2 * x); };
      const xs = [];
      units.forEach(function (u, k) {
        const start = k === 0 ? 0.05 : (0.12 + 0.22 * (k - 1));
        const j = Math.max(0, Math.min(1, (p - start) / 0.24));
        const x = monoX[k] + (chainX[k] - monoX[k]) * ease(j);
        u.g.position.set(x, 0, 0);
        xs.push(x);
        u.pi.material.opacity = 0.95 * (1 - j);
        u.pi.visible = j < 0.97;
      });
      links.forEach(function (m, k) {
        const a = [xs[k] + 1.0, 0, 0];
        const b = [xs[k + 1], 0, 0];
        const d = b[0] - a[0];
        const vis = d > 0.02 && d < 2.1;
        m.visible = vis;
        if (!vis) return;
        setDynBond(m, a, b);
        m.material.opacity = Math.max(0, Math.min(1, (2.1 - d) / 1.0));
      });
      const fin = Math.max(0, Math.min(1, (p - 0.72) / 0.18));
      bracket.forEach(function (l) { l.material.opacity = 0.8 * fin; });
      nLabel.element.style.opacity = String(fin);
      piLabel.position.set(xs[0] + 0.5, 0.62, 0.3);
      piLabel.element.style.opacity = units[0].pi.visible ? '1' : '0';
      stepLabel.element.textContent = p < 0.10
        ? '单体：CH₂=CH₂，C=C 含 1 个 σ 键 + 1 个 π 键'
        : (p < 0.46 ? 'π 键打开（C=C → C—C），单体相互靠近'
          : (p < 0.9 ? '形成新的 C—C σ 键，链段增长' : '链段 H—[CH₂—CH₂]ₙ—H（端基在括号外，不脱小分子）'));
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.2, 1), demo: demo });
}

function protein() {
  const g = new THREE.Group();
  const pts = [
    [-3.4, -0.4, 0], [-2.5, 1.1, 0.5], [-1.4, 0.2, -0.4], [-0.3, 1.35, 0.3],
    [0.8, 0.1, -0.3], [1.9, 1.15, 0.45], [2.8, 0.1, -0.1], [3.5, -0.7, 0.2]
  ];
  const curve = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  const tubeGeo = new THREE.TubeGeometry(curve, 140, 0.16, 10, false);
  const tubeMesh = new THREE.Mesh(tubeGeo, mat(0x2f5bd3, { roughness: 0.35 }));
  g.add(tubeMesh);
  pts.forEach(function (p, i) {
    if (i % 2 === 0) addAtom(g, 'C', p, { r: 0.26, label: false });
  });
  addLabel(g, '多肽链（示意）', [0, 2.35, 0], 'note-lbl');
  addLabel(g, '肽键 —CO—NH— 连接氨基酸', [0, -1.75, 0], 'note-lbl');
  addLabel(g, '二级结构只作示意，不表示真实折叠', [0, 2.9, 0], 'note-lbl');
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.25, 1) });
}

function dna() {
  const g = new THREE.Group();
  const turns = 2.6;
  const steps = 140;
  const pts1 = [], pts2 = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps * Math.PI * 2 * turns;
    const y = -3.0 + i / steps * 6.0;
    pts1.push([Math.cos(t) * 1.25, y, Math.sin(t) * 1.25]);
    pts2.push([Math.cos(t + Math.PI) * 1.25, y, Math.sin(t + Math.PI) * 1.25]);
  }
  tube(g, pts1, 0.11, 0x2563eb, 1);
  tube(g, pts2, 0.11, 0x0f766e, 1);
  // 碱基对之间是氢键：用虚线横杠表示，不再用实线
  for (let i = 8; i < steps - 4; i += 8) {
    addDashedBond(g, pts1[i], pts2[i], 0x5b21b6, { dash: 0.13, gap: 0.07, opacity: 1 });
  }
  addLabel(g, 'DNA 双螺旋（示意）', [0, 3.55, 0], 'note-lbl');
  addLabel(g, '碱基配对 A—T、G—C', [0, -3.65, 0], 'note-lbl');
  addLabel(g, '氢键（虚线）：碱基对之间的横杠', [2.5, 2.35, 0], 'hb-lbl');
  addLabel(g, '糖—磷酸骨架（实线）', [-2.9, 2.85, 0], 'note-lbl');
  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0, 0.2, 1) });
}

/* ============================================================
   超分子选做：冠醚、杯酚（示意）
   ============================================================ */

function macrocycle(model) {
  const variant = model.args.variant;
  const g = new THREE.Group();
  let guest = null, guestLabel = null;
  const guestLines = [];
  let insideY = 0, outsideY = 0;

  if (variant === 'crown') {
    const R = 2.7, n = 18;
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI * 2 * i / n;
      const isO = i % 3 === 0;
      const p = [Math.cos(a) * R, 0, Math.sin(a) * R];
      pts.push(p);
      addAtom(g, isO ? 'O' : 'C', p, { r: isO ? 0.30 : 0.27, label: isO ? 'O' : false });
    }
    for (let i = 0; i < n; i++) addBond(g, pts[i], pts[(i + 1) % n], { r: 0.075 });
    guest = addAtom(g, 'K', [0, 0, 0], { r: 0.55, color: 0x8b5cf6, label: false });
    guestLabel = addLabel(g, 'K⁺', [0, 0.55, 0], 'atom-lbl');
    for (let i = 0; i < n; i += 3) {
      guestLines.push(addDashedBond(g, [0, 0, 0], pts[i], 0x7c5cff, { dash: 0.12, gap: 0.10, opacity: 0.65 }));
    }
    insideY = 0; outsideY = -2.6;
    addLabel(g, '18-冠醚-6（示意）', [0, 2.6, 0], 'note-lbl');
    addLabel(g, 'K⁺ 与 6 个 O 配位', [0, -2.6, 0], 'note-lbl');
  } else {
    // 杯[4]芳烃：4 个竖直苯环围成杯状，杯口朝上
    const topC = [];
    for (let k = 0; k < 4; k++) {
      const th = Math.PI / 2 * k;
      const radial = new THREE.Vector3(Math.cos(th), 0, Math.sin(th));
      const tangent = new THREE.Vector3(-Math.sin(th), 0, Math.cos(th));
      const center = radial.clone().multiplyScalar(2.5).add(new THREE.Vector3(0, 0.25, 0));
      const ring = [];
      for (let j = 0; j < 6; j++) {
        const a = Math.PI / 3 * j;
        const p = center.clone().add(tangent.clone().multiplyScalar(Math.cos(a) * 1.15)).add(new THREE.Vector3(0, Math.sin(a) * 1.15, 0));
        ring.push(p);
        addAtom(g, 'C', [p.x, p.y, p.z], { r: 0.25, label: false });
      }
      for (let j = 0; j < 6; j++) addBond(g, [ring[j].x, ring[j].y, ring[j].z], [ring[(j + 1) % 6].x, ring[(j + 1) % 6].y, ring[(j + 1) % 6].z], { r: 0.06 });
      const top = ring[1];
      topC.push(top);
      const oPos = top.clone().add(radial.clone().multiplyScalar(0.18)).add(new THREE.Vector3(0, 0.55, 0));
      addAtom(g, 'O', [oPos.x, oPos.y, oPos.z], { r: 0.28, label: 'O' });
      addBond(g, [top.x, top.y, top.z], [oPos.x, oPos.y, oPos.z], { r: 0.06 });
    }
    for (let k = 0; k < 4; k++) {
      const a = topC[k], b = topC[(k + 1) % 4];
      const mid = [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.25, (a.z + b.z) / 2];
      addAtom(g, 'C', mid, { r: 0.24, label: false });
      addBond(g, [a.x, a.y, a.z], mid, { r: 0.06 });
      addBond(g, [mid[0], mid[1], mid[2]], [b.x, b.y, b.z], { r: 0.06 });
    }
    guest = addAtom(g, 'Cs', [0, 1.0, 0], { r: 0.52, label: false });
    guestLabel = addLabel(g, 'Cs⁺', [0, 1.55, 0], 'atom-lbl');
    topC.forEach(function (p) {
      const oPos = p.clone().add(new THREE.Vector3(0, 0.55, 0));
      guestLines.push(addDashedBond(g, [0, 1.0, 0], [oPos.x, oPos.y, oPos.z], 0x7c5cff, { dash: 0.12, gap: 0.10, opacity: 0.55 }));
    });
    insideY = 1.0; outsideY = 3.4;
    addLabel(g, '杯酚（杯[4]芳烃，示意）', [0, 4.45, 0], 'note-lbl');
    addLabel(g, 'Cs⁺ 位于杯状空腔 · 酚羟基朝向杯口', [0, -2.7, 0], 'note-lbl');
  }

  const demo = {
    controls: [{ type: 'slider', key: 'guest', label: variant === 'crown' ? 'K⁺ 进入' : 'Cs⁺ 进入', min: 0, max: 1, step: 0.01, value: 1 }],
    note: '客离子进入/离开空腔只表示超分子识别概念；空腔尺寸、配位数不写精确值。',
    update: function (t, s) {
      const k = s.guest == null ? 1 : s.guest;
      const y = outsideY + (insideY - outsideY) * k;
      guest.position.y = y;
      guestLabel.position.set(0, y + 0.55, guestLabel.position.z);
      guestLines.forEach(function (l) { l.visible = k > 0.92; });
    }
  };

  centerGroup(g);
  return result(g, { viewDir: new THREE.Vector3(0.9, 0.55, 1.0), demo: demo });
}

/* ============================================================
   导出建模器表
   ============================================================ */
const BUILDERS = {
  atomShells: atomShells,
  ionNaCl: ionNaCl,
  covalent: covalent,
  colloid: colloid,
  hydration: hydration,
  organic: organic,
  galvanic: galvanic,
  electrolysis: electrolysis,
  corrosion: corrosion,
  orbitals: orbitals,
  hybrid: hybrid,
  sigmaPi: sigmaPi,
  vsepr: vsepr,
  cell: cell,
  graphite: graphite,
  sio2fragment: sio2fragment,
  sio2net: sio2net,
  c60: c60,
  c60fcc: c60fcc,
  metal: metal,
  ice: ice,
  complex: complex,
  hbond: hbond,
  polarity: polarity,
  chirality: chirality,
  polymer: polymer,
  polycondensation: polycondensation,
  protein: protein,
  dna: dna,
  macrocycle: macrocycle
};


</script>
<script>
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
