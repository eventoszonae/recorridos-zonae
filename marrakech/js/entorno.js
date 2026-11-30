// Entorno de Marrakech guiado por las fotos de dron (20-nov) y las fotos 40, 42, 56:
// - Sendero de los invitados: gravilla con losetas redondas y rectangulares, piedras grandes del lado de la carpa,
//   postes de guadua con guirnaldas de bombillos; llega a los escalones de madera del deck (cóctel).
// - Setos de bambú, lago con orilla de prado, vías y árboles de fondo.
// Ubicaciones y tamaños del exterior: ESTIMADOS desde las fotos (no hay plano del exterior).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { piedraGeo, materialPiedra, palmaGeo, luzDesdeAbajo } from './jardin.js';
import { crearGuadual, materialPalma } from './vegetacion.js';

const Y0 = -0.39;   // terreno (el piso de la carpa y el deck está a 0)
const merge = l => mergeGeometries(l.map(g => (g.index ? g.toNonIndexed() : g)));
function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
function texRuido(base, motas, n = 7000, rep = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) { g.fillStyle = motas[i % motas.length]; const r = Math.random() * 2.2; g.fillRect(Math.random() * 256, Math.random() * 256, r, r); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(rep, rep); return t;
}

export function crearEntorno(scene, E, renderer) {
  const r = rng(31), g = new THREE.Group(); g.userData.noCortar = true; const pisos = [], brillo = [];
  const S = E.sendero, L = S.x1 - S.x0, cx = (S.x0 + S.x1) / 2;
  // --- Sendero de gravilla
  const grav = texRuido('#d9cbae', ['rgba(150,130,100,.5)', 'rgba(250,244,230,.6)', 'rgba(120,105,85,.4)'], 9000, 1);
  grav.repeat.set(L / 2, S.ancho / 2);
  const sendero = new THREE.Mesh(new THREE.PlaneGeometry(L, S.ancho), new THREE.MeshStandardMaterial({ map: grav, roughness: 1 }));
  sendero.rotation.x = -Math.PI / 2; sendero.position.set(cx, Y0 + 0.012, -S.y); sendero.receiveShadow = true; g.add(sendero); pisos.push(sendero);
  // --- Losetas de concreto (redondas Ø 0,45 m y rectangulares 0,40 × 0,75 m [E]), en dos hileras alternadas (fotos 40 y 42)
  const mLos = new THREE.MeshStandardMaterial({ color: 0xcfcbc2, roughness: 0.9 });
  const red = E.losetas.filter(l => l.forma === 'redonda'), rec = E.losetas.filter(l => l.forma === 'rect');
  const gR = new THREE.CylinderGeometry(0.225, 0.225, 0.04, 20), gQ = new THREE.BoxGeometry(0.40, 0.04, 0.75);
  for (const [lista, geo] of [[red, gR], [rec, gQ]]) {
    const inst = new THREE.InstancedMesh(geo, mLos, lista.length), m = new THREE.Matrix4();
    lista.forEach((l, i) => { m.makeTranslation(l.pos[0], Y0 + 0.02, -l.pos[1]); inst.setMatrixAt(i, m); }); inst.receiveShadow = true; g.add(inst);
  }
  // --- Piedras grandes del lado de la carpa
  const mPie = materialPiedra();
  for (const p of E.piedras) { const m = new THREE.Mesh(piedraGeo(p.r, r), mPie); m.position.set(p.pos[0], Y0, -p.pos[1]); m.rotation.y = p.rot / 57.3; m.castShadow = m.receiveShadow = true; g.add(m); }
  // --- Postes de guadua (Ø ≈ 12 cm) con guirnaldas de bombillos tipo Edison a lo largo de cada lado
  const mGua = new THREE.MeshStandardMaterial({ color: 0xc8b48a, roughness: 0.7 });
  const nudos = [], postes = [];
  for (const [x, y, h] of E.postes) {
    const t = new THREE.CylinderGeometry(0.06, 0.065, h, 10); t.translate(x, Y0 + h / 2, -y); postes.push(t);
    for (let k = 0.45; k < h; k += 0.45) { const n = new THREE.TorusGeometry(0.063, 0.008, 4, 12); n.rotateX(Math.PI / 2); n.translate(x, Y0 + k, -y); nudos.push(n); }
  }
  const pm = new THREE.Mesh(merge([...postes, ...nudos]), mGua); pm.castShadow = true; g.add(pm);
  const cab = [], bombillos = [];
  for (const lado of [-1, 1]) {
    const fila = E.postes.filter(p => Math.sign(p[1] - S.y) === lado).sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < fila.length; i++) {
      const [x0, y0, h0] = fila[i - 1], [x1, y1, h1] = fila[i];
      let prev = null;
      for (let k = 0; k <= 12; k++) { const t = k / 12, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = Y0 + (h0 + (h1 - h0) * t) - 0.15 - Math.sin(Math.PI * t) * 0.55;
        const v = new THREE.Vector3(x, z, -y); if (prev) cab.push(prev.x, prev.y, prev.z, v.x, v.y, v.z); prev = v; if (k % 3 === 1) bombillos.push(x, z - 0.06, -y); }
    }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(cab, 3));
  g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x2b2b2b })));
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bombillos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const x2 = c.getContext('2d'); const gr = x2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,240,205,1)'); gr.addColorStop(0.3, 'rgba(255,200,120,.6)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, 64, 64);
  const halo = new THREE.Points(bg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.26, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.visible = false; halo.userData.sinAO = true; g.add(halo); brillo.push(halo);
  const bomb = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0xfff0d0, size: 0.08 }));
  // luz de las guirnaldas sobre el sendero (foto 56): manchas cálidas en el piso, solo de noche
  const cc = document.createElement('canvas'); cc.width = cc.height = 128; const x3 = cc.getContext('2d'); const g3 = x3.createRadialGradient(64, 64, 0, 64, 64, 64);
  g3.addColorStop(0, 'rgba(255,255,255,.9)'); g3.addColorStop(0.5, 'rgba(255,255,255,.35)'); g3.addColorStop(1, 'rgba(255,255,255,0)'); x3.fillStyle = g3; x3.fillRect(0, 0, 128, 128);
  const mCh = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cc), color: 0xffc07a, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let x = S.x0 + 1.5; x < S.x1; x += 2.2) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.6), mCh); m.rotation.x = -Math.PI / 2; m.position.set(x, Y0 + 0.05, -S.y); m.visible = false; m.userData.sinAO = true; g.add(m); brillo.push(m);
  } bomb.userData.sinAO = true; g.add(bomb);
  // --- Micro-LED bajo la pérgola del cóctel (foto de noche 16): hilos en catenaria bajo las varas + luz cálida sobre el deck
  if (E.pergola) {
    const pg2 = E.pergola, cab2 = [], pts2 = [];
    for (let y = pg2.y0 + 0.3; y < pg2.y1; y += 0.55) {
      let prev = null;
      for (let x = pg2.x0; x <= pg2.x1; x += 0.15) {
        const t = ((x - pg2.x0) % 3.9) / 3.9, z = pg2.z - 0.05 - Math.sin(Math.PI * t) * 0.18, v = new THREE.Vector3(x, z, -y);
        if (prev) cab2.push(prev.x, prev.y, prev.z, v.x, v.y, v.z); prev = v; pts2.push(x, z - 0.01, -y);
      }
    }
    const lg2 = new THREE.BufferGeometry(); lg2.setAttribute('position', new THREE.Float32BufferAttribute(cab2, 3));
    g.add(new THREE.LineSegments(lg2, new THREE.LineBasicMaterial({ color: 0xcfc8b8, transparent: true, opacity: 0.5 })));
    const pg3 = new THREE.BufferGeometry(); pg3.setAttribute('position', new THREE.Float32BufferAttribute(pts2, 3));
    const redondo = (() => { const d = document.createElement('canvas'); d.width = d.height = 32; const x = d.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 12, 0, 7); x.fill(); return new THREE.CanvasTexture(d); })();
    const dots = new THREE.Points(pg3, new THREE.PointsMaterial({ map: redondo, color: 0xffc766, size: 0.022, alphaTest: 0.5 }));   // micro-LED redondos y pequeños dots.userData.sinAO = true; g.add(dots);
    const glow = new THREE.Points(pg3, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.06, color: 0xffd08a, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.visible = false; glow.userData.sinAO = true; g.add(glow); brillo.push(glow);
    // iluminación pareja en TODO el cóctel (Zona E 23-nov): un velo de luz cálida sobre el deck + 3 luces suaves para el mobiliario
    if (E.deck_rect) {
      const [x0, x1, y0, y1] = E.deck_rect, cv = document.createElement('canvas'); cv.width = cv.height = 128; const k = cv.getContext('2d');
      const gx = k.createLinearGradient(0, 0, 128, 0); gx.addColorStop(0, 'rgba(255,255,255,0)'); gx.addColorStop(0.08, 'rgba(255,255,255,1)'); gx.addColorStop(0.92, 'rgba(255,255,255,1)'); gx.addColorStop(1, 'rgba(255,255,255,0)');
      k.fillStyle = gx; k.fillRect(0, 0, 128, 128); k.globalCompositeOperation = 'destination-in';
      const gy = k.createLinearGradient(0, 0, 0, 128); gy.addColorStop(0, 'rgba(0,0,0,0)'); gy.addColorStop(0.08, 'rgba(0,0,0,1)'); gy.addColorStop(0.92, 'rgba(0,0,0,1)'); gy.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = gy; k.fillRect(0, 0, 128, 128);
      const velo = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), color: 0xffb870, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      velo.rotation.x = -Math.PI / 2; velo.position.set((x0 + x1) / 2, 0.02, -(y0 + y1) / 2); velo.visible = false; velo.userData.sinAO = true; g.add(velo); brillo.push(velo);
      for (const [x, y] of [[(x0 + x1) / 2 - 7, (y0 + y1) / 2], [(x0 + x1) / 2 + 3, (y0 + y1) / 2 - 4], [(x0 + x1) / 2 + 3, (y0 + y1) / 2 + 4]]) {
        const l = new THREE.PointLight(0xffc98a, 6, 14, 1.4); l.position.set(x, 2.6, -y); l.visible = false; g.add(l); brillo.push(l);
      }
    }
  }
  // --- Escalones de madera del deck hacia el sendero (foto 40): 3 peldaños
  const es = E.escalones, mEsc = new THREE.MeshStandardMaterial({ color: 0xd9d1c2, roughness: 0.85 });
  const ancho = es.y1 - es.y0;
  for (let i = 0; i < es.n; i++) {
    const h = -Y0 * (es.n - i) / (es.n + 1);   // de arriba (junto al deck) hacia abajo
    const m = new THREE.Mesh(new THREE.BoxGeometry(es.huella, h, ancho), mEsc);
    m.position.set(es.x + es.huella * (i + 0.5), Y0 + h / 2, -(es.y0 + ancho / 2)); m.castShadow = m.receiveShadow = true; g.add(m); pisos.push(m);
  }
  // --- Setos de bambú (fotos de dron y 53): matas de bambú de ≈ 3–4 m, con culmos y hojas (mismo sistema de la guadua de Green House)
  let semilla = 40;
  const setos = new THREE.Group(); g.add(setos);
  for (const [x0, y0, x1, y1, h] of E.setos) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / 1.9);
    for (let i = 0; i <= n; i++) { const t = i / n;
      crearGuadual(setos, { pos: [x0 + (x1 - x0) * t + (r() - 0.5) * 0.7, y0 + (y1 - y0) * t + (r() - 0.5) * 0.7], culmos: 11, alto: h * (1.05 + r() * 0.3), radio: 0.6, abre: 0.3 }, Y0, semilla++); }
  }
  // los setos también tienen reflectores al pie (foto de noche 61): misma luz desde abajo que palmas y cactus
  setos.traverse(o => { if (o.isMesh) luzDesdeAbajo(o.material, 3.6, 0.2); });
  // --- Lago: agua oscura con reflejo del cielo, orilla de prado
  const sh = new THREE.Shape(E.lago.map(([x, y]) => new THREE.Vector2(x, y)));
  const agua = new THREE.Mesh(new THREE.ShapeGeometry(sh, 24), new THREE.MeshPhysicalMaterial({ color: 0x2f4a4e, roughness: 0.06, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.3 }));
  agua.rotation.x = -Math.PI / 2; agua.position.y = Y0 + 0.03; agua.receiveShadow = true; g.add(agua);
  // --- Vías (asfalto)
  const mVia = new THREE.MeshStandardMaterial({ color: 0x5c5d5f, roughness: 0.95 });
  for (const [a, b, c2, d] of E.vias) { const m = new THREE.Mesh(new THREE.PlaneGeometry(c2 - a, d - b), mVia); m.rotation.x = -Math.PI / 2; m.position.set((a + c2) / 2, Y0 + 0.01, -(b + d) / 2); m.receiveShadow = true; g.add(m); }
  // --- Eucaliptos alrededor del lago (fotos 14, 32, 23 y dron): tarjetas cruzadas con copa abierta y tronco claro
  const mEuc = new THREE.MeshStandardMaterial({ map: texEucaliptos(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9, envMapIntensity: 0.4 });
  const variantes = [[], [], []]; for (const t of E.arboles) variantes[Math.floor(r() * 3)].push(t);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  variantes.forEach((arr, v) => {
    if (!arr.length) return;
    const p1 = new THREE.PlaneGeometry(1, 1), p2 = new THREE.PlaneGeometry(1, 1); p2.rotateY(Math.PI / 2);
    const geo = mergeGeometries([p1, p2]); geo.translate(0, 0.5, 0);
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (v + uv.getX(i)) / 3);
    const inst = new THREE.InstancedMesh(geo, mEuc, arr.length);
    arr.forEach(([x, y, h], i) => { const w = h * (0.55 + r() * 0.2), k = 0.8 + r() * 0.35;
      m4.compose(new THREE.Vector3(x, Y0 - 0.2, -y), q.setFromEuler(new THREE.Euler(0, r() * Math.PI, 0)), new THREE.Vector3(w, h, w)); inst.setMatrixAt(i, m4); inst.setColorAt(i, col.setRGB(k * 0.95, k, k * 0.92)); });
    inst.userData.sinAO = true; g.add(inst);
  });
  // --- Palmas de la orilla (palma cola de zorro, fotos 14, 32 y ceremonia): tronco delgado y claro, corona abierta
  const mTr = luzDesdeAbajo(new THREE.MeshStandardMaterial({ color: 0xb3a892, roughness: 0.9 }), 7);
  for (const [x, y, h] of E.palmas_lago || []) { const [t, f] = palmaGeo(h, r, { grosor: 0.16, hojas: 12, largo: 2.6 });
    for (const [geo, mat] of [[t, mTr], [f, materialPalma()]]) { const m = new THREE.Mesh(geo, mat); m.position.set(x, Y0, -y); m.rotation.y = r() * 6.28; m.castShadow = true; g.add(m); } }
  scene.add(g);
  return { grupo: g, pisos, brillo };
}

/** Atlas de 3 eucaliptos (fondo): tronco claro que se abre en ramas, copa alta e irregular hecha de racimos de hojas finas. */
function texEucaliptos() {
  const W = 256, H = 512, c = document.createElement('canvas'); c.width = W * 3; c.height = H; const g = c.getContext('2d'); const r = rng(13);
  for (let v = 0; v < 3; v++) {
    g.save(); g.translate(v * W, 0); g.beginPath(); g.rect(0, 0, W, H); g.clip();
    const cx = W / 2 + (r() - 0.5) * 20, base = H - 4, copa = H * (0.42 + v * 0.06);
    const ramas = [];
    g.lineCap = 'round';
    const rama = (x, y, ang, L, w, nivel) => {
      const x2 = x + Math.cos(ang) * L, y2 = y - Math.sin(ang) * L;
      g.strokeStyle = nivel ? '#9a9283' : '#b9b2a2'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 12, (y + y2) / 2, x2, y2); g.stroke();
      if (nivel < 3) for (let k = 0; k < 2 + (nivel < 1 ? 1 : 0); k++) rama(x2, y2, ang + (r() - 0.5) * 1.1, L * (0.55 + r() * 0.2), w * 0.6, nivel + 1);
      else ramas.push([x2, y2]);
    };
    g.strokeStyle = '#c7c0ae'; g.lineWidth = 11; g.beginPath(); g.moveTo(cx, base); g.lineTo(cx + (r() - 0.5) * 10, copa); g.stroke();
    rama(cx, copa, Math.PI / 2 + (r() - 0.5) * 0.3, 70, 8, 0);
    // racimos de hojas en las puntas y a lo largo de la copa
    for (const [x, y] of ramas) for (let k = 0; k < 4; k++) {
      const ox = x + (r() - 0.5) * 30, oy = y + (r() - 0.3) * 30, R = 14 + r() * 18;
      for (let n = 0; n < 70; n++) { const a = r() * 6.28, d = Math.sqrt(r()) * R, px = ox + Math.cos(a) * d, py = oy + Math.sin(a) * d * 0.8;
        g.strokeStyle = `hsl(${95 + r() * 25},${22 + r() * 18}%,${16 + r() * 18 + (py < oy ? 8 : 0)}%)`; g.lineWidth = 1.3 + r();
        const la = 1.2 + (r() - 0.5) * 0.8; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(la) * (3 + r() * 4), py + Math.sin(la) * (4 + r() * 5)); g.stroke(); }
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
