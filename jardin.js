// Jardín de arena alrededor de la carpa (fotos FFF, 42, 53, 56, 61): cactus columnares, opuntias (tunas),
// palmas fénix, piedras grandes y reflectores al piso. Especies y aspecto según las fotos; la ubicación de cada planta es ESTIMADA
// (no hay plano de paisajismo): se reparte en la arena dejando libres la carpa, el deck y el sendero de la entrada.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { materialPalma } from './vegetacion.js';

const merge = l => mergeGeometries(l.map(g => (g.index ? g.toNonIndexed() : g)));
const Y0 = -0.385;   // nivel de la arena (el piso de la carpa está a 0)
/** Luz indirecta desde el piso (reflectores en la arena, fotos de noche 47, 53 y 61): la planta se ilumina más abajo y se apaga hacia arriba.
 *  Un solo valor global (LUZ_PLANTAS.value) lo controla el modo Día/Atardecer/Noche. */
export const LUZ_PLANTAS = { value: 0 };
export function luzDesdeAbajo(mat, alto = 3, minimo = 0.25) {
  if (mat.userData.luzAbajo) return mat; mat.userData.luzAbajo = true;
  mat.onBeforeCompile = sh => {
    sh.uniforms.uLuz = LUZ_PLANTAS;
    sh.vertexShader = 'varying float vAlt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  #ifdef USE_INSTANCING\n  vAlt = (instanceMatrix * vec4(position, 1.0)).y;\n  #else\n  vAlt = position.y;\n  #endif');
    sh.fragmentShader = 'uniform float uLuz;\nvarying float vAlt;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\n  totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.55) * uLuz * (${minimo.toFixed(2)} + ${(1 - minimo).toFixed(2)} * (1.0 - smoothstep(0.0, ${alto.toFixed(1)}, vAlt)));`);
  };
  mat.customProgramCacheKey = () => 'luzAbajo' + alto + minimo; return mat;
}
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }

/** Tallo de cactus con costillas (8 aristas), redondeado arriba. */
function tallo(r, h) {
  const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; const k = Math.min(1, Math.max(0, (t - 0.85) / 0.15)); pts.push(new THREE.Vector2(r * (t < 0.85 ? 1 : Math.sqrt(Math.max(0, 1 - k * k)) * 0.95 + 0.05), t * h)); }   // Math.max: evita NaN en la punta (redondeo de t = 1)
  const g = new THREE.LatheGeometry(pts, 16);
  const p = g.attributes.position;   // costillas: radio ondulado
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.09 * Math.cos(a * 8); p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals(); return g;
}
function cactus({ h, brazos, rot }, r) {
  const R = 0.11 + r() * 0.04, parts = [tallo(R, h)];
  for (let b = 0; b < brazos; b++) {   // brazos en "U" (foto FFF)
    const a = rot / 57.3 + b * 2.1, y0 = h * (0.3 + r() * 0.3), hb = h * (0.35 + r() * 0.3), d = R * 2.3;
        const brazo = tallo(R * 0.8, hb); brazo.translate(0, y0, d / 2);
    const lado = new THREE.CylinderGeometry(R * 0.8, R * 0.8, d / 2, 10); lado.rotateX(Math.PI / 2); lado.translate(0, y0, d / 4);
    for (const g of [brazo, lado]) { g.rotateY(a); parts.push(g); }
  }
  return merge(parts);
}
function opuntia(r) {   // tuna: paletas ovaladas encadenadas
  const parts = [];
  const pad = (x, y, z, ry, rz, s) => { const g = new THREE.SphereGeometry(0.16 * s, 10, 8); g.scale(1, 1.35, 0.22); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); parts.push(g); };
  for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = 0.15 + r() * 0.35; pad(Math.cos(a) * d, 0.18 + r() * 0.15, Math.sin(a) * d, r() * 6.28, (r() - 0.5) * 0.8, 1);
    if (r() < 0.7) pad(Math.cos(a) * (d + 0.08), 0.5 + r() * 0.2, Math.sin(a) * (d + 0.08), r() * 6.28, (r() - 0.5) * 1.2, 0.85); }
  return merge(parts);
}
/** Piedra de río/arenisca (fotos 53, 56 y 42): canto redondeado, aplanado, con deformación SUAVE y continua.
 *  (La versión anterior movía cada vértice al azar y por separado → caras rotas, parecía papel arrugado.) */
export function piedraGeo(rad, r) {
  let g = new THREE.IcosahedronGeometry(1, 4); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
  const p = g.attributes.position, f = [r() * 6, r() * 6, r() * 6], sx = 1.15 + r() * 0.35, sy = 0.55 + r() * 0.2, sz = 0.85 + r() * 0.25;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const n = 1 + 0.10 * Math.sin(x * 2.1 + f[0]) * Math.cos(z * 1.7 + f[1]) + 0.06 * Math.sin(y * 3.3 + f[2]) + 0.03 * Math.sin((x + z) * 5.1 + f[0]);
    const yy = y < -0.25 ? -0.25 - (y + 0.25) * 0.15 : y;            // base plana: asienta en la arena
    p.setXYZ(i, x * n * rad * sx, (yy * n + 0.25) * rad * sy, z * n * rad * sz);
  }
  g.computeVertexNormals();
  const uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) * 1.6 + p.getZ(i) * 0.7; uv[i * 2 + 1] = p.getY(i) * 1.6 + p.getZ(i) * 0.4; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
let MAT_PIEDRA = null;
/** Textura de arenisca beige con vetas y poros (color medido en las fotos 53 y 56). */
export function materialPiedra() {
  if (MAT_PIEDRA) return MAT_PIEDRA;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = rng(77);
  g.fillStyle = '#cdb99c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${150 + r() * 70},${125 + r() * 60},${95 + r() * 50},.18)`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 20 + r() * 60, 6 + r() * 20, r() * 3, 0, 7); g.fill(); }
  for (let i = 0; i < 5000; i++) { const v = r(); g.fillStyle = v < .5 ? 'rgba(110,90,65,.35)' : 'rgba(245,235,215,.4)'; g.fillRect(r() * 256, r() * 256, 1 + r() * 1.5, 1 + r() * 1.5); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  MAT_PIEDRA = new THREE.MeshStandardMaterial({ map: t, roughness: 0.92, envMapIntensity: 0.5 }); return MAT_PIEDRA;
}
/** Palma fénix (fotos FFF, 53 y dron): tronco grueso con escamas y corona densa de hojas pinnadas (misma hoja de Green House). */
function frond(len) {
  const seg = 12, pos = [], idx = [], uvs = [], w = 0.95;
  for (let i = 0; i <= seg; i++) { const t = i / seg, x = t * len, y = Math.sin(t * Math.PI * 0.55) * len * 0.35 - t * t * len * 0.55;
    pos.push(x, y, -w / 2, x, y + w * 0.12, w / 2); uvs.push(t, 0, t, 1); if (i < seg) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function palmaGeo(h, r, { grosor = 0.3, hojas = 26, largo = 2.2 } = {}) {
  const tronco = new THREE.CylinderGeometry(grosor * 0.85, grosor, h, 12, Math.max(2, Math.round(h * 4)));
  const p = tronco.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.06 * Math.sin(p.getY(i) * 22); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  tronco.computeVertexNormals(); tronco.translate(0, h / 2, 0);
  const l = [];
  for (let i = 0; i < hojas; i++) { const f = frond(largo * (0.75 + r() * 0.45)); f.rotateZ(-0.35 + r() * 0.85); f.rotateY(i / hojas * Math.PI * 2 + r() * 0.3); f.translate(0, h, 0); l.push(f); }
  return [tronco, mergeGeometries(l)];
}
function texFronda() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  g.strokeStyle = '#5f6a2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 256); g.lineTo(32, 0); g.stroke();
  for (let y = 250; y > 6; y -= 6) { const w = 30 * (0.35 + 0.65 * Math.sin(Math.PI * y / 256)); g.strokeStyle = y % 12 ? '#4f7a2c' : '#6b8f36'; g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(32, y); g.lineTo(32 - w, y - 10); g.moveTo(32, y); g.lineTo(32 + w, y - 10); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function crearJardin(scene, J) {
  const r = rng(23), grupo = new THREE.Group(); grupo.userData.noCortar = true;
  const mCactus = new THREE.MeshStandardMaterial({ color: 0x55734a, roughness: 0.7, envMapIntensity: 0.5 });
  const mTuna = new THREE.MeshStandardMaterial({ color: 0x6f8d55, roughness: 0.7 });
  const mPiedra = materialPiedra();
  const mTronco = new THREE.MeshStandardMaterial({ color: 0x8a755c, roughness: 1 });
  const mFronda = materialPalma();
  const add = (geo, mat, [x, y], rot = 0, sombra = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, Y0, -y); m.rotation.y = rot / 57.3; m.castShadow = sombra; m.receiveShadow = true; grupo.add(m); return m; };
  luzDesdeAbajo(mCactus, 3.2); luzDesdeAbajo(mTuna, 1.2, 0.5); luzDesdeAbajo(mTronco, 3); luzDesdeAbajo(mFronda, 8, 0.45);
  for (const c of J.cactus) add(cactus(c, r), mCactus, c.pos, c.rot);
  for (const o of J.opuntias) add(opuntia(r), mTuna, o.pos, o.rot);
  for (const p of J.piedras) add(piedraGeo(p.r, r), mPiedra, p.pos, p.rot);
  for (const p of J.palmas) { const [t, f] = palmaGeo(p.h, r); add(t, mTronco, p.pos, p.rot); const fr = add(f, mFronda, p.pos, p.rot); fr.userData.sinAO = true; }
  // reflectores al piso (caja negra + lente): de noche encienden un charco de luz cálida
  const caja = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.5, metalness: 0.4 });
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tCharco = new THREE.CanvasTexture(c), luces = [];
  for (const [x, y] of J.reflectores) {
    add(new THREE.BoxGeometry(0.12, 0.1, 0.12).translate(0, 0.05, 0), caja, [x, y]);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: tCharco, color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x - 0.3, Y0 + 0.02, -(y + 0.25)); m.visible = false; m.userData.sinAO = true; grupo.add(m); luces.push(m);
  }
  scene.add(grupo);
  return { grupo, reflectores: luces };
}
