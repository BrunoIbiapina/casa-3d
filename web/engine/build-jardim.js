// Lote e paisagismo: gramado, caminho de pedra, espelho d'água, sebes, oliveiras, capins e balizadores.
// Lote (metros): x de -13 a 13, z de -9 a 12. A casa ocupa x -7..7, z -4..3 e o terraço vai até z 5.2.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { aleatorio, bloco, cilindro } from './geo.js';
import { materialEmissor } from './materiais.js';

export const ARVORES = [];
export const FOLHAGEM = []; // volumes de sebe e arbusto; as folhas entram em decorar.js
const LOTE = { x0: -13, x1: 13, z0: -9, z1: 12 };

// Junta as cópias do mesmo tipo numa malha só (poucas chamadas de desenho). Não usa InstancedMesh porque o
// traçador de raios só enxerga a geometria de malhas comuns.
class Instancias {
  constructor(geo, mat, sombra = true) { Object.assign(this, { geo, mat, sombra, mats: [], cores: [] }); }
  add(pos, escala, rot = [0, 0, 0], cor = null) {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot));
    this.mats.push(new THREE.Matrix4().compose(new THREE.Vector3(...pos), q, new THREE.Vector3(...escala)));
    this.cores.push(cor);
  }
  criar(pai) {
    if (!this.mats.length) return;
    const base = this.geo.index ? this.geo.toNonIndexed() : this.geo;
    const partes = this.mats.map((mm, i) => {
      const g = base.clone().applyMatrix4(mm);
      const c = this.cores[i] || new THREE.Color('#ffffff');
      const n = g.attributes.position.count;
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).map((_, k) => [c.r, c.g, c.b][k % 3]), 3));
      return g;
    });
    const mat = this.mat.clone();
    if (this.cores[0]) { mat.vertexColors = true; mat.color.set('#ffffff'); }
    const malha = new THREE.Mesh(mergeGeometries(partes), mat);
    malha.castShadow = this.sombra;
    malha.receiveShadow = true;
    pai.add(malha);
  }
}

export function construirJardim(m, reg, cores) {
  const g = new THREE.Group();
  g.name = 'jardim';
  const rnd = aleatorio(11);
  const { x0, x1, z0, z1 } = LOTE;

  // Bloco do lote (a "maquete") com cascalho por cima e gramados
  bloco(g, x0, x1, -0.8, -0.02, z0, z1, m.baseLote);
  bloco(g, x0, x1, -0.02, 0, z0, z1, m.cascalho, false);
  for (const [a, b, c, d] of [[-12.3, -1.3, 5.6, 11.3], [1.3, 12.3, 5.6, 6.0], [-12.3, 12.3, -8.3, -4.6], [-12.3, -7.4, -4.6, 5.6], [7.4, 12.3, -4.6, 5.0]]) {
    bloco(g, a, b, 0, 0.03, c, d, m.grama, false);
  }

  // Caminho de placas de pedra do portão até o terraço
  for (let z = 5.7; z < 11.6; z += 0.95) bloco(g, -0.75, 0.75, 0, 0.06, z, z + 0.6, m.pedraCaminho);

  espelhoDagua(g, m, reg, cores);

  const capim = new Instancias(new THREE.ConeGeometry(0.022, 0.75, 3), m.capim, false);
  const lavanda = new Instancias(new THREE.SphereGeometry(0.045, 6, 4), m.lavanda, false);

  // Sebes no perímetro (com abertura para o caminho)
  const sebes = [[x0, -1.3, z1 - 0.7, z1], [1.3, x1, z1 - 0.7, z1], [x0, x0 + 0.7, z0, z1], [x1 - 0.7, x1, z0, z1], [x0, x1, z0, z0 + 0.7]];
  for (const [a, b, c, d] of sebes) {
    bloco(g, a + 0.08, b - 0.08, 0, 0.78, c + 0.08, d - 0.08, m.folhaSebe);
    FOLHAGEM.push({ tipo: 'caixa', x0: a + 0.04, x1: b - 0.04, y0: 0.05, y1: 0.84, z0: c + 0.04, z1: d - 0.04 });
  }

  // Oliveiras: tronco torto e copa de folhas prateadas
  const arvores = [[-9.6, 1.6, 1.15], [10.6, 3.3, 1.0], [-10.2, -6.6, 0.85]];
  ARVORES.push(...arvores); // o modelo real da árvore entra em decorar.js

  // Capins ornamentais e lavandas em canteiros
  const touceiras = [];
  for (let i = 0; i < 16; i++) touceiras.push([1.8 + rnd() * 9.5, 10.4 + rnd() * 0.9]);
  for (let i = 0; i < 10; i++) touceiras.push([11.2 + rnd() * 0.8, 6.2 + rnd() * 4.0]);
  for (let i = 0; i < 12; i++) touceiras.push([-12 + rnd() * 4, 3.4 + rnd() * 1.8]);
  for (let i = 0; i < 14; i++) touceiras.push([-6.8 + rnd() * 13.6, 5.35 + rnd() * 0.3]);
  for (const [x, z] of touceiras) {
    const tom = new THREE.Color('#a9a56c').offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.12);
    for (let k = 0; k < 18; k++) {
      const a = rnd() * Math.PI * 2, r = rnd() * 0.18, h = 0.7 + rnd() * 0.6;
      capim.add([x + Math.cos(a) * r, h * 0.36, z + Math.sin(a) * r], [1, h, 1], [Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35], tom);
    }
  }
  for (const lado of [-1, 1]) for (let z = 5.8; z < 11.4; z += 0.5) {
    for (let k = 0; k < 7; k++) lavanda.add([lado * (1.25 + rnd() * 0.35), 0.25 + rnd() * 0.25, z + rnd() * 0.4], [1, 2.2, 1], [0, 0, 0], new THREE.Color('#8a7bc0').offsetHSL(0, 0, (rnd() - 0.5) * 0.1));
  }
  // Arbustos redondos junto às paredes
  for (const [x, z] of [[-7.8, -3.0], [-7.8, -1.6], [7.8, -3.4], [7.9, -1.9], [7.8, 1.0], [-11.5, -1.4], [11.4, -2.4], [12.0, 0.4]]) {
    const r = 0.45 + rnd() * 0.2;
    FOLHAGEM.push({ tipo: 'esfera', x, y: r * 0.7, z, r });
    bloco(g, x - r * 0.6, x + r * 0.6, 0, r * 1.1, z - r * 0.6, z + r * 0.6, m.folhaSebe);
  }
  for (const i of [capim, lavanda]) i.criar(g);

  balizadores(g, m, reg, cores);
  luzDasArvores(reg, arvores);
  return g;
}

function espelhoDagua(g, m, reg, cores) {
  const [a, b, c, d] = [2.6, 10.4, 6.7, 9.7];
  bloco(g, a - 0.35, b + 0.35, 0, 0.12, c - 0.35, c, m.pedraClara);
  bloco(g, a - 0.35, b + 0.35, 0, 0.12, d, d + 0.35, m.pedraClara);
  bloco(g, a - 0.35, a, 0, 0.12, c, d, m.pedraClara);
  bloco(g, b, b + 0.35, 0, 0.12, c, d, m.pedraClara);
  bloco(g, a, b, -0.4, -0.05, c, d, m.concretoEscuro);
  bloco(g, a, b, -0.06, 0.02, c, d, m.agua, false).castShadow = false;
  reg.emissor('piscina', m.agua, 0.25);
  reg.ponto('piscina', { pos: [(a + b) / 2, 0.4, (c + d) / 2], alcance: 7 });
}

function balizadores(g, m, reg, cores) {
  const luz = materialEmissor(cores['jardim-balizadores']);
  reg.emissor('jardim-balizadores', luz, 3);
  const pontos = [];
  for (const z of [6.0, 8.0, 10.0, 11.2]) for (const x of [-1.05, 1.05]) pontos.push([x, z]);
  pontos.push([2.2, 6.3], [10.8, 6.3], [-7.6, 4.8], [7.6, 4.8]);
  for (const [x, z] of pontos) {
    cilindro(g, 0.07, 0.07, 0.6, m.metalPreto, x, 0.3, z, 12);
    cilindro(g, 0.072, 0.072, 0.08, luz, x, 0.5, z, 12, false);
  }
  reg.ponto('jardim-balizadores', { pos: [0, 0.6, 7.2], alcance: 5 });
  reg.ponto('jardim-balizadores', { pos: [0, 0.6, 10.4], alcance: 5 });
}

function luzDasArvores(reg, arvores) {
  for (const [x, z, s] of arvores.slice(0, 2)) {
    reg.ponto('jardim-arvores', { tipo: 'spot', pos: [x + 1.0, 0.15, z + 1.0], alvo: [x, 2.8 * s, z], alcance: 9, angulo: 0.75 });
  }
}
