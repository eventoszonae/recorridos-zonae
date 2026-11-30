// Día · Atardecer · Noche para Marrakech.
// Referencias: fotos profesionales de noche (30, 47, 53, 57, 61): micro-LED cálidos en toda la lona, reflectores en los mástiles
// apuntando a la lona, la carpa brilla desde adentro. Intensidades y colores: ESTIMADOS a partir de las fotos.
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { LUZ_PLANTAS } from './jardin.js';

const MODOS = {
  dia:       { cielo: { elev: 52, turbidity: 3, rayleigh: 1.6, mie: 0.004 }, sol: [0xfff1dc, 3.4], hemi: 0.3, env: 0.55, exp: 0.7, led: 0,    lona: 0,    uplight: 0, relleno: 1.3 },   // valores de Green House (aprobados), cielo más azul
  atardecer: { cielo: { elev: 4, turbidity: 9, rayleigh: 2.8, mie: 0.008 },  sol: [0xffa45c, 1.7], hemi: 0.2,  env: 0.3,  exp: 0.95, led: 0.6,  lona: 0.18, uplight: 0.6, relleno: 1.2 },
  noche:     { cielo: { elev: -8, turbidity: 2, rayleigh: 0.5, mie: 0.002 }, sol: [0xffd8a8, 0.15], hemi: 0.2, env: 0.06, exp: 1.0, led: 1.0,  lona: 0.2, uplight: 1.0, relleno: 0 },
};

export function crearCielo(scene, renderer, sun) {
  const sky = new Sky(); sky.scale.setScalar(900); sky.userData.noCortar = true; scene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer); let rt = null;
  const azim = THREE.MathUtils.degToRad(-140);   // orientación ilustrativa: falta el norte real
  return { sky, set({ elev, turbidity, rayleigh, mie }) {
    const u = sky.material.uniforms; u.turbidity.value = turbidity; u.rayleigh.value = rayleigh; u.mieCoefficient.value = mie; u.mieDirectionalG.value = 0.8;
    const dir = new THREE.Vector3().setFromSphericalCoords(1, Math.PI / 2 - THREE.MathUtils.degToRad(elev), azim);
    u.sunPosition.value.copy(dir); sun.position.copy(dir).multiplyScalar(45).add(new THREE.Vector3(9, 0, 0)); sun.target.position.set(9, 0, -4);
    const env = new THREE.Scene(); env.add(sky.clone()); rt?.dispose(); rt = pmrem.fromScene(env); scene.environment = rt.texture;
  } };
}

export function crearAmbiente({ scene, renderer, sun, hemi, cielo, lona, leds, mastiles, reflectores = [], pergola = [], alCambiar = () => {} }) {
  const movil = matchMedia('(pointer: coarse)').matches, luces = [];
  // reflectores en cada mástil a ≈ 3 m, hacia la lona (foto 57)
  for (const [x, y, h] of mastiles) {
    const s = new THREE.SpotLight(0xffe7c4, 0, 14, 0.9, 0.7, 1.2); s.castShadow = false; s.position.set(x, 3.0, -y); s.target.position.set(x, h, -y - 0.01);
    s.userData.max = movil ? 0 : 10; scene.add(s, s.target); luces.push(s);   // reflectores suaves (antes quemaban la lona en blanco)
  }
  // luz cálida difusa de los micro-LED sobre las mesas (sin sombra)
  for (const x of [-4.5, 3, 9.1, 15, 22.5]) for (const y of [-4.5, 4.5]) { const p = new THREE.PointLight(0xffc98a, 0, 13, 1.6); p.position.set(x, 4.2, -y); p.userData.max = 9; p.userData.relleno = true; scene.add(p); luces.push(p); }
  let modo = 'dia';
  function set(m) {
    const c = MODOS[m]; modo = m;
    cielo.set(c.cielo); sun.color.setHex(c.sol[0]); sun.intensity = c.sol[1];
    hemi.intensity = c.hemi; scene.environmentIntensity = c.env; renderer.toneMappingExposure = c.exp;
    for (const l of luces) {
      l.intensity = l.userData.max * c.uplight;
      // de día la lona blanca deja pasar luz difusa: relleno neutro bajo la carpa [E, según las fotos de día]
      if (l.userData.relleno) { if (c.relleno) { l.color.setHex(0xfff6ea); l.intensity = c.relleno + l.userData.max * c.uplight * 0.3; } else l.color.setHex(0xffc98a); }
    }
    // los micro-LED de la carpa se ven encendidos también de día (fotos Mkech-03 y Daniela-38)
    leds.brillo.visible = true; leds.brillo.material.opacity = c.led ? 0.55 + 0.45 * c.led : 0.5; leds.brillo.material.size = c.led ? 0.045 : 0.03;   // micro-LED: puntos pequeños
    leds.apagados.material.color.setHex(0xffc766); leds.cables.material.opacity = c.led ? 0.3 : 0.6;
    for (const r of reflectores) r.visible = c.led > 0;
    // de noche los micro-LED iluminan por debajo las varas y vigas de la pérgola (foto de noche 16): resplandor cálido en el material
    for (const [i, pm] of pergola.entries()) {   // el resplandor sigue la textura de la madera (no la pinta plana)
      if (pm.map && pm.emissiveMap !== pm.map) { pm.emissiveMap = pm.map; pm.needsUpdate = true; }
      pm.emissive.setHex(0xffc890); pm.emissiveIntensity = (m === 'noche' ? 0.42 : m === 'atardecer' ? 0.12 : 0) * (i ? 0.5 : 1);
    }
    LUZ_PLANTAS.value = m === 'noche' ? 0.55 : m === 'atardecer' ? 0.18 : 0;   // árboles y cactus iluminados desde el piso
    lona.emissive.setHex(0xffe2b0); lona.emissiveIntensity = c.lona;   // crema cálida (foto de noche Anastasija-31), no durazno
    if (m === 'dia') { lona.emissive.setHex(0xfffaf2); lona.emissiveIntensity = 0.06; }   // de día la lona deja pasar la luz (se ve luminosa por dentro)
    alCambiar(m);
  }
  set('dia');
  return { set, get modo() { return modo; } };
}
