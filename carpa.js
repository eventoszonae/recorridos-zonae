// Arquitectura de Marrakech: carpa, deck, pérgola y bloque de servicios.
// Geometría: modelo Rhino del levantamiento (exportado a GLB), agrupado por material y llevado a coordenadas locales
// (origen = primer mástil a nivel de piso; X a lo largo de la carpa; el deck queda hacia -Y del plano).
// Materiales: texturas recortadas de las fotos de la locación (piso, madera, varas) y colores medidos en las fotos.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
function tex(nombre, renderer) {
  const t = loader.load(`./tex/${nombre}.jpg`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
}
/** Textura de concreto (procedural, color medido en las fotos de WhatsApp del 19-nov). */
function concreto() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#8e8e8a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = 120 + Math.random() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v - 4},.08)`; const r = Math.random() * 3; g.fillRect(Math.random() * 512, Math.random() * 512, r, r); }
  for (let i = 0; i < 40; i++) { const v = 110 + Math.random() * 50 | 0; g.fillStyle = `rgba(${v},${v},${v},.05)`; g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 60, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** UV en metros por proyección de caja (la textura no se estira; `escala` = metros por repetición). */
export function uvMetros(geo, escala = 1, girar = false) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (az >= ax) { u = p.getX(i); v = p.getY(i); }
    else { u = p.getZ(i); v = p.getY(i); }
    if (girar) [u, v] = [v, u];
    uv[i * 2] = u / escala; uv[i * 2 + 1] = v / escala;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function materialesCarpa(renderer) {
  const S = (o) => new THREE.MeshStandardMaterial(o);
  const madera = tex('madera_piso', renderer), maderaDeck = tex('madera_deck', renderer), varas = tex('varas', renderer), lona = tex('lona', renderer);
  return {
    piso_madera:    [S({ map: madera, color: 0xffffff, roughness: 0.85 }), 0.38, true],    // tablas encaladas, atraviesan la carpa (fotos 30 y 57) [ancho de tabla ≈ 18 cm E]
    piso_concreto:  [S({ map: concreto(), color: 0xffffff, roughness: 0.9 }), 3.0],
    piso_conexion:  [S({ map: maderaDeck, color: 0xffffff, roughness: 0.88 }), 0.45, true],   // conexión carpa–deck: misma madera blanqueada del deck (fotos Anastasija-22 y 30)
    madera_deck:    [S({ map: maderaDeck, color: 0xffffff, roughness: 0.88 }), 0.45, true],
    lona:           [S({ map: lona, color: 0xffffff, roughness: 0.95, emissive: 0x000000 }), 4.0],   // lona blanca opaca (Zona E 19-nov)
    canaleta:       [S({ color: 0xe9e4da, roughness: 0.8 }), 1],
    mastil:         [S({ color: 0x5b3a25, roughness: 0.55 }), 1],
    marco:          [S({ color: 0x5c5347, roughness: 0.45, metalness: 0.5 }), 1],
    soporte:        [S({ color: 0xcdc8bf, roughness: 0.5, metalness: 0.4 }), 1],
    vidrio:         [new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.0, metalness: 0, transparent: true, opacity: 0.05, depthWrite: false, specularIntensity: 1, envMapIntensity: 1.6 }), 1],   // vidrio claro: casi invisible, solo reflejos
    eucalipto:      [S({ map: varas, color: 0xd8c4aa, roughness: 0.9 }), 1.2, true],
    varas:          [S({ map: varas, color: 0xcbb294, roughness: 0.95 }), 1.0, true],
    policarbonato:  [S({ color: 0x5a4636, roughness: 0.55, transparent: true, opacity: 0.88, depthWrite: false }), 1],   // teja traslúcida café sobre las varas (fotos de dron)
    muro_blanco:    [S({ color: 0xebe5da, roughness: 0.9 }), 1],
    piso_servicios: [S({ map: concreto(), color: 0xf6f3ee, roughness: 0.9 }), 3.0],
    techo_paja:     [S({ color: 0x8b7556, roughness: 1 }), 1],
  };
}

/** Carga la arquitectura (GLB ya agrupado por material) y le pone los materiales. */
export async function cargarCarpa(gltf, renderer) {
  const M = materialesCarpa(renderer);
  const root = gltf.scene;
  root.traverse(o => {
    if (!o.isMesh) return;
    const nombre = o.material?.name || o.name;
    const def = M[nombre]; if (!def) return;
    const [mat, escala, girar] = def;
    o.geometry.computeVertexNormals();
    if (mat.map) uvMetros(o.geometry, escala, girar);
    mat.name = nombre; o.material = mat;
    const transparente = mat.transparent;
    o.castShadow = !transparente && nombre !== 'piso_madera' && nombre !== 'piso_concreto'; o.receiveShadow = !transparente;
    if (nombre === 'lona') { o.castShadow = true; o.receiveShadow = true; }
    if (transparente) o.renderOrder = 2;
  });
  return { root, M };
}

/** Cortinas de tela cruda amarradas a la altura de 1,1 m en cada parante de la vidriera (fotos WhatsApp 19-nov). */
export function cortinas(scene, lista) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xf1ece0, roughness: 0.95, side: THREE.DoubleSide });
  // perfil: ancho arriba (2,4 m), se recoge en el amarre (1,1 m) y abre un poco hacia el piso
  const pts = [[0.10, 0.0], [0.16, 0.25], [0.10, 0.8], [0.05, 1.1], [0.08, 1.35], [0.22, 1.9], [0.42, 2.38]].map(([r, h]) => new THREE.Vector2(r, h));
  const geo = new THREE.LatheGeometry(pts, 14); geo.scale(1, 1, 0.32);   // aplanada contra el vidrio
  const inst = new THREE.InstancedMesh(geo, mat, lista.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  lista.forEach(([x, y, ang], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(ang) + Math.PI / 2);
    m.compose(new THREE.Vector3(x, 0, -y), q, new THREE.Vector3(1, 1, 1)); inst.setMatrixAt(i, m);
  });
  inst.castShadow = true; inst.receiveShadow = true; scene.add(inst); return inst;
}

/** Guirnaldas de micro-LED bajo la lona: hilos que bajan de cada mástil y catenarias de lado a lado (fotos 1.59.17, 30 y 57).
 *  De día se ven el cable y los bombillos apagados; de noche los bombillos brillan. Posiciones precalculadas bajo la lona. */
export function guirnaldas(scene, hilos) {
  const segs = [], pts = [];
  for (const h of hilos) for (let i = 0; i < h.length; i++) {
    const [x, y, z] = h[i]; pts.push(x, z - 0.012, -y);
    if (i) { const [a, b, c] = h[i - 1]; segs.push(a, c, -b, x, z, -y); }
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
  const cables = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xcfc8b8, transparent: true, opacity: 0.6 }));   // cable claro, como en las fotos
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,226,160,1)'); gr.addColorStop(0.2, 'rgba(255,196,110,.6)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const brillo = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(c), size: 0.12, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const d = document.createElement('canvas'); d.width = d.height = 32; const h2 = d.getContext('2d'); h2.fillStyle = '#fff'; h2.beginPath(); h2.arc(16, 16, 12, 0, 7); h2.fill();
  const apagados = new THREE.Points(pg, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(d), size: 0.022, color: 0xffc766, alphaTest: 0.5 }));
  for (const o of [cables, brillo, apagados]) { o.userData.sinAO = true; scene.add(o); }
  return { cables, brillo, apagados };
}

/** Terreno: prado y arena rastrillada alrededor de la carpa (fotos 53 y 61). Sendero de concreto de la entrada principal. */
export function terreno(scene, arenaPoly) {
  const pisosEntrada = [];
  const g = new THREE.Group();
  const cv = (base, n, a) => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${a()},.18)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; };
  const prado = cv('#6f8c46', 6000, () => Math.random() < .5 ? '40,70,20' : '150,175,90'); prado.repeat.set(160, 160);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: prado, roughness: 1 }));
  p.rotation.x = -Math.PI / 2; p.position.y = -0.40; p.receiveShadow = true; g.add(p);
  const arena = cv('#d8c9ab', 9000, () => Math.random() < .5 ? '150,130,100' : '245,235,215'); arena.repeat.set(14, 10);
  const sh = new THREE.Shape(arenaPoly.map(([x, y]) => new THREE.Vector2(x, y)));   // contorno de la arena según las fotos de dron [E]
  const a = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8), new THREE.MeshStandardMaterial({ map: arena, roughness: 1 }));
  a.rotation.x = -Math.PI / 2; a.position.y = -0.385; a.receiveShadow = true; g.add(a);
  // UV de la arena en metros
  uvMetros(a.geometry, 4);
  // Sendero de concreto de la entrada principal: llega al centro del costado largo opuesto al deck (foto 53) [ancho ≈ 3 m E]
  // Pasarela de concreto de la entrada principal (fotos de dron 1 y 3): sale de la acera de la vía, cruza la abertura del seto
  // y llega a la puerta de la carpa, donde se abre en "T" a lo largo de la fachada. Ancho ≈ 3 m, T ≈ 9 × 2 m [E desde el dron].
  const cc = document.createElement('canvas'); cc.width = 256; cc.height = 256; const k = cc.getContext('2d');
  k.fillStyle = '#c9c6be'; k.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6000; i++) { const v = 170 + Math.random() * 60 | 0; k.fillStyle = `rgba(${v},${v},${v - 6},.25)`; k.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5); }
  k.fillStyle = 'rgba(90,88,82,.55)'; k.fillRect(0, 0, 256, 3);   // junta cada 1,5 m
  const tc = new THREE.CanvasTexture(cc); tc.wrapS = tc.wrapT = THREE.RepeatWrapping; tc.colorSpace = THREE.SRGBColorSpace;
  const mConc = new THREE.MeshStandardMaterial({ map: tc, roughness: 0.85 });
  const losa = (x0, x1, y0, y1) => {   // losa de 8 cm sobre el terreno, UV en metros (junta cada 1,5 m)
    const geo = new THREE.BoxGeometry(x1 - x0, 0.08, y1 - y0); uvMetros(geo, 1.5);
    const m = new THREE.Mesh(geo, mConc); m.position.set((x0 + x1) / 2, -0.35, -(y0 + y1) / 2); m.receiveShadow = true; g.add(m); return m;
  };
  const s = losa(7.6, 10.6, 8.6, 21.0);           // pasarela
  const t = losa(4.6, 13.6, 8.6, 10.6);           // remate en T frente a la puerta
  const acera = losa(-40, 90, 20.2, 21.0);        // acera junto a la vía
  pisosEntrada.push(t, acera);
  scene.add(g); g.userData.noCortar = true; return { grupo: g, pisos: [p, a, s, ...pisosEntrada] };
}
