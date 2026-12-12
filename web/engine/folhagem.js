// Folhagem com cartões de folha recortada (textura real com transparência): sebes e arbustos com folha de verdade,
// em vez de bolinhas. Tudo numa malha só.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aleatorio } from './geo.js';

export async function materialFolha(cor = '#8fae6e') {
  const t = await new THREE.TextureLoader().loadAsync('assets/ph/jacaranda_tree/folhas-recorte.png');
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.75, color: cor, vertexColors: true });
}

// volumes: [{ tipo: 'caixa', x0, x1, y0, y1, z0, z1 } | { tipo: 'esfera', x, y, z, r }]
export function criarFolhagem(volumes, material, { densidade = 26, tamanho = 0.42, semente = 5 } = {}) {
  const rnd = aleatorio(semente);
  const base = new THREE.PlaneGeometry(tamanho, tamanho).toNonIndexed();
  const partes = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  function cartao(x, y, z, nx, ny, nz) {
    // Encosta na superfície, olhando para fora com variação
    e.set((rnd() - 0.5) * 1.6, Math.atan2(nx, nz) + (rnd() - 0.5) * 1.6, rnd() * Math.PI * 2);
    q.setFromEuler(e);
    const k = 0.75 + rnd() * 0.6;
    m.compose(p.set(x + nx * 0.05, y + ny * 0.05, z + nz * 0.05), q, s.set(k, k, k));
    const g = base.clone().applyMatrix4(m);
    const tom = 0.75 + rnd() * 0.4;
    const cor = new Float32Array(g.attributes.position.count * 4);
    for (let i = 0; i < cor.length; i += 4) cor.set([tom, tom * (0.95 + rnd() * 0.08), tom * 0.9, 1], i);
    g.setAttribute('color', new THREE.BufferAttribute(cor, 4));
    partes.push(g);
  }
  for (const v of volumes) {
    if (v.tipo === 'caixa') {
      const faces = [
        ['y', (v.x1 - v.x0) * (v.z1 - v.z0)], ['x0', (v.y1 - v.y0) * (v.z1 - v.z0)], ['x1', (v.y1 - v.y0) * (v.z1 - v.z0)],
        ['z0', (v.x1 - v.x0) * (v.y1 - v.y0)], ['z1', (v.x1 - v.x0) * (v.y1 - v.y0)],
      ];
      for (const [f, area] of faces) {
        const n = Math.round(area * densidade);
        for (let i = 0; i < n; i++) {
          const x = v.x0 + rnd() * (v.x1 - v.x0), y = v.y0 + rnd() * (v.y1 - v.y0), z = v.z0 + rnd() * (v.z1 - v.z0);
          if (f === 'y') cartao(x, v.y1, z, 0, 1, 0);
          else if (f === 'x0') cartao(v.x0, y, z, -1, 0, 0);
          else if (f === 'x1') cartao(v.x1, y, z, 1, 0, 0);
          else if (f === 'z0') cartao(x, y, v.z0, 0, 0, -1);
          else cartao(x, y, v.z1, 0, 0, 1);
        }
      }
    } else {
      const n = Math.round(4 * Math.PI * v.r * v.r * densidade * 0.8);
      for (let i = 0; i < n; i++) {
        const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = Math.sqrt(1 - u * u);
        const [nx, ny, nz] = [r * Math.cos(a), Math.abs(u) * 0.9 + 0.1, r * Math.sin(a)];
        cartao(v.x + nx * v.r, v.y + ny * v.r * 0.8, v.z + nz * v.r, nx, ny, nz);
      }
    }
  }
  const malha = new THREE.Mesh(mergeGeometries(partes), material);
  malha.castShadow = malha.receiveShadow = true;
  malha.userData.modelo = 'folhagem';
  return malha;
}
