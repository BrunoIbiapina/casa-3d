// Atalhos de geometria: caixa, caixa arredondada e cilindro, posicionados pelo centro, com sombra.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Projeta as UVs em metros (pela face dominante), com a posição no mundo: a textura mantém o tamanho real
// em qualquer caixa e continua de uma peça para a vizinha. Só vale para materiais com `userData.metros`.
export function projetarUV(geo, metros, ox = 0, oy = 0, oz = 0) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  if (!uv) return;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i) + ox, p.getY(i) + oy, p.getZ(i) + oz];
    const [ax, ay, az] = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    if (ay >= ax && ay >= az) uv.setXY(i, x / metros, z / metros);
    else if (ax >= az) uv.setXY(i, z / metros, y / metros);
    else uv.setXY(i, x / metros, y / metros);
  }
  uv.needsUpdate = true;
}

// Reprojeta as UVs de tudo que já foi montado (chamar depois que as texturas reais carregarem).
export function reprojetarUVs(raiz) {
  raiz.updateMatrixWorld(true);
  raiz.traverse((o) => {
    const metros = o.isMesh && !o.userData.modelo && o.material?.userData?.metros;
    if (!metros) return;
    if (!o.userData.uvProprio) { o.geometry = o.geometry.clone(); o.userData.uvProprio = true; }
    const w = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);
    projetarUV(o.geometry, metros, w.x, w.y, w.z);
  });
}

function preparar(mesh, x, y, z, sombra = true) {
  mesh.position.set(x, y, z);
  mesh.castShadow = sombra;
  mesh.receiveShadow = true;
  return mesh;
}

export function caixa(pai, w, h, d, mat, x, y, z, sombra = true) {
  const m = preparar(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, sombra);
  pai.add(m);
  return m;
}

// Caixa com cantos arredondados (móveis, almofadas).
export function caixaR(pai, w, h, d, mat, x, y, z, raio = 0.05) {
  const r = Math.min(raio, w / 2.2, h / 2.2, d / 2.2);
  const m = preparar(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat), x, y, z);
  pai.add(m);
  return m;
}

// Caixa definida pelos limites (x0..x1, y0..y1, z0..z1): mais fácil de ler na planta.
export function bloco(pai, x0, x1, y0, y1, z0, z1, mat, sombra = true) {
  return caixa(pai, x1 - x0, y1 - y0, z1 - z0, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, sombra);
}

export function cilindro(pai, rTopo, rBase, h, mat, x, y, z, seg = 20, sombra = true) {
  const m = preparar(new THREE.Mesh(new THREE.CylinderGeometry(rTopo, rBase, h, seg), mat), x, y, z, sombra);
  pai.add(m);
  return m;
}

export function esfera(pai, r, mat, x, y, z, seg = 16) {
  const m = preparar(new THREE.Mesh(new THREE.SphereGeometry(r, seg, seg / 2), mat), x, y, z, false);
  pai.add(m);
  return m;
}

// Gerador aleatório com semente, para o jardim sair igual em toda carga (capturas comparáveis).
export function aleatorio(semente = 7) {
  let s = semente >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
