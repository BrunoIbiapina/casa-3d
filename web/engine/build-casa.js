// Estrutura da casa: lajes, paredes, varanda, escada e caixilhos. Casa em corte: a fachada da frente é aberta.
// Planta (metros): x de -7 a 7 (largura), z de -4 (fundos) a 3 (frente), y para cima.
import * as THREE from 'three';
import { bloco, caixa } from './geo.js';

export const CASA = {
  x0: -7, x1: 7, z0: -4, z1: 3,
  piso0: 0.3,   // topo do piso térreo
  teto0: 3.3,   // fundo da laje do 1º andar
  piso1: 3.55,  // topo do piso superior
  teto1: 6.55,  // fundo da laje de cobertura
  escada: { x0: 1.8, x1: 5.6, z0: -4, z1: -2.9 }, // vão da escada na laje
};

export function construirCasa(m) {
  const g = new THREE.Group();
  g.name = 'casa';
  const { x0, x1, z0, z1, piso0, teto0, piso1, teto1, escada } = CASA;
  const e = 0.25; // espessura de parede

  // Base e terraço de pedra na frente
  bloco(g, x0 - 0.2, x1 + 0.2, 0, piso0, z0 - 0.2, z1, m.concreto);
  bloco(g, x0 - 0.2, x1 + 0.2, 0, piso0 - 0.02, z1, z1 + 2.2, m.pedraClara);

  // Pisos de madeira
  bloco(g, x0 + e, x1 - e, piso0, piso0 + 0.01, z0 + e, z1, m.pisoMadeira, false);
  bloco(g, x0 + e, escada.x0, piso1, piso1 + 0.01, z0 + e, z1, m.pisoMadeira, false);
  bloco(g, escada.x0, escada.x1, piso1, piso1 + 0.01, escada.z1, z1, m.pisoMadeira, false);
  bloco(g, escada.x1, x1 - e, piso1, piso1 + 0.01, z0 + e, z1, m.pisoMadeira, false);

  // Laje do 1º andar, com o vão da escada
  bloco(g, x0, x1, teto0, piso1, escada.z1, z1, m.concreto);
  bloco(g, x0, escada.x0, teto0, piso1, z0, escada.z1, m.concreto);
  bloco(g, escada.x1, x1, teto0, piso1, z0, escada.z1, m.concreto);

  // Varanda em balanço no andar de cima, com guarda-corpo de vidro
  bloco(g, x0 + 0.2, x1 - 0.2, teto0 + 0.05, piso1, z1, z1 + 1.5, m.concreto);
  bloco(g, x0 + 0.2, x1 - 0.2, piso1, piso1 + 0.01, z1, z1 + 1.5, m.pedraClara, false);
  bloco(g, x0 + 0.25, x1 - 0.25, piso1, piso1 + 1.0, z1 + 1.46, z1 + 1.5, m.vidro, false);
  bloco(g, x0 + 0.25, x1 - 0.25, piso1 + 1.0, piso1 + 1.04, z1 + 1.44, z1 + 1.52, m.metalPreto, false);
  for (const x of [x0 + 0.25, x1 - 0.25]) { // laterais da varanda
    bloco(g, x - 0.02, x + 0.02, piso1, piso1 + 1.0, z1 + 0.02, z1 + 1.46, m.vidro, false);
    bloco(g, x - 0.03, x + 0.03, piso1 + 1.0, piso1 + 1.04, z1, z1 + 1.52, m.metalPreto, false);
  }

  // Cobertura com beiral e platibanda
  bloco(g, x0 - 0.3, x1 + 0.3, teto1, teto1 + 0.3, z0 - 0.3, z1 + 1.7, m.concreto);
  bloco(g, x0 - 0.3, x1 + 0.3, teto1 + 0.3, teto1 + 0.5, z0 - 0.3, z0 - 0.15, m.concreto);
  bloco(g, x0 - 0.3, x0 - 0.15, teto1 + 0.3, teto1 + 0.5, z0 - 0.3, z1 + 1.7, m.concreto);
  bloco(g, x1 + 0.15, x1 + 0.3, teto1 + 0.3, teto1 + 0.5, z0 - 0.3, z1 + 1.7, m.concreto);
  bloco(g, x0 - 0.3, x1 + 0.3, teto1 + 0.3, teto1 + 0.5, z1 + 1.55, z1 + 1.7, m.concreto);
  bloco(g, x0 - 0.15, x1 + 0.15, teto1 + 0.3, teto1 + 0.32, z0 - 0.15, z1 + 1.55, m.concretoEscuro, false);
  bloco(g, 3.5, 4.6, teto1 + 0.32, teto1 + 0.62, -2.5, -1.6, m.concretoEscuro); // casa de máquinas

  // Paredes: fundos e laterais (lateral direita com ripado de madeira por fora)
  bloco(g, x0, x1, piso0, teto1, z0, z0 + e, m.reboco);
  // Janelas laterais: vão aberto na parede e no ripado, com vidro fino e caixilho preto
  const vaoEsq = { y0: 1.0, y1: 2.8, z0: -0.5, z1: 2.2 };
  const vaoDir = { y0: piso1 + 0.6, y1: teto1 - 0.4, z0: -0.8, z1: 1.8 };
  paredeComVao(g, x0, x0 + e, piso0, teto1, z0, z1, vaoEsq, m.reboco);
  paredeComVao(g, x1 - e, x1, piso0, teto1, z0, z1, vaoDir, m.reboco);
  paredeComVao(g, x1, x1 + 0.06, piso0, teto1, z0, z1 + 1.5, vaoDir, m.madeiraRipa);
  bloco(g, x0 - 0.06, x0, piso0, teto1, z0, z0 + 2.2, m.madeiraRipa);
  janela(g, m, x0 - 0.03, x0 + e, vaoEsq);
  janela(g, m, x1 - e, x1 + 0.09, vaoDir);

  // Paredes internas do superior (com passagem nos fundos)
  for (const x of [-1.6, 2.4]) {
    bloco(g, x - 0.06, x + 0.06, piso1, teto1, -1.9, z1, m.reboco);
    bloco(g, x - 0.06, x + 0.06, teto1 - 0.8, teto1, z0 + e, -1.9, m.reboco);
  }

  // Caixilhos pretos marcando a fachada aberta (pilares finos e vigas)
  for (const x of [x0 + 0.05, -3.5, 0, 3.5, x1 - 0.05]) {
    bloco(g, x - 0.04, x + 0.04, piso0, teto0, z1 - 0.06, z1 + 0.02, m.metalPreto);
  }
  bloco(g, x0, x1, teto0 - 0.08, teto0, z1 - 0.06, z1 + 0.02, m.metalPreto, false);

  construirEscada(g, m);
  return g;
}

// Parede (espessura no eixo x) com um vão retangular: até quatro blocos em volta do vão.
function paredeComVao(g, x0, x1, y0, y1, z0, z1, vao, mat) {
  bloco(g, x0, x1, y0, vao.y0, z0, z1, mat);
  bloco(g, x0, x1, vao.y1, y1, z0, z1, mat);
  bloco(g, x0, x1, vao.y0, vao.y1, z0, vao.z0, mat);
  bloco(g, x0, x1, vao.y0, vao.y1, vao.z1, z1, mat);
}

// Vidro de 1 cm no meio do vão, com caixilho preto de 4 cm em volta e um montante no meio.
function janela(g, m, x0, x1, { y0, y1, z0, z1 }) {
  const xm = (x0 + x1) / 2, c = 0.04;
  bloco(g, xm - 0.005, xm + 0.005, y0, y1, z0, z1, m.vidro, false);
  bloco(g, x0, x1, y0, y0 + c, z0, z1, m.metalPreto, false);
  bloco(g, x0, x1, y1 - c, y1, z0, z1, m.metalPreto, false);
  bloco(g, x0, x1, y0, y1, z0, z0 + c, m.metalPreto, false);
  bloco(g, x0, x1, y0, y1, z1 - c, z1, m.metalPreto, false);
  const zm = (z0 + z1) / 2;
  bloco(g, xm - 0.02, xm + 0.02, y0, y1, zm - c / 2, zm + c / 2, m.metalPreto, false);
}

function construirEscada(g, m) {
  const { piso0, piso1, escada } = CASA;
  // Degraus, vidro e ferragens: modelo real (assets/terceiros/escada-vidro.glb), encaixado em decorar.js.
}
