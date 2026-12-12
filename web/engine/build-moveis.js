// Móveis e luminárias de cada cômodo. Cada luminária registra no `reg` onde fica a luz e quais materiais brilham.
import * as THREE from 'three';
import { bloco, caixa, caixaR, cilindro, esfera } from './geo.js';
import { materialEmissor } from './materiais.js';
import { CASA } from './build-casa.js';

export function construirMoveis(m, reg, cores) {
  const g = new THREE.Group();
  g.name = 'moveis';
  sala(g, m, reg, cores);
  cozinhaEJantar(g, m, reg, cores);
  superior(g, m, reg, cores);
  varanda(g, m, reg, cores);
  escadaFita(g, reg, cores);
  return g;
}

function emissor(reg, id, cores, fator = 1) {
  const mat = materialEmissor(cores[id]);
  reg.emissor(id, mat, fator);
  return mat;
}

// Vasos de planta: só anota onde vão; o modelo real entra em decorar.js.
export const VASOS = [];
export const CADEIRAS = [];
function planta(g, m, x, y, z, escala = 1) {
  VASOS.push({ pos: [x, y, z], altura: 0.95 * escala });
}

function sala(g, m, reg, cores) {
  const y = CASA.piso0;
  bloco(g, -6.3, -2.2, y + 0.01, y + 0.02, -1.0, 2.0, m.tapete, false);
  // Sofá em L virado para a TV (na parede do fundo)
  caixaR(g, 3.0, 0.42, 1.0, m.tecidoClaro, -4.3, y + 0.21, 1.3, 0.08);
  caixaR(g, 3.0, 0.5, 0.24, m.tecidoClaro, -4.3, y + 0.62, 1.7, 0.08);
  caixaR(g, 1.0, 0.42, 1.6, m.tecidoClaro, -6.3, y + 0.21, 0.5, 0.08);
  for (const x of [-5.3, -4.3, -3.3]) caixaR(g, 0.95, 0.14, 0.85, m.tecidoCinza, x, y + 0.49, 1.25, 0.06);
  caixaR(g, 1.3, 0.32, 0.7, m.madeiraMovel, -4.2, y + 0.16, -0.2, 0.03);
  // Rack e TV
  caixaR(g, 3.2, 0.45, 0.45, m.madeiraMovel, -4.3, y + 0.225, -3.5, 0.03);
  caixa(g, 1.9, 1.08, 0.06, m.metalPreto, -4.3, y + 1.55, -3.72);
  const tela = emissor(reg, 'tv', cores, 1.2);
  tela.color.set('#050608');
  caixa(g, 1.82, 1.0, 0.01, tela, -4.3, y + 1.55, -3.685, false);
  reg.ponto('tv', { pos: [-4.3, y + 1.4, -2.8], alcance: 7 });
  // Luminária de chão em arco ao lado do sofá
  cilindro(g, 0.18, 0.2, 0.04, m.metalPreto, -6.4, y + 0.02, 2.2);
  cilindro(g, 0.015, 0.015, 1.7, m.metalPreto, -6.4, y + 0.87, 2.2);
  cilindro(g, 0.2, 0.26, 0.3, m.tecidoClaro, -6.4, y + 1.8, 2.2, 24, false).material = m.tecidoClaro;
  esfera(g, 0.09, emissor(reg, 'sala-luminaria', cores, 2.5), -6.4, y + 1.72, 2.2);
  reg.ponto('sala-luminaria', { pos: [-6.2, y + 1.6, 2.0], alcance: 7 });
  // Spots embutidos no teto
  const spot = emissor(reg, 'sala-teto', cores, 3);
  for (const [x, z] of [[-5.4, -1.5], [-3.2, -1.5], [-5.4, 1.0], [-3.2, 1.0]]) {
    cilindro(g, 0.08, 0.08, 0.02, spot, x, CASA.teto0 - 0.01, z, 16, false);
  }
  reg.ponto('sala-teto', { pos: [-4.3, CASA.teto0 - 0.4, -0.2], alcance: 9 });
  planta(g, m, -6.5, y, -3.4, 1.4);
}

function cozinhaEJantar(g, m, reg, cores) {
  const y = CASA.piso0;
  // Bancada no fundo, torre de armários e prateleira
  caixa(g, 3.4, 0.9, 0.62, m.armario, 0.1, y + 0.45, -3.44);
  caixa(g, 3.44, 0.04, 0.66, m.marmore, 0.1, y + 0.92, -3.44);
  caixa(g, 0.95, 2.5, 0.65, m.armario, -1.95, y + 1.25, -3.43);
  caixa(g, 2.4, 0.05, 0.3, m.madeiraMovel, 0.4, y + 1.75, -3.6);
  caixa(g, 0.6, 0.05, 0.5, m.metalPreto, 0.9, y + 0.95, -3.44);
  // Ilha e banquetas
  caixaR(g, 2.6, 0.88, 1.0, m.armario, 0.2, y + 0.44, -0.9, 0.02);
  caixa(g, 2.7, 0.05, 1.08, m.marmore, 0.2, y + 0.905, -0.9);
  for (const x of [-0.6, 0.2, 1.0]) {
    cilindro(g, 0.2, 0.2, 0.06, m.madeiraMovel, x, y + 0.72, 0.0);
    cilindro(g, 0.025, 0.025, 0.7, m.metalPreto, x, y + 0.35, 0.0);
  }
  // Três pendentes sobre a ilha
  const pend = emissor(reg, 'cozinha-pendentes', cores, 2.5);
  for (const x of [-0.6, 0.2, 1.0]) {
    cilindro(g, 0.006, 0.006, 0.9, m.metalPreto, x, CASA.teto0 - 0.45, -0.9, 6, false);
    cilindro(g, 0.07, 0.2, 0.22, m.metalPreto, x, CASA.teto0 - 1.0, -0.9, 20, false);
    esfera(g, 0.07, pend, x, CASA.teto0 - 1.1, -0.9);
  }
  reg.ponto('cozinha-pendentes', { pos: [0.2, CASA.teto0 - 1.3, -0.9], alcance: 8 });
  // Mesa de jantar, cadeiras e pendente linear
  caixa(g, 2.4, 0.06, 1.05, m.madeiraMovel, 5.0, y + 0.76, 0.6);
  for (const [dx, dz] of [[-1.0, -0.4], [1.0, -0.4], [-1.0, 0.4], [1.0, 0.4]]) caixa(g, 0.07, 0.74, 0.07, m.metalPreto, 5.0 + dx, y + 0.37, 0.6 + dz);
  // Cadeiras: o modelo real entra em decorar.js; aqui só a posição e para onde olham (para a mesa)
  for (const x of [4.2, 5.0, 5.8]) for (const lado of [-1, 1]) {
    CADEIRAS.push({ pos: [x, y, 0.6 + lado * 0.72], rotY: lado < 0 ? 0 : Math.PI });
  }
  const linear = emissor(reg, 'jantar-pendente', cores, 2.5);
  caixa(g, 1.6, 0.06, 0.1, m.metalPreto, 5.0, CASA.teto0 - 0.95, 0.6, false);
  caixa(g, 1.55, 0.01, 0.06, linear, 5.0, CASA.teto0 - 0.985, 0.6, false);
  for (const x of [4.4, 5.6]) cilindro(g, 0.005, 0.005, 0.9, m.metalPreto, x, CASA.teto0 - 0.47, 0.6, 6, false);
  reg.ponto('jantar-pendente', { pos: [5.0, CASA.teto0 - 1.2, 0.6], alcance: 7 });
  bloco(g, 3.6, 6.5, y + 0.01, y + 0.02, -0.6, 1.8, m.tapete, false);
  planta(g, m, 6.4, y, 2.5, 1.2);
}

function superior(g, m, reg, cores) {
  const y = CASA.piso1;
  const t = CASA.teto1;
  // Quarto: cama com cabeceira na parede do fundo, criados-mudos e abajures
  bloco(g, -6.2, -2.4, y + 0.01, y + 0.02, -3.0, 0.2, m.tapete, false);
  caixaR(g, 2.0, 0.35, 2.2, m.madeiraMovel, -4.3, y + 0.18, -2.6, 0.03);
  caixaR(g, 1.9, 0.25, 2.1, m.tecidoClaro, -4.3, y + 0.47, -2.6, 0.08);
  caixaR(g, 2.4, 1.1, 0.12, m.tecidoCinza, -4.3, y + 0.55, -3.72, 0.04);
  for (const x of [-4.8, -3.8]) caixaR(g, 0.7, 0.16, 0.4, m.tecidoClaro, x, y + 0.66, -3.4, 0.07);
  caixaR(g, 1.95, 0.06, 0.9, m.tecidoCinza, -4.3, y + 0.62, -1.9, 0.03);
  const abajur = emissor(reg, 'quarto-cabeceira', cores, 2.5);
  for (const x of [-5.8, -2.8]) {
    caixaR(g, 0.5, 0.5, 0.42, m.madeiraMovel, x, y + 0.25, -3.5, 0.03);
    cilindro(g, 0.11, 0.15, 0.24, m.tecidoClaro, x, y + 0.82, -3.5, 20, false);
    esfera(g, 0.06, abajur, x, y + 0.76, -3.5);
  }
  reg.ponto('quarto-cabeceira', { pos: [-4.3, y + 0.95, -3.1], alcance: 5 });
  caixa(g, 0.6, 2.4, 2.0, m.armario, -6.55, y + 1.2, 0.8);
  const plafon = emissor(reg, 'quarto-teto', cores, 2);
  cilindro(g, 0.35, 0.35, 0.05, plafon, -4.3, t - 0.03, -1.0, 32, false);
  reg.ponto('quarto-teto', { pos: [-4.3, t - 0.4, -1.0], alcance: 8 });

  // Escritório: mesa no fundo, monitor, estante na parede e luminária de mesa
  caixa(g, 2.0, 0.05, 0.75, m.madeiraMovel, 0.4, y + 0.75, -3.4);
  for (const x of [-0.5, 1.3]) caixa(g, 0.05, 0.73, 0.7, m.metalPreto, x, y + 0.37, -3.4);
  caixa(g, 0.9, 0.52, 0.04, m.metalPreto, 0.3, y + 1.15, -3.62);
  caixaR(g, 0.55, 0.5, 0.55, m.tecidoCinza, 0.3, y + 0.5, -2.6, 0.08);
  cilindro(g, 0.08, 0.08, 0.02, m.metalPreto, 1.2, y + 0.79, -3.5);
  cilindro(g, 0.01, 0.01, 0.45, m.metalPreto, 1.2, y + 1.0, -3.5, 6);
  cilindro(g, 0.05, 0.11, 0.14, m.metalPreto, 1.15, y + 1.22, -3.38, 16, false);
  esfera(g, 0.045, emissor(reg, 'escritorio-luminaria', cores, 2.5), 1.15, y + 1.16, -3.36);
  reg.ponto('escritorio-luminaria', { pos: [1.0, y + 1.05, -3.1], alcance: 4 });
  planta(g, m, 1.9, y, 2.3, 1.1);

  // Banheiro: box de vidro, bancada com cuba, vaso e luz de teto
  bloco(g, 2.6, 4.2, y + 0.01, y + 0.05, -2.8, -1.3, m.pedraClara);
  bloco(g, 4.18, 4.22, y, y + 2.1, -2.8, -1.3, m.vidro, false);
  bloco(g, 2.6, 4.2, y, y + 2.1, -1.32, -1.28, m.vidro, false);
  caixa(g, 0.55, 0.85, 1.6, m.madeiraMovel, 6.45, y + 0.43, 0.2);
  caixa(g, 0.6, 0.04, 1.65, m.marmore, 6.45, y + 0.87, 0.2);
  caixa(g, 0.04, 0.9, 1.3, m.metalClaro, 6.73, y + 1.6, 0.2);
  caixaR(g, 0.4, 0.42, 0.6, m.marmore, 6.4, y + 0.21, -1.5, 0.12);
  const luzBanho = emissor(reg, 'banheiro-teto', cores, 2);
  caixa(g, 1.2, 0.02, 0.2, luzBanho, 5.0, t - 0.02, -0.3, false);
  reg.ponto('banheiro-teto', { pos: [5.0, t - 0.5, -0.4], alcance: 7 });
}

function varanda(g, m, reg, cores) {
  const y = CASA.piso1;
  const z = CASA.z1 + 0.8;
  for (const x of [-4.8, -3.6]) caixaR(g, 0.6, 0.42, 0.6, m.tecidoCinza, x, y + 0.21, z, 0.08);
  cilindro(g, 0.3, 0.3, 0.04, m.metalPreto, -4.2, y + 0.48, z);
  cilindro(g, 0.03, 0.03, 0.46, m.metalPreto, -4.2, y + 0.23, z);
  planta(g, m, 5.6, y, z, 1.0);
  const arandela = emissor(reg, 'varanda', cores, 2.5);
  for (const x of [-5.5, -2.0, 1.5, 5.0]) caixa(g, 0.3, 0.03, 0.12, arandela, x, CASA.teto1 - 0.02, CASA.z1 + 1.1, false);
  reg.ponto('varanda', { pos: [-0.2, CASA.teto1 - 0.5, CASA.z1 + 1.0], alcance: 10 });
}

function escadaFita(g, reg, cores) {
  const { piso0, piso1, escada } = CASA;
  const fita = materialEmissor(cores['escada-fita']);
  reg.emissor('escada-fita', fita, 3);
  const degraus = 14;
  const espelho = (piso1 - piso0) / degraus;
  const largura = (escada.x1 - escada.x0 - 0.1) / degraus;
  for (let i = 0; i < degraus; i++) {
    const x = escada.x0 + 0.05 + largura * (i + 0.5);
    caixa(g, largura - 0.02, 0.01, 0.8, fita, x, piso0 + espelho * (i + 1) - 0.065, -3.4, false);
  }
  reg.ponto('escada-fita', { pos: [3.7, (piso0 + piso1) / 2, -3.0], alcance: 5 });
}
