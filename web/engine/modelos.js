// Modelos 3D reais (Poly Haven, CC0): carrega uma vez, clona e encaixa pelo tamanho desejado.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const carregador = new GLTFLoader();
const cache = new Map();

function urlDo(id) {
  if (id.startsWith('terceiros/')) return `assets/${id}.glb`; // baixados de fora (ver assets/terceiros/LEIAME.md)
  return id === 'jacaranda_tree' ? 'assets/ph/jacaranda_tree/arvore-leve.glb' : `assets/ph/${id}/${id}.gltf`;
}

export function precarregar(ids) {
  return Promise.all(ids.map((id) => {
    if (!cache.has(id)) {
      cache.set(id, carregador.loadAsync(urlDo(id)).then((g) => {
        g.scene.traverse((o) => {
          if (!o.isMesh) return;
          o.castShadow = o.receiveShadow = true;
          o.userData.modelo = id; // não reprojetar UVs de modelo
        });
        return g.scene;
      }).catch((e) => { throw new Error(`Não carregou o modelo ${id} (${urlDo(id)}): ${e.message}`); }));
    }
    return cache.get(id);
  }));
}

// pos: base do objeto no chão (x, y, z). Tamanho por `altura` ou `largura` (maior lado horizontal), em metros.
export async function colocar(pai, id, { pos, altura, largura, rotY = 0 }) {
  const [original] = await precarregar([id]);
  const obj = original.clone(true);
  obj.rotation.y = rotY;
  obj.updateMatrixWorld(true);
  const caixa = new THREE.Box3().setFromObject(obj);
  const tam = caixa.getSize(new THREE.Vector3());
  const escala = altura ? altura / tam.y : largura / Math.max(tam.x, tam.z);
  obj.scale.setScalar(escala);
  obj.updateMatrixWorld(true);
  const c2 = new THREE.Box3().setFromObject(obj);
  const centro = c2.getCenter(new THREE.Vector3());
  obj.position.set(pos[0] - centro.x, pos[1] - c2.min.y, pos[2] - centro.z);
  pai.add(obj);
  return obj;
}
