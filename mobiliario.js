// Mobiliario paramétrico de Marrakech (medidas de la ficha comercial de Zona E; forma según las fotos).
// Para que cargue rápido incluso con 200 sillas, cada TIPO se dibuja como "instancias" (una sola geometría repetida).
// Cada instancia conserva su ID (MK-SILLA-001…) para el hotspot y la ficha.
// Convención del plano: x, y en metros; z = altura. En Three: (x, z, -y). Frente de la silla hacia +Y del plano.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { uvMetros } from './carpa.js';
import { createFurniture, MAT as MAT_GH } from './furniture_gh.js';   // mismos modelos de Green House (mesas y sillas cocteleras: Zona E 19-nov)

const V = (x, y, z) => new THREE.Vector3(x, z, -y);
function box(w, d, h, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, z, -y); return g; }
function bar(p0, p1, r, seg = 6) {
  const a = V(...p0), b = V(...p1), d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r, r * 0.9, L, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
}
function barra4(p0, p1, s) {   // listón de sección cuadrada entre dos puntos
  const a = V(...p0), b = V(...p1), d = b.clone().sub(a), L = d.length();
  const g = new THREE.BoxGeometry(s, L, s);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
}
const merge = l => mergeGeometries(l.map(g => (g.index ? g.toNonIndexed() : g)));

export function crearMateriales(renderer) {
  const t = new THREE.TextureLoader().load('./tex/madera_mesa.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return {
    mesa:   new THREE.MeshStandardMaterial({ map: t, color: 0xffffff, roughness: 0.6 }),
    olmo:   new THREE.MeshStandardMaterial({ map: t, color: 0xffe2c4, roughness: 0.55 }),
    cojin:  new THREE.MeshStandardMaterial({ color: 0xe9e1cf, roughness: 0.95 }),
    malla:  new THREE.MeshStandardMaterial({ map: mallaTex(), color: 0x2a2a28, metalness: 0.6, roughness: 0.45, transparent: true, alphaTest: 0.4, side: THREE.DoubleSide }),
    hierro: new THREE.MeshStandardMaterial({ color: 0x262624, metalness: 0.6, roughness: 0.45 }),
    liston: new THREE.MeshStandardMaterial({ color: 0xe4ddcd, roughness: 0.9 }),
    rueda:  new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.6 }),
    tierra: new THREE.MeshStandardMaterial({ color: 0x3b2e22, roughness: 1 }),
    hoja:   new THREE.MeshStandardMaterial({ map: hojaTex(), color: 0xffffff, roughness: 0.7, alphaTest: 0.5, side: THREE.DoubleSide }),
    follaje: new THREE.MeshStandardMaterial({ map: ramaTex(), color: 0xffffff, roughness: 0.75, alphaTest: 0.45, side: THREE.DoubleSide }),
  };
}
function mallaTex() {   // malla metálica cuadrada del bar (foto 57): retícula de ≈ 10 cm
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.clearRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 4); g.fillRect(0, 0, 4, 64);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function ramaTex() {   // rama de ficus/eucalipto de hoja pequeña (fotos Anastasija-22 y Daniela-38: el follaje cubre la malla del bar)
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  for (let b = 0; b < 3; b++) {
    const x0 = 40 + b * 80, pts = []; g.strokeStyle = '#4c5a2a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 0);
    for (let y = 0; y <= 256; y += 16) { const x = x0 + Math.sin(y / 40 + b) * 14; g.lineTo(x, y); pts.push([x, y]); } g.stroke();
    for (const [x, y] of pts) for (const sg of [-1, 1]) for (let k = 0; k < 2; k++) {
      g.save(); g.translate(x, y + k * 8); g.rotate(sg * (0.6 + r() * 0.6) + Math.PI / 2); g.fillStyle = `hsl(${88 + r() * 20},${45 + r() * 15}%,${24 + r() * 16}%)`;
      g.beginPath(); g.ellipse(14, 0, 14, 6, 0, 0, 7); g.fill(); g.restore(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function hojaTex() {   // atlas de hojas: palma rapis (abanico) + filodendro (hoja lobulada) – fotos 9I9I y 1.59.44
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  g.translate(64, 120); for (let i = -4; i <= 4; i++) { g.save(); g.rotate(i * 0.2); g.fillStyle = i % 2 ? '#2f5a2a' : '#3b6b32';
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(8, -50, 0, -112); g.quadraticCurveTo(-8, -50, 0, 0); g.fill(); g.restore(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.translate(192, 64); g.fillStyle = '#2d5b2c';
  g.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? 26 : 54; g.lineTo(Math.cos(a) * r * 1.0, Math.sin(a) * r * 0.9); } g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- Tipos ----------
/** Otros módulos (p. ej. la suite) registran sus tipos aquí. */
export function registrarTipos(b) { Object.assign(BUILDERS, b); }
const BUILDERS = {
  /** 2,60 × 0,95 × 0,75 m · tablones, patas en A con travesaño (fotos 30 y 57) */
  mesa_rustica_10: M => mesa(M, 2.6),
  mesa_rustica_8:  M => mesa(M, 2.0),
  /** 84 × 44 × 40 cm · olmo, respaldo de barrotes, cojín crudo (foto UU) */
  silla_rayas(M) {
    const w = 0.42, d = 0.40, hs = 0.45, ht = 0.84, wood = [];
    wood.push(box(w, d, 0.035, 0, 0, hs - 0.018));
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) wood.push(bar([sx * (w / 2 - 0.04), sy * (d / 2 - 0.04), hs - 0.03], [sx * (w / 2 - 0.01), sy * (d / 2 - 0.005), 0], 0.017));
    wood.push(bar([-w / 2 + 0.03, 0, 0.16], [w / 2 - 0.03, 0, 0.16], 0.01));   // travesaño en H
    for (const sx of [-1, 1]) wood.push(bar([sx * (w / 2 - 0.03), -d / 2 + 0.03, 0.16], [sx * (w / 2 - 0.03), d / 2 - 0.03, 0.16], 0.01));
    // respaldo: 2 postes + 5 barrotes + cabecero curvo (hacia atrás = -Y)
    const yb = -d / 2 + 0.03, tilt = 0.06;
    for (const sx of [-1, 1]) wood.push(bar([sx * (w / 2 - 0.035), yb, hs], [sx * (w / 2 - 0.03), yb - tilt, ht], 0.015));
    for (let i = 0; i < 5; i++) { const x = -0.12 + i * 0.06; wood.push(bar([x, yb, hs], [x * 1.05, yb - tilt + 0.005, ht - 0.07], 0.007)); }
    const cab = new THREE.BoxGeometry(w, 0.075, 0.03); cab.translate(0, ht - 0.04, -(yb - tilt)); wood.push(cab);
    const coj = new THREE.BoxGeometry(w - 0.02, 0.045, d - 0.04); coj.translate(0, hs + 0.02, 0);
    return [[merge(wood), M.olmo, true], [coj, M.cojin]];
  },
  /** Bar redondo: Ø 4 m, barra de 0,50 m de fondo, alto 1,20 m. Cilindro de malla con cubierta de madera (foto 57) */
  bar_redondo(M) {
    const R = 2.0, r = 1.5, h = 1.2, out = [];
    const top = new THREE.RingGeometry(r - 0.05, R + 0.05, 72, 1); top.rotateX(-Math.PI / 2);
    const topE = new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.absarc(0, 0, R + 0.05, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(0, 0, r - 0.05, 0, Math.PI * 2, true); s.holes.push(hole); return s; })(), { depth: 0.05, bevelEnabled: false, curveSegments: 48 });
    topE.rotateX(-Math.PI / 2); topE.translate(0, h - 0.05, 0);
    const shelf = topE.clone(); shelf.translate(0, -0.5, 0);
    const wallO = new THREE.CylinderGeometry(R - 0.03, R - 0.03, h - 0.05, 72, 1, true); wallO.translate(0, (h - 0.05) / 2, 0);
    const wallI = new THREE.CylinderGeometry(r, r, h - 0.05, 60, 1, true); wallI.translate(0, (h - 0.05) / 2, 0);
    // UV de la malla: 10 cm por cuadro
    for (const g of [wallO, wallI]) { const uv = g.attributes.uv, rad = g === wallO ? R : r; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * rad / 0.1, uv.getY(i) * (h - 0.05) / 0.1); }
    const post = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; post.push(bar([Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), 0], [Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), h - 0.05], 0.012)); }
    const ring = new THREE.TorusGeometry(R - 0.03, 0.012, 6, 72); ring.rotateX(Math.PI / 2); ring.translate(0, 0.02, 0);
    uvMetros(topE, 1.0); uvMetros(shelf, 1.0);
    // falda de follaje que tapa la malla (así se monta en los eventos: Zona E 20-nov). Ramas colgando y algo abiertas hacia afuera.
    const fol = []; let sd = 9; const rr = () => ((sd = (sd * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 230; i++) {
      const a = rr() * Math.PI * 2, y = 0.05 + rr() * 1.0, w = 0.45 + rr() * 0.3, hh = 0.5 + rr() * 0.35;
      const g = new THREE.PlaneGeometry(w, hh); g.rotateX((rr() - 0.5) * 0.5); g.rotateZ((rr() - 0.5) * 0.8);
      g.translate(0, 0, R + 0.06 + rr() * 0.12); g.rotateY(-a + (rr() - 0.5) * 0.3); g.translate(0, y, 0); fol.push(g);
    }
    return [[topE, M.mesa], [shelf, M.mesa], [merge([wallO, wallI]), M.malla], [merge([...post, ring]), M.hierro]];   // Zona E 23-nov: sin follaje en el modelo (lo pone producción)
  },
  /** Matera de listones encalados con ruedas + palma rapis y filodendro [medidas E desde fotos] */
  matera_redonda(M) {
    const R = 0.475, h = 0.98, n = 26, lis = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, g = new THREE.BoxGeometry(0.105, h, 0.022); g.translate(0, h / 2 + 0.09, R); g.rotateY(a); lis.push(g); }
    const ruedas = []; for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; const g = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 12); g.rotateZ(Math.PI / 2); g.translate(Math.cos(a) * 0.3, 0.045, Math.sin(a) * 0.3); ruedas.push(g); }
    const tierra = new THREE.CircleGeometry(R - 0.01, 24); tierra.rotateX(-Math.PI / 2); tierra.translate(0, h + 0.03, 0);
    // follaje: hojas en abanico (atlas izquierdo) y lobuladas (atlas derecho), en copa de ≈ 1,1 m [E]
    const hojas = []; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    for (let i = 0; i < 70; i++) {
      const fan = i < 42, w = fan ? 0.42 : 0.32, hh = fan ? 0.42 : 0.26, g = new THREE.PlaneGeometry(w, hh);
      const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, uv.getX(k) * 0.5 + (fan ? 0 : 0.5));
      g.translate(0, hh / 2, 0); g.rotateX(-(fan ? 0.25 + rnd() * 0.9 : 0.9 + rnd() * 0.5));
      const ang = rnd() * Math.PI * 2, rr = fan ? 0.12 + rnd() * 0.35 : 0.25 + rnd() * 0.3; g.rotateY(ang);
      g.translate(Math.sin(ang) * rr * 0.4, h + 0.05 + (fan ? 0.25 + rnd() * 0.75 : rnd() * 0.25), Math.cos(ang) * rr * 0.4); hojas.push(g);
      if (fan) { const tallo = bar([0, 0, h + 0.03], [Math.sin(ang) * rr * 0.4, -Math.cos(ang) * rr * 0.4, h + 0.3 + rnd() * 0.6], 0.008, 4); hojas.length; lis.length; ruedas.push(tallo); }
    }
    return [[merge(lis), M.liston], [merge(ruedas), M.rueda], [tierra, M.tierra], [merge(hojas), M.hoja, false, true]];
  },
};
function mesa(M, L) {
  const W = 0.95, H = 0.75, t = 0.06, wood = [];
  wood.push(box(L, W, t, 0, 0, H - t / 2));                                         // tablero de tablones
  wood.push(box(L - 0.5, 0.06, 0.10, 0, W / 2 - 0.08, H - t - 0.05), box(L - 0.5, 0.06, 0.10, 0, -W / 2 + 0.08, H - t - 0.05));   // faldón
  for (const sx of [-1, 1]) {                                                         // patas en A (vistas de frente en la cabecera)
    const x = sx * (L / 2 - 0.28);
    wood.push(barra4([x, -0.36, 0], [x, -0.12, H - t], 0.085), barra4([x, 0.36, 0], [x, 0.12, H - t], 0.085));
    wood.push(box(0.08, 0.8, 0.08, x, 0, H - t - 0.05));                              // cabezal bajo el tablero
    wood.push(box(0.07, 0.62, 0.07, x, 0, 0.22));                                     // travesaño bajo
  }
  wood.push(box(L - 0.56, 0.07, 0.07, 0, 0, 0.22));                                   // travesaño largo
  const g = merge(wood); uvMetros(g, 0.85);   // 0,85 m por repetición ≈ 4 tablones de ≈ 21 cm (fotos)
  return [[g, M.mesa]];
}

/**
 * Dibuja todos los objetos del venue agrupados por tipo (instancias).
 * Devuelve { mallas, pick(hit) → datos del objeto }.
 */
export function crearMobiliario(scene, objetos, renderer) {
  const M = crearMateriales(renderer), porTipo = {}, mallas = [];
  for (const o of objetos) (porTipo[o.tipo] ||= []).push(o);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  // cocteleras: mismo modelo de Green House. Madera envejecida de Green House; hierro verde muy oscuro (fotos 42, 47 y 61)
  const tc = new THREE.TextureLoader().load('./tex/madera_coctel.jpg'); tc.wrapS = tc.wrapT = THREE.RepeatWrapping; tc.colorSpace = THREE.SRGBColorSpace; tc.repeat.set(1 / 0.7, 1 / 0.7);
  MAT_GH.maderaGris.map = tc; MAT_GH.maderaGris.color.setHex(0x6e5a4c); MAT_GH.maderaGris.needsUpdate = true; MAT_GH.negro.color.setHex(0x1d2a1e);
  const grupos = [];
  for (const [tipo, lista] of Object.entries(porTipo)) {
    const build = BUILDERS[tipo];
    if (!build) { for (const o of lista) { const g = createFurniture(o); if (g) { scene.add(g); grupos.push(g); } } continue; }
    for (const [geo, mat, uv, sinSombra] of build(M)) {
      if (uv) uvMetros(geo, 0.9);
      const inst = new THREE.InstancedMesh(geo, mat, lista.length);
      lista.forEach((o, i) => { q.setFromAxisAngle(up, THREE.MathUtils.degToRad(o.rot || 0)); m4.compose(new THREE.Vector3(o.pos[0], o.z || 0, -o.pos[1]), q, one); inst.setMatrixAt(i, m4); });
      inst.castShadow = !sinSombra; inst.receiveShadow = true; inst.userData.objetos = lista; inst.userData.tipo = tipo;
      if (sinSombra) inst.userData.sinAO = true;
      inst.computeBoundingSphere(); scene.add(inst); mallas.push(inst);
    }
  }
  /** Mueve un objeto (p. ej. el bar, del salón al cóctel) sin rehacer la escena. */
  function mover(id, pos) {
    for (const inst of mallas) { const i = inst.userData.objetos.findIndex(o => o.id === id); if (i < 0) continue;
      const o = inst.userData.objetos[i]; o.pos = pos; q.setFromAxisAngle(up, THREE.MathUtils.degToRad(o.rot || 0));
      m4.compose(new THREE.Vector3(pos[0], o.z || 0, -pos[1]), q, one); inst.setMatrixAt(i, m4); inst.instanceMatrix.needsUpdate = true; inst.computeBoundingSphere(); }
  }
  return { mover, mallas: [...mallas, ...grupos], materiales: M, datos: hit => {
    const o = hit.object.userData.objetos?.[hit.instanceId]; if (o) return { id: o.id, tipo: o.tipo, nota: o.nota };
    let g = hit.object; while (g && !g.userData.id) g = g.parent; return g ? { id: g.userData.id, tipo: g.userData.tipo } : null;
  } };
}
