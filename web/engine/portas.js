// Portas de vidro de correr na frente dos cômodos de cima. Clique abre ou fecha (a folha móvel corre por trás da fixa).
import * as THREE from 'three';
import { bloco } from './geo.js';
import { CASA } from './build-casa.js';

const ESPESSURA_PAREDE = 0.25; // a mesma `e` de build-casa.js
// [id, x inicial, x final] de cada cômodo, entre as paredes laterais e internas
const COMODOS = [
  ['quarto', CASA.x0 + ESPESSURA_PAREDE, -1.66],
  ['escritorio', -1.54, 2.34],
  ['banheiro', 2.46, CASA.x1 - ESPESSURA_PAREDE],
];

export function criarPortas(m) {
  const grupo = new THREE.Group();
  grupo.name = 'portas';
  const { piso1, teto1, z1 } = CASA;
  const folhas = [];
  for (const [id, xa, xb] of COMODOS) {
    const meio = (xa + xb) / 2, largura = (xb - xa) / 2;
    // trilho em cima e embaixo
    bloco(grupo, xa, xb, piso1, piso1 + 0.02, z1 - 0.16, z1 - 0.02, m.metalPreto, false);
    bloco(grupo, xa, xb, teto1 - 0.05, teto1, z1 - 0.16, z1 - 0.02, m.metalPreto, false);
    // folha fixa (esquerda, trilho de fora) e folha móvel (direita, trilho de dentro)
    const fixa = folha(m, largura, piso1 + 0.02, teto1 - 0.05);
    fixa.position.set(xa + largura / 2, 0, z1 - 0.05);
    const movel = folha(m, largura, piso1 + 0.02, teto1 - 0.05);
    movel.position.set(meio + largura / 2, 0, z1 - 0.12);
    for (const f of [fixa, movel]) f.traverse((o) => { if (o.isMesh) o.userData.porta = id; });
    grupo.add(fixa, movel);
    folhas.push({ id, movel, fechada: movel.position.x, aberta: movel.position.x - largura + 0.06, alvo: 0, t: 0 });
  }

  return {
    grupo,
    // Alterna a porta do cômodo; devolve o novo estado.
    alternar(id) {
      const f = folhas.find((x) => x.id === id);
      if (!f) throw new Error(`Porta "${id}" não existe; esperado um de: ${folhas.map((x) => x.id).join(', ')}`);
      f.alvo = f.alvo ? 0 : 1;
      return f.alvo ? 'aberta' : 'fechada';
    },
    // Anima as folhas; devolve true enquanto alguma ainda se move.
    passo(dt) {
      let mexeu = false;
      for (const f of folhas) {
        if (f.t === f.alvo) continue;
        f.t = f.alvo > f.t ? Math.min(1, f.t + dt / 1.1) : Math.max(0, f.t - dt / 1.1);
        const k = f.t * f.t * (3 - 2 * f.t); // começa e termina devagar
        f.movel.position.x = f.fechada + (f.aberta - f.fechada) * k;
        mexeu = true;
      }
      return mexeu;
    },
  };
}

// Folha: vidro de 1 cm com perfil preto de 3 cm em volta. Origem no centro da base (x), y absoluto.
function folha(m, largura, y0, y1) {
  const g = new THREE.Group();
  const p = 0.03, h = largura / 2;
  bloco(g, -h + p, h - p, y0 + p, y1 - p, -0.005, 0.005, m.vidro, false);
  bloco(g, -h, h, y0, y0 + p, -0.02, 0.02, m.metalPreto, false);
  bloco(g, -h, h, y1 - p, y1, -0.02, 0.02, m.metalPreto, false);
  bloco(g, -h, -h + p, y0, y1, -0.02, 0.02, m.metalPreto, false);
  bloco(g, h - p, h, y0, y1, -0.02, 0.02, m.metalPreto, false);
  return g;
}
