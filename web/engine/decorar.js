// Segunda etapa da montagem: modelos reais (Poly Haven, CC0) nos lugares que a planta da casa reservou.
import * as THREE from 'three';
import { colocar, precarregar } from './modelos.js';
import { projetarUV } from './geo.js';
import { VASOS, CADEIRAS } from './build-moveis.js';
import { ARVORES, FOLHAGEM } from './build-jardim.js';
import { criarFolhagem, materialFolha } from './folhagem.js';
import { CASA } from './build-casa.js';

// Escada real: alinhada à parede dos fundos (face interna z = -3,75) e ao piso do térreo.
// No modelo, a parede fica em z = -0,046 e o primeiro degrau em x = -1,82 (ver LEIAME de assets/terceiros).
async function colocarEscada(g, m) {
  const [original, guarda] = await precarregar(['terceiros/escada-vidro', 'terceiros/guarda-corpo-escada']);
  const esc = original.clone(true);

  let degraus = null;
  esc.position.set(CASA.escada.x0 + 1.92, CASA.piso0, CASA.z0 + 0.25 + 0.046);
  esc.traverse((o) => {
    if (!o.isMesh) return;
    const nome = o.material.name;
    if (/Glass/i.test(nome)) o.material = m.vidro;
    else if (/DimGray/i.test(nome)) o.material = INOX;
    else if (/auto_11/i.test(nome)) degraus = o;
    else { o.material = m.metalPreto; o.position.y -= 0.01; } // suportes: 1 cm abaixo, senão atravessam a madeira
  });
  // Guarda-corpo de vidro ao longo dos degraus (peças do modelo Cutler), no mesmo referencial da escada.
  // Entra depois da troca de materiais acima, que pintaria tudo de preto.
  // material_1 vidro; material_3 perfil do topo e material_4 corrimão (pretos); material_5 botões e material_12 suportes (inox).
  const gc = guarda.clone(true);
  gc.traverse((o) => {
    if (!o.isMesh) return;
    const nome = o.material.name;
    o.material = /material_1$/.test(nome) ? m.vidro : /material_(3|4)$/.test(nome) ? m.metalPreto : INOX;
  });
  esc.add(gc);
  g.add(esc);
  // Degraus em madeira com a textura na escala real (UV do modelo não está em metros)
  esc.updateMatrixWorld(true);
  degraus.material = m.pisoMadeira; // mesma madeira do piso
  degraus.geometry = degraus.geometry.clone();
  degraus.geometry.applyMatrix4(degraus.matrixWorld);
  degraus.geometry.computeVertexNormals();
  projetarUV(degraus.geometry, m.pisoMadeira.userData.metros);
  degraus.removeFromParent();
  degraus.position.set(0, 0, 0); degraus.rotation.set(0, 0, 0); degraus.scale.set(1, 1, 1);
  g.add(degraus);
}
const INOX = new THREE.MeshStandardMaterial({ color: '#d4d6d8', metalness: 1, roughness: 0.28, name: 'inox escovado' });

// A cadeira de jantar tem licença Sketchfab Standard, que não permite redistribuir o arquivo: ela fica fora
// do repositório público (ver assets/terceiros/LEIAME.md). Sem o arquivo, a mesa fica sem cadeiras.
async function colocarCadeiras(g) {
  try {
    await precarregar(['terceiros/cadeira-escandinava']);
  } catch {
    console.info('Cadeiras de jantar ausentes: baixe cadeira-escandinava.glb (ver web/assets/terceiros/LEIAME.md).');
    return;
  }
  await Promise.all(CADEIRAS.map((c) => colocar(g, 'terceiros/cadeira-escandinava', { pos: c.pos, altura: 0.82, rotY: c.rotY })));
}

export async function decorar(cena, m) {
  const g = new THREE.Group();
  g.name = 'modelos';
  INOX.envMap = cena.environment; // metal só parece inox refletindo o ambiente (o da cena é atenuado)
  await precarregar(['jacaranda_tree', 'potted_plant_01', 'potted_plant_02', 'mid_century_lounge_chair', 'wooden_display_shelves_01', 'throw_pillows_01', 'ceramic_vase_01']);
  const y0 = CASA.piso0, y1 = CASA.piso1;
  const tarefas = [
    colocarEscada(g, m),
    ...ARVORES.map(([x, z, s], i) => colocar(g, 'jacaranda_tree', { pos: [x, 0, z], altura: 5.6 * s, rotY: i * 2.1 })),
    colocarCadeiras(g),
    ...VASOS.map((v, i) => colocar(g, i % 2 ? 'potted_plant_02' : 'potted_plant_01', { pos: v.pos, altura: v.altura })),
    colocar(g, 'mid_century_lounge_chair', { pos: [-2.4, y0, 1.5], altura: 1.0, rotY: -2.3 }),
    colocar(g, 'mid_century_lounge_chair', { pos: [-4.2, y1, CASA.z1 + 0.8], altura: 0.95, rotY: Math.PI }),
    colocar(g, 'wooden_display_shelves_01', { pos: [-1.32, y1, 0.6], altura: 1.9 }),
    colocar(g, 'throw_pillows_01', { pos: [-5.3, y0 + 0.56, 1.5], largura: 0.6, rotY: Math.PI }),
    colocar(g, 'throw_pillows_01', { pos: [-4.3, y1 + 0.6, -3.3], largura: 0.6, rotY: 0 }),
    colocar(g, 'ceramic_vase_01', { pos: [5.0, y0 + 0.79, 0.6], altura: 0.38 }),
    colocar(g, 'ceramic_vase_01', { pos: [0.9, y0 + 0.93, -0.9], altura: 0.3 }),
  ];
  await Promise.all(tarefas);
  g.add(criarFolhagem(FOLHAGEM, await materialFolha('#7f9c62')));
  cena.add(g);
  return g;
}
