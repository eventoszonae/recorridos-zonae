// Suite de la novia de Marrakech (fotos y 2 videos de Zona E, 30-nov).
// Geometría del cuarto: modelo Rhino (extremo del bloque de servicios del lado del deck):
//   sala ≈ 4,8 × 3,6 m (x -16,8…-12,0 · y -11,4…-7,8), baño ≈ 1,8 × 2,6 m al oeste, vano de 3 m al deck de la suite.
// Mobiliario y acabados: según las fotos. Todas las medidas del mobiliario son ESTIMADAS a partir de las fotos.
// Convención (igual que mobiliario.js): x, y del plano en metros, z = altura; en Three: (x, z, -y). Frente del objeto hacia +Y.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const V = (x, y, z) => new THREE.Vector3(x, z, -y);
const merge = l => mergeGeometries(l.map(g => (g.index ? g.toNonIndexed() : g)));
function box(w, d, h, x, y, z) { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, z, -y); return g; }
function bar(p0, p1, r, seg = 8) {
  const a = V(...p0), b = V(...p1), d = b.clone().sub(a), L = d.length();
  const g = new THREE.CylinderGeometry(r, r, L, seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return g;
}
function lathe(perfil, seg = 24) { return new THREE.LatheGeometry(perfil.map(([r, h]) => new THREE.Vector2(r, h)), seg); }
let ESPEJO_ACTIVO = false;
function rng(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }
function canvasTex(w, h, dibujar, rep = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; dibujar(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// ---------- Texturas ----------
/** Baldosa hidráulica azul petróleo y crema (fotos de la suite y del baño). Módulo ≈ 20 cm [E]. Dibujo recreado, no copiado píxel a píxel. */
function texBaldosa() {
  return canvasTex(512, 512, (g, W) => {
    const T = W / 2, azul = '#2c3644', crema = '#e8e0cd';
    g.fillStyle = azul; g.fillRect(0, 0, W, W);
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
      g.save(); g.translate(tx * T + T / 2, ty * T + T / 2); g.fillStyle = crema; g.strokeStyle = crema;
      // flor central de 8 pétalos
      for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); g.beginPath(); g.ellipse(0, -T * 0.13, T * 0.05, T * 0.12, 0, 0, 7); g.fill(); g.restore(); }
      g.beginPath(); g.arc(0, 0, T * 0.05, 0, 7); g.fillStyle = azul; g.fill(); g.fillStyle = crema;
      // volutas en "S" hacia los 4 lados (forman el entramado al repetir)
      g.lineWidth = T * 0.035;
      for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2);
        g.beginPath(); g.moveTo(-T * 0.22, -T * 0.5); g.bezierCurveTo(-T * 0.22, -T * 0.32, T * 0.22, -T * 0.36, T * 0.22, -T * 0.22); g.stroke();
        g.beginPath(); g.moveTo(T * 0.22, -T * 0.5); g.bezierCurveTo(T * 0.22, -T * 0.32, -T * 0.22, -T * 0.36, -T * 0.22, -T * 0.22); g.stroke();
        g.restore(); }
      // cuartos de flor en las esquinas (al juntar 4 baldosas forman la estrella)
      for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        g.save(); g.translate(cx * T / 2, cy * T / 2);
        for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4 + Math.PI / 8); g.beginPath(); g.ellipse(0, -T * 0.1, T * 0.035, T * 0.1, 0, 0, 7); g.fill(); g.restore(); }
        g.restore(); }
      g.restore();
    }
    // desgaste y junta
    const r = rng(3); for (let i = 0; i < 4000; i++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; g.fillRect(r() * W, r() * W, 2, 2); }
    g.strokeStyle = 'rgba(20,24,30,.5)'; g.lineWidth = 2; for (let k = 0; k <= 2; k++) { g.beginPath(); g.moveTo(k * T, 0); g.lineTo(k * T, W); g.moveTo(0, k * T); g.lineTo(W, k * T); g.stroke(); }
  });
}
function texFloral(fondo, flor, hoja) {   // tapicería floral (butaco y silla)
  return canvasTex(256, 256, (g, W) => { g.fillStyle = fondo; g.fillRect(0, 0, W, W); const r = rng(9);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * W, s = 8 + r() * 12;
      g.fillStyle = hoja; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x + (r() - .5) * 20, y + (r() - .5) * 20, s * .5, s * .2, r() * 3, 0, 7); g.fill(); }
      g.fillStyle = flor; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k) * s * .45, y + Math.sin(k) * s * .45, s * .35, s * .25, k, 0, 7); g.fill(); } } });
}
/** Respaldo curvo con espesor (cascarón), pegado al borde de atrás del asiento. */
function cascaron(rExt, esp, alto, abre, z0) {
  const sh = new THREE.Shape(), a0 = -abre / 2, a1 = abre / 2, n = 24;
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * rExt, Math.cos(a) * rExt); }
  for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; sh.lineTo(Math.sin(a) * (rExt - esp), Math.cos(a) * (rExt - esp)); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: alto, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 2, curveSegments: 6 });
  g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); g.translate(0, z0, 0);   // la forma queda en el plano horizontal; el arco hacia +z de Three (atrás)
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2.5, uv.getY(i) * 2.5);
  return g;
}
function texCorrugado() {   // cubierta metálica negra ondulada vista desde adentro
  return canvasTex(64, 64, (g, W) => { const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, '#151618'); gr.addColorStop(0.5, '#2b2d30'); gr.addColorStop(1, '#151618'); g.fillStyle = gr; g.fillRect(0, 0, W, W); });
}
function texEspejoAntiguo() {   // espejo envejecido por paños, con manchas doradas (fotos jj y 66)
  return canvasTex(256, 512, (g, W, H) => { g.fillStyle = '#d9d6cf'; g.fillRect(0, 0, W, H); const r = rng(21);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${150 + r() * 60},${120 + r() * 40},${60 + r() * 30},${.25 + r() * .4})`; g.beginPath(); g.ellipse(r() * W, r() * H, 3 + r() * 22, 2 + r() * 12, r() * 3, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(70,65,55,.8)'; g.lineWidth = 3; for (let x = 0; x <= 3; x++) { g.beginPath(); g.moveTo(x * W / 3, 0); g.lineTo(x * W / 3, H); g.stroke(); }
    for (let y = 0; y <= 4; y++) { g.beginPath(); g.moveTo(0, y * H / 4); g.lineTo(W, y * H / 4); g.stroke(); } }, false);
}
function texFleco() {   // flecos de macramé (lámparas colgantes)
  return canvasTex(128, 64, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#efe7d6'; g.fillRect(0, 0, W, 10);
    for (let x = 1; x < W; x += 3) { g.fillStyle = x % 2 ? '#e8dfcc' : '#f4eedf'; g.fillRect(x, 8, 2, H - 8 - (x * 7 % 9)); } });
}
function texHojaCaucho() {
  return canvasTex(64, 128, (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = '#16291b'; g.beginPath(); g.ellipse(W / 2, H / 2, W * .45, H * .47, 0, 0, 7); g.fill();
    g.strokeStyle = '#4b6a45'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2, 4); g.lineTo(W / 2, H - 4); g.stroke(); }, false);
}
function texAgave() {   // cuadros del baño: agave azul genérico (no es copia de la obra real)
  return canvasTex(128, 256, (g, W, H) => { g.fillStyle = '#f3f1ec'; g.fillRect(0, 0, W, H); const r = rng(5);
    for (let i = 0; i < 16; i++) { const a = -Math.PI / 2 + (r() - .5) * 2.2, L = H * (.35 + r() * .35); g.fillStyle = `hsl(${195 + r() * 20},${12 + r() * 12}%,${38 + r() * 25}%)`;
      g.save(); g.translate(W / 2 + (r() - .5) * 20, H); g.rotate(a + Math.PI / 2); g.beginPath(); g.moveTo(-7, 0); g.lineTo(0, -L); g.lineTo(7, 0); g.fill(); g.restore(); } }, false);
}

// ---------- Materiales ----------
export function materialesSuite(renderer) {
  const tl = new THREE.TextureLoader();
  const gris = tl.load('./tex/madera_coctel.jpg'); gris.wrapS = gris.wrapT = THREE.RepeatWrapping; gris.colorSpace = THREE.SRGBColorSpace;
  const S = o => new THREE.MeshStandardMaterial(o);
  const M = {
    blanqueada: S({ map: gris, color: 0xd8d2c8, roughness: 0.9 }),      // tocador: madera gris blanqueada
    roble: S({ color: 0xb58a5a, roughness: 0.6 }),                        // sofá, patas
    nogal: S({ color: 0x5b3a22, roughness: 0.45 }),                       // mueble del lavamanos, banco Luis
    lino: S({ color: 0xe7e0d3, roughness: 0.95 }),
    salvia: S({ color: 0x8e9381, roughness: 0.95 }),
    terracota: S({ color: 0xa8664a, roughness: 0.95 }),
    floralRosa: S({ map: (() => { const t = texFloral('#8f6a68', '#e2cfc6', '#6d5552'); t.repeat.set(3, 3); return t; })(), roughness: 0.95, side: THREE.DoubleSide }),
    floralOscuro: S({ map: (() => { const t = texFloral('#45464c', '#8d8c88', '#33343a'); t.repeat.set(3, 3); return t; })(), roughness: 0.95, side: THREE.DoubleSide }),   // gris oscuro con flores apagadas (foto m)
    tapizGris: S({ color: 0xb8afa2, roughness: 0.95 }),
    vidrioHumo: new THREE.MeshPhysicalMaterial({ color: 0x5d5a55, metalness: 0.4, roughness: 0.12, transparent: true, opacity: 0.85 }),
    bronce: S({ color: 0x3a3430, metalness: 0.7, roughness: 0.45 }),
    laton: S({ color: 0xa88b4c, metalness: 0.85, roughness: 0.35 }),
    ceramica: S({ color: 0xf4f3ef, roughness: 0.2 }),
    piedraGris: S({ color: 0xbdb7ab, roughness: 0.85 }),
    pantalla: S({ color: 0xf2ede2, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0 }),
    blanco: S({ color: 0xf1eee8, roughness: 0.6 }),
    negro: S({ color: 0x1b1b1c, roughness: 0.5, metalness: 0.3 }),
    oxido: S({ color: 0x6b3e22, roughness: 0.8, metalness: 0.3 }),
    tablasPuerta: S({ map: gris, color: 0xe7e2cf, roughness: 0.85 }),
    maceta: S({ map: canvasTex(64, 64, (g, W) => { g.fillStyle = '#3d4248'; g.fillRect(0, 0, W, W); g.fillStyle = '#5d636a'; for (let y = 0; y < W; y += 8) g.fillRect(0, y, W, 3); }), roughness: 0.55 }),   // gris con rayas horizontales (foto 66)
    hojaCaucho: S({ map: texHojaCaucho(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.35, envMapIntensity: 0.4 }),   // hoja verde muy oscura y brillante
    fleco: S({ map: texFleco(), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1, emissive: 0xffcf8a, emissiveIntensity: 0 }),
    agave: S({ map: texAgave(), roughness: 0.8 }),
    marcoPlata: S({ color: 0x8c8c88, metalness: 0.7, roughness: 0.4 }),
    // espejos: reflejan la suite (mapa de entorno tomado dentro de la suite al cargar y al cambiar de hora)
    espejo: S({ color: 0xd9dedd, metalness: 1, roughness: 0.03 }),   // leve tono gris-verdoso de espejo real
    espejoAntiguo: S({ map: texEspejoAntiguo(), color: 0xffffff, metalness: 0.9, roughness: 0.12 }),
  };
  return M;
}

// ---------- Tipos (se registran en mobiliario.js; cada uno tiene su ID y su ficha) ----------
export function buildersSuite(M) {
  return {
    /** Sofá de madera clara con cojín de lino y cojines salvia/terracota (fotos 66 y gg). ≈ 2,2 × 0,85 m [E] */
    suite_sofa() {
      const W = 2.2, D = 0.85, mad = [], tela = [], cojS = [], cojT = [];
      for (const sx of [-1, 1]) { mad.push(box(0.06, D, 0.62, sx * (W / 2 - 0.03), 0, 0.31)); mad.push(box(0.08, D - 0.1, 0.05, sx * (W / 2 - 0.03), 0, 0.64)); }
      mad.push(box(W, 0.06, 0.12, 0, D / 2 - 0.05, 0.22), box(W, 0.06, 0.6, 0, -D / 2 + 0.03, 0.4), box(W - 0.1, D - 0.1, 0.04, 0, 0, 0.2));
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) mad.push(box(0.05, 0.05, 0.2, sx * (W / 2 - 0.05), sy * (D / 2 - 0.05), 0.1));
      tela.push(box(W - 0.14, D - 0.12, 0.2, 0, 0.02, 0.32));
      for (let i = 0; i < 3; i++) tela.push(box((W - 0.2) / 3 - 0.02, 0.18, 0.42, -W / 3 + i * W / 3 + 0.02, -D / 2 + 0.16, 0.62));
      const coj = (x, y, z, w, h, ang, lista) => { const g = new THREE.BoxGeometry(w, h, 0.12); g.rotateX(-0.25); g.rotateY(ang); g.translate(x, z, -y); lista.push(g); };
      coj(-0.85, -0.17, 0.62, 0.42, 0.38, 0.1, cojS); coj(0.55, -0.17, 0.63, 0.42, 0.38, -0.1, cojS); coj(-0.15, -0.12, 0.6, 0.5, 0.36, 0, cojT);
      coj(0.9, -0.12, 0.6, 0.38, 0.34, -0.2, tela); coj(-0.45, -0.12, 0.6, 0.38, 0.34, 0.15, tela);
      return [[merge(mad), M.roble], [merge(tela), M.lino], [merge(cojS), M.salvia], [merge(cojT), M.terracota]];
    },
    /** Mesa de centro ovalada de vidrio ahumado con base de aros metálicos (fotos 66 y gg). ≈ 1,05 × 0,75 × 0,45 m [E] */
    suite_mesa_centro() {
      const top = new THREE.CylinderGeometry(0.5, 0.5, 0.012, 48); top.scale(1.05, 1, 0.75); top.translate(0, 0.45, 0);
      const aro = (z, r) => { const t = new THREE.TorusGeometry(r, 0.008, 6, 48); t.rotateX(Math.PI / 2); t.scale(1.05, 1, 0.75); t.translate(0, z, 0); return t; };
      const patas = []; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; patas.push(bar([Math.cos(a) * 0.45 * 1.05, Math.sin(a) * 0.45 * 0.75, 0.01], [Math.cos(a) * 0.47 * 1.05, Math.sin(a) * 0.47 * 0.75, 0.44], 0.007)); }
      return [[top, M.vidrioHumo], [merge([aro(0.44, 0.48), aro(0.01, 0.45), ...patas]), M.bronce]];
    },
    /** Tocador: banco de carpintero de madera gris blanqueada con cajones y entrepaño, lámpara de pie de piedra,
     *  espejo grande en el muro y dos estrellas de lámina (fotos m, 111_2). Banco ≈ 2,0 × 0,65 × 0,85 m [E] */
    suite_tocador() {
      const W = 2.0, D = 0.65, H = 0.85, mad = [];
      mad.push(box(W, D, 0.08, 0, 0, H - 0.04), box(W - 0.3, 0.04, 0.14, 0, D / 2 - 0.08, H - 0.15));
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) mad.push(box(0.1, 0.1, H - 0.08, sx * (W / 2 - 0.2), sy * (D / 2 - 0.08), (H - 0.08) / 2));
      mad.push(box(W - 0.35, D - 0.12, 0.04, 0, 0, 0.18));
      const tir = []; for (const sx of [-0.55, 0.55]) tir.push(bar([sx, D / 2 - 0.05, H - 0.15], [sx, D / 2 + 0.01, H - 0.15], 0.02));
      // lámpara: base de piedra tipo urna + pantalla blanca
      const base = lathe([[0, 0], [0.09, 0], [0.09, 0.03], [0.05, 0.06], [0.05, 0.12], [0.09, 0.2], [0.07, 0.3], [0.04, 0.36], [0.02, 0.45], [0, 0.45]]); base.translate(0.62, H, 0.05);
      const pant = new THREE.CylinderGeometry(0.17, 0.2, 0.28, 32, 1, true); pant.translate(0.62, H + 0.55, 0.05);
      // espejo de muro (sin marco) y estrellas (detrás del banco, contra el muro)
      const esp = new THREE.PlaneGeometry(1.6, 1.05); esp.rotateY(Math.PI); esp.translate(-0.1, 1.55, D / 2 + 0.05);
      const canto = new THREE.BoxGeometry(1.66, 1.09, 0.008); canto.translate(-0.1, 1.55, D / 2 + 0.058);
      const estrella = (cx, cz, R) => { const s = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? R * 0.42 : R, a = Math.PI / 2 + k * Math.PI / 5; s[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
        const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.02, bevelSegments: 1 }); g.translate(cx, cz, D / 2 + 0.02); return g; };
      return [[merge(mad), M.blanqueada, true], [merge(tir), M.bronce], [base, M.piedraGris], [pant, M.pantalla], [canto, M.bronce], [merge([estrella(-0.45, 2.45, 0.24), estrella(0.15, 2.3, 0.19)]), M.blanco]];
    },
    /** Butaco alto tapizado en tela floral rosa con tachas, patas de madera (fotos m, 111_2). Asiento ≈ 0,65 m [E] */
    suite_butaco() {
      const mad = [], tel = [];
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) mad.push(bar([sx * 0.17, sy * 0.17, 0.6], [sx * 0.21, sy * 0.21, 0], 0.018));
      for (const [a, b] of [[[-0.19, -0.19], [0.19, -0.19]], [[-0.19, 0.19], [0.19, 0.19]], [[-0.19, -0.19], [-0.19, 0.19]], [[0.19, -0.19], [0.19, 0.19]]]) mad.push(bar([...a, 0.25], [...b, 0.25], 0.012));
      tel.push(box(0.44, 0.42, 0.1, 0, 0, 0.66));
      const resp = cascaron(0.23, 0.04, 0.3, Math.PI * 0.95, 0.71);   // respaldo curvo envolvente, unido al asiento tel.push(resp);
      return [[merge(mad), M.roble], [merge(tel), M.floralRosa]];
    },
    /** Banco Luis XV pequeño tapizado gris (fotos 111_2 y gg). ≈ 0,5 × 0,4 × 0,47 m [E] */
    suite_banco() {
      const pat = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const p = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(sx * 0.2, sy * 0.15, 0.4), V(sx * 0.23, sy * 0.18, 0.25), V(sx * 0.19, sy * 0.14, 0.08), V(sx * 0.22, sy * 0.17, 0)]), 8, 0.02, 6); pat.push(p); }
      pat.push(box(0.5, 0.4, 0.06, 0, 0, 0.4));
      return [[merge(pat), M.nogal], [box(0.48, 0.38, 0.08, 0, 0, 0.47), M.tapizGris]];
    },
    /** Silla de respaldo curvo tapizada en floral oscuro (foto m, junto a la puerta de vidrio) [E] */
    suite_silla() {
      const mad = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) mad.push(bar([sx * 0.2, sy * 0.2, 0.42], [sx * 0.23, sy * 0.24, 0], 0.016));
      const asiento = box(0.48, 0.46, 0.08, 0, 0, 0.46);
      const resp = cascaron(0.25, 0.045, 0.36, Math.PI * 0.85, 0.5);
      return [[merge(mad), M.nogal], [merge([asiento, resp]), M.floralOscuro]];
    },
    /** Espejo antiguo por paños, apoyado contra el muro (fotos jj, 66). ≈ 1,0 × 1,9 m [E] */
    suite_espejo() {
      const g = new THREE.PlaneGeometry(1.0, 1.9); g.rotateY(Math.PI); g.translate(0, 0.95, 0); g.rotateX(0.09); g.translate(0, 0, -0.03);   // cara hacia el frente, apoyado hacia atrás
      const marco = new THREE.BoxGeometry(1.03, 1.93, 0.02); marco.translate(0, 0.965, 0.012); marco.rotateX(0.09); marco.translate(0, 0, -0.03);
      return [[g, M.espejoAntiguo], [marco, M.bronce]];
    },
    /** Caucho (Ficus elastica) en matera gris con rayas (foto 66). Altura ≈ 1,9 m [E] */
    suite_planta() {
      const pot = lathe([[0, 0], [0.19, 0], [0.25, 0.42], [0.26, 0.45], [0.22, 0.45], [0.22, 0.38], [0, 0.38]], 32);
      const r = rng(41), tallos = [], hojas = [];
      for (let t = 0; t < 3; t++) { let p = [(t - 1) * 0.05, (r() - .5) * 0.05, 0.38];
        for (let k = 0; k < 6; k++) { const q = [p[0] + (r() - .5) * 0.1, p[1] + (r() - .5) * 0.1, p[2] + 0.22 + r() * 0.06]; tallos.push(bar(p, q, 0.012 - k * 0.001, 5)); p = q;
          if (k < 1) continue;
          for (let n = 0; n < 2; n++) {   // hoja ovalada grande, inclinada y algo curvada
            const h = new THREE.PlaneGeometry(0.17, 0.3, 1, 3); const pa = h.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, -0.03 * (pa.getY(i) / 0.15) ** 2);
            h.translate(0, 0.17, 0); h.rotateX(-0.5 - r() * 0.7); h.rotateY(r() * 6.28); h.translate(p[0], p[2] - 0.04, -p[1]); hojas.push(h); } } }
      const g = merge(hojas); g.computeVertexNormals();
      return [[pot, M.maceta], [merge(tallos), M.nogal], [g, M.hojaCaucho, false, true]];
    },
    /** Dos lámparas colgantes de macramé con flecos (fotos 66 y gg), colgadas de la cubierta (≈ 3,45 m) */
    suite_macrame() {
      const cord = [], fl = [];
      for (const [dx, dy, z0, esc] of [[0, 0, 1.95, 1], [-0.35, 0.3, 2.15, 0.85]]) {
        cord.push(bar([dx, dy, z0 + 0.55 * esc], [dx, dy, 3.45], 0.025, 6));
        for (const [r, z, h] of [[0.16, 0.42, 0.2], [0.21, 0.24, 0.22], [0.26, 0.05, 0.24]]) { const c = new THREE.CylinderGeometry(r * esc, r * esc, h * esc, 24, 1, true); c.translate(dx, z0 + z * esc, -dy); fl.push(c); }
        for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; cord.push(bar([dx, dy, z0 + 0.55 * esc], [dx + Math.cos(a) * 0.15 * esc, dy + Math.sin(a) * 0.15 * esc, z0 + 0.5 * esc], 0.008, 4)); }
      }
      return [[merge(cord), M.lino], [merge(fl), M.fleco]];
    },
    /** Ventilador de techo negro con 3 aspas de madera (fotos gg y video) */
    suite_ventilador() {
      const m = [bar([0, 0, 3.0], [0, 0, 3.42], 0.015)], cuerpo = new THREE.SphereGeometry(0.1, 16, 10); cuerpo.scale(1, 0.6, 1); cuerpo.translate(0, 2.98, 0); m.push(cuerpo);
      const aspas = []; for (let k = 0; k < 3; k++) { const a = new THREE.BoxGeometry(0.62, 0.012, 0.11); a.translate(0.42, 2.98, 0); a.rotateY(k * Math.PI * 2 / 3); aspas.push(a); }
      return [[merge(m), M.negro], [merge(aspas), M.roble]];
    },
    /** Puerta del baño: tablas claras con marco de lámina oxidada y pletina con remaches (foto 111_3). ≈ 1,0 × 2,2 m [E], abierta */
    suite_puerta() {
      const tab = box(0.92, 0.04, 2.12, 0, 0, 1.08);
      const mar = [box(1.0, 0.05, 0.05, 0, 0, 2.17), box(1.0, 0.05, 0.05, 0, 0, 0.03), box(0.05, 0.05, 2.2, -0.48, 0, 1.1), box(0.05, 0.05, 2.2, 0.48, 0, 1.1)];
      const ple = [box(0.92, 0.055, 0.05, 0, 0, 1.12), box(0.03, 0.06, 0.5, -0.4, 0.03, 1.0)];
      return [[tab, M.tablasPuerta, true], [merge(mar), M.oxido], [merge(ple), M.negro]];
    },
    /** Baño completo (fotos 54, 57, 58): mueble antiguo de nogal con lavamanos de latón y espejo, sanitario, 2 cuadros de agave,
     *  dispensadores y celosía de la ventana. Posiciones relativas al centro del baño; estimadas desde las fotos. */
    suite_bano() {
      const out = [], nog = [], lat = [], cer = [], neg = [];
      // mueble del lavamanos contra el muro oeste (x local -0.85), frente hacia el este
      const mx = -0.6, my = 0.5;
      nog.push(box(0.5, 1.25, 0.06, mx, my, 0.8), box(0.44, 1.18, 0.2, mx + 0.01, my, 0.66));
      for (const sy of [-1, 1]) for (const sx of [-1, 1]) nog.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(mx + sx * 0.18, my + sy * 0.55, 0.56), V(mx + sx * 0.23, my + sy * 0.6, 0.3), V(mx + sx * 0.19, my + sy * 0.56, 0.08), V(mx + sx * 0.22, my + sy * 0.59, 0)]), 8, 0.025, 6));
      const tazon = lathe([[0, 0.83], [0.15, 0.84], [0.2, 0.9], [0.21, 0.95], [0.19, 0.95], [0.18, 0.91], [0.13, 0.87], [0, 0.86]], 32); tazon.translate(mx, 0, -my); lat.push(tazon);
      lat.push(bar([mx - 0.17, my, 0.83], [mx - 0.17, my, 1.12], 0.015), bar([mx - 0.17, my, 1.12], [mx - 0.05, my, 1.1], 0.012));
      // sanitario en la esquina suroeste, mirando al este
      const sx0 = -0.55, sy0 = -0.85;
      const taza = lathe([[0, 0], [0.17, 0], [0.19, 0.25], [0.2, 0.4], [0.17, 0.42], [0, 0.42]], 24); taza.scale(1.2, 1, 0.85); taza.translate(sx0 + 0.08, 0, -sy0); cer.push(taza);
      cer.push(box(0.2, 0.36, 0.38, sx0 - 0.17, sy0, 0.6), box(0.46, 0.36, 0.04, sx0 + 0.06, sy0, 0.44));
      // cuadros de agave en el muro oeste, sobre el sanitario
      for (const [cy] of [[-1.05], [-0.55]]) { const c = new THREE.PlaneGeometry(0.42, 0.78); c.rotateY(Math.PI / 2); c.translate(-0.81, 1.7, -cy); out.push([c, M.agave]);
        neg.push(box(0.03, 0.46, 0.82, -0.84, cy, 1.7)); }
      // dispensadores en el muro este (tabique)
      neg.push(box(0.1, 0.3, 0.36, 0.8, -0.2, 1.25), box(0.08, 0.12, 0.2, 0.8, 0.1, 1.25));
      // celosía de madera oscura en la ventana del muro sur
      const cel = []; for (let k = 0; k < 9; k++) cel.push(box(0.56, 0.04, 0.02, 0, -1.27, 1.15 + k * 0.105)); cel.push(box(0.6, 0.06, 1.0, 0, -1.3, 1.6));
      return [[merge(nog), M.nogal], [merge(lat), M.laton], [merge(cer), M.ceramica], [merge(neg), M.marcoPlata], [merge(cel), M.nogal], ...out];
    },
  };
}

/** Cerramiento y acabados del cuarto (no seleccionables): piso, cielo, puertas de vidrio, cortinas, luz. */
export function crearSuite(scene, renderer, M) {
  const g = new THREE.Group(); g.name = 'suite';
  // piso de baldosa hidráulica (sala + baño + paso)
  const tb = texBaldosa();
  const piso = (x0, x1, y0, y1) => { const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0); geo.rotateX(-Math.PI / 2);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (x1 - x0) / 0.4, uv.getY(i) * (y1 - y0) / 0.4);
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tb, roughness: 0.55 })); m.position.set((x0 + x1) / 2, 0.006, -(y0 + y1) / 2); m.receiveShadow = true; g.add(m); };
  piso(-16.75, -12.08, -11.38, -7.85); piso(-18.58, -16.85, -11.38, -7.85); piso(-16.85, -16.75, -8.8, -7.85);
  // cielo: cubierta metálica negra a dos aguas con vigas negras y claraboya (fotos gg y 111_2)
  const tc = texCorrugado(); tc.repeat.set(30, 1);
  const mTecho = new THREE.MeshStandardMaterial({ map: tc, roughness: 0.6, metalness: 0.3, side: THREE.DoubleSide });
  const x0 = -18.6, x1 = -12.0, y0 = -11.4, y1 = -7.8, zc = 3.42, zr = 3.68, xr = (x0 + x1) / 2;
  for (const [a, b] of [[x0, xr], [xr, x1]]) {
    const za = a === x0 ? zc : zr, zb = b === x1 ? zc : zr, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([a, za, -y0, b, zb, -y0, b, zb, -y1, a, za, -y1], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
    g.add(new THREE.Mesh(geo, mTecho));
  }
  const vig = []; for (const y of [-11.0, -9.6, -8.2]) { vig.push(bar([x0, y, zc - 0.08], [xr, y, zr - 0.08], 0.05, 4), bar([xr, y, zr - 0.08], [x1, y, zc - 0.08], 0.05, 4)); }
  vig.push(bar([xr, y0, zr - 0.08], [xr, y1, zr - 0.08], 0.06, 4));
  g.add(new THREE.Mesh(merge(vig), M.negro));
  const clara = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), new THREE.MeshBasicMaterial({ color: 0xfafaf6 }));
  clara.rotation.x = Math.PI / 2; clara.rotation.z = 0.0; clara.position.set(-14.2, 3.55, 9.9); g.add(clara);
  // puertas corredizas de vidrio con marco café oscuro en el vano de 3 m (video): una hoja corrida → paso al deck de la suite
  const mMarco = new THREE.MeshStandardMaterial({ color: 0x3a2a1f, roughness: 0.5, metalness: 0.3 });
  const mVid = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0, transparent: true, opacity: 0.06, depthWrite: false, envMapIntensity: 1.5 });
  const hoja = (xa, xb, yy) => { const w = xb - xa, cx = (xa + xb) / 2;
    const v = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, 2.03), mVid); v.position.set(cx, 1.055, -yy); v.renderOrder = 2; g.add(v);
    g.add(new THREE.Mesh(merge([box(w, 0.05, 0.05, cx, yy, 2.08), box(w, 0.05, 0.06, cx, yy, 0.03), box(0.05, 0.05, 2.11, xa + 0.025, yy, 1.055), box(0.05, 0.05, 2.11, xb - 0.025, yy, 1.055)]), mMarco)); };
  hoja(-15.6, -14.6, -11.47); hoja(-13.6, -12.62, -11.47); hoja(-14.62, -13.58, -11.41);   // la del medio queda corrida detrás de la derecha
  // cortinas de lino blanco con presillas, recogidas a los lados del paso (foto m)
  const mCort = new THREE.MeshStandardMaterial({ color: 0xf6f4ef, roughness: 1, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
  const cortina = (xa, xb) => { const n = Math.round((xb - xa) / 0.09), geo = new THREE.PlaneGeometry(xb - xa, 2.3, n, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 35) * 0.05); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mCort); m.position.set((xa + xb) / 2, 1.18, 11.22); m.castShadow = true; g.add(m); };
  cortina(-16.7, -15.0); cortina(-13.2, -12.1);
  g.add(new THREE.Mesh(bar([-16.75, -11.26, 2.38], [-12.05, -11.26, 2.38], 0.015), M.marcoPlata));
  // luz: relleno de día (cuarto cerrado bajo techo de paja) y luz cálida de lámparas de noche
  const luz = new THREE.PointLight(0xfff3e4, 0, 9, 1.5); luz.position.set(-14.4, 3.0, 9.6); g.add(luz);
  const luzBano = new THREE.PointLight(0xfff3e4, 0, 5, 1.5); luzBano.position.set(-17.7, 3.0, 10.1); g.add(luzBano);
  const lampara = new THREE.PointLight(0xffc98a, 0, 6, 1.6); lampara.position.set(-16.35, 1.4, 9.5); g.add(lampara);
  // espejo del tocador: reflejo real (se dibuja solo cuando el espejo está en pantalla). Centro según la posición del tocador en el plano.
  const movil = matchMedia('(pointer: coarse)').matches;
  const espejoReal = (w, h, x, y, z) => {
    const r = new Reflector(new THREE.PlaneGeometry(w, h), { color: 0xd4d8d6, textureWidth: Math.round(innerWidth * (movil ? 0.5 : 1)), textureHeight: Math.round(innerHeight * (movil ? 0.5 : 1)) });
    r.rotation.y = Math.PI / 2; r.position.set(x, z, -y);
    // el efecto de oclusión vuelve a dibujar la escena con otro material: si el espejo se actualiza en ese momento queda negro (pantalla de TV)
    // Protecciones: no dibujar el reflejo dentro de otro reflejo, ni para la cámara de reflejos, ni desde lejos;
    // si algo falla, se devuelve el dibujo a donde iba para no dañar la imagen principal.
    const dibujar = r.onBeforeRender, centro = new THREE.Vector3(x, z, -y);
    r.onBeforeRender = (rd, sc, cam) => {
      if (sc.overrideMaterial || ESPEJO_ACTIVO || cam.parent?.isCubeCamera || cam.position.distanceTo(centro) > 7) return;
      const previo = rd.getRenderTarget(); ESPEJO_ACTIVO = true;
      try { dibujar.call(r, rd, sc, cam); } catch (e) { console.warn('espejo', e); rd.setRenderTarget(previo); } finally { ESPEJO_ACTIVO = false; }
    };
    r.userData.sinAO = true; g.add(r); return r;
  };
  espejoReal(1.6, 1.05, -16.672, -10.0, 1.55);   // tocador (cara del tabique x = -16,686)
  espejoReal(1.4, 0.75, -18.53, -9.6, 1.6);      // baño, sobre el mueble del lavamanos
  scene.add(g);
  // espejos: reflejo de la suite tomado con una cámara cúbica (se actualiza al cargar y al cambiar de hora; costo bajo)
  const rt = new THREE.WebGLCubeRenderTarget(256); const cubo = new THREE.CubeCamera(0.05, 30, rt); cubo.position.set(-15.6, 1.55, 10.1); scene.add(cubo);   // delante del espejo del tocador: refleja la sala desde ahí
  M.espejo.envMap = rt.texture; M.espejoAntiguo.envMap = rt.texture; M.espejo.envMapIntensity = 1; M.espejoAntiguo.envMapIntensity = 0.85;
  function actualizarReflejo() {
    const esp = []; scene.traverse(o => { if (o.isReflector || o.material === M.espejo || o.material === M.espejoAntiguo) { esp.push(o); o.visible = false; } });
    cubo.update(renderer, scene); esp.forEach(o => (o.visible = true));
  }
  function setModo(m) {
    luz.intensity = m === 'noche' ? 1.2 : m === 'atardecer' ? 3 : 5; luzBano.intensity = m === 'noche' ? 1.5 : 2.5;
    lampara.intensity = m === 'dia' ? 0 : 4; M.pantalla.emissiveIntensity = m === 'dia' ? 0 : 0.9; M.fleco.emissiveIntensity = m === 'noche' ? 0.35 : 0;
    setTimeout(actualizarReflejo, 600); setTimeout(actualizarReflejo, 3000);   // otra vez cuando ya cargaron las texturas
  }
  return { grupo: g, setModo, actualizarReflejo };
}
