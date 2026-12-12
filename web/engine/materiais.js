// Materiais e texturas procedurais (canvas), para não depender de arquivo de imagem.
import * as THREE from 'three';

function texturaCanvas(tamanho, desenhar, repetir = [1, 1]) {
  const c = document.createElement('canvas');
  c.width = c.height = tamanho;
  const g = c.getContext('2d');
  desenhar(g, tamanho);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repetir[0], repetir[1]);
  t.anisotropy = 8;
  return t;
}

// Ruído simples por pontos: base + manchas claras/escuras.
function ruido(g, s, base, variacao, n, raio) {
  g.fillStyle = base;
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < n; i++) {
    const claro = Math.random() < 0.5;
    g.fillStyle = claro ? `rgba(255,255,255,${Math.random() * variacao})` : `rgba(0,0,0,${Math.random() * variacao})`;
    const r = Math.random() * raio + 0.5;
    g.beginPath();
    g.arc(Math.random() * s, Math.random() * s, r, 0, Math.PI * 2);
    g.fill();
  }
}

function texturaMadeira(cor, repetir) {
  return texturaCanvas(512, (g, s) => {
    const tabuas = 8;
    const h = s / tabuas;
    for (let i = 0; i < tabuas; i++) {
      const tom = 0.86 + Math.random() * 0.22;
      const c = new THREE.Color(cor).multiplyScalar(tom);
      g.fillStyle = `#${c.getHexString()}`;
      g.fillRect(0, i * h, s, h);
      for (let k = 0; k < 40; k++) {
        g.strokeStyle = `rgba(60,35,15,${Math.random() * 0.12})`;
        g.lineWidth = Math.random() * 1.5;
        const y = i * h + Math.random() * h;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(s * 0.3, y + Math.random() * 4 - 2, s * 0.6, y + Math.random() * 4 - 2, s, y);
        g.stroke();
      }
      g.fillStyle = 'rgba(30,18,8,0.35)';
      g.fillRect(0, i * h, s, 1.5);
      const junta = Math.random() * s;
      g.fillRect(junta, i * h, 1.5, h);
    }
  }, repetir);
}

export function criarMateriais() {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const m = {
    concreto: std({ color: '#ecebe7', roughness: 0.88, map: texturaCanvas(256, (g, s) => ruido(g, s, '#f2f1ee', 0.05, 900, 2), [3, 3]) }),
    concretoEscuro: std({ color: '#55565a', roughness: 0.9 }),
    reboco: std({ color: '#f4f2ee', roughness: 0.95 }),
    madeiraRipa: std({ color: '#a77a55', roughness: 0.75, map: texturaMadeira('#9c7350', [1, 4]) }),
    pisoMadeira: std({ color: '#d6c2a6', roughness: 0.62, map: texturaMadeira('#c4a782', [6, 3]) }),
    pedraClara: std({ color: '#d8d4cc', roughness: 0.85, map: texturaCanvas(256, (g, s) => ruido(g, s, '#d6d1c7', 0.08, 1400, 1.6), [4, 4]) }),
    pedraCaminho: std({ color: '#cfcac0', roughness: 0.9, map: texturaCanvas(256, (g, s) => ruido(g, s, '#cbc5ba', 0.1, 1600, 1.4)) }),
    grama: std({ color: '#6f8a4c', roughness: 1, map: texturaCanvas(512, (g, s) => {
      ruido(g, s, '#5c8a35', 0.12, 9000, 1.2);
      for (let i = 0; i < 6000; i++) {
        g.strokeStyle = Math.random() < 0.5 ? 'rgba(120,170,70,0.25)' : 'rgba(30,60,20,0.25)';
        const x = Math.random() * s, y = Math.random() * s;
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 2 - 1, y - 3 - Math.random() * 3); g.stroke();
      }
    }, [8, 8]) }),
    terra: std({ color: '#3b2e24', roughness: 1, map: texturaCanvas(256, (g, s) => ruido(g, s, '#3a2d22', 0.15, 2500, 1.5), [6, 6]) }),
    cascalho: std({ color: '#bdb6aa', roughness: 1, map: texturaCanvas(256, (g, s) => ruido(g, s, '#b9b1a4', 0.22, 4000, 1.8), [10, 10]) }),
    baseLote: std({ color: '#2c2a28', roughness: 0.95 }),
    // Vidro físico fino: espessura 0 faz o traçado tratá-lo como lâmina (sem isso, a luz morre dentro das placas).
    // Com opacidade baixa, em vez de transmissão, o traçado o via como um véu leitoso.
    // Tom verde-azulado e reflexo próprio (casa-engine.js liga o envMap) para ele se ler como vidro.
    vidro: new THREE.MeshPhysicalMaterial({ color: '#e2f1ec', roughness: 0.03, metalness: 0, transmission: 0.95, ior: 1.52, thickness: 0, specularIntensity: 1, envMapIntensity: 1.6, userData: { vidro: true } }),
    metalPreto: std({ color: '#1d1e20', roughness: 0.45, metalness: 0.6 }),
    metalClaro: std({ color: '#b9b6b0', roughness: 0.35, metalness: 0.8 }),
    tecidoClaro: std({ color: '#e6e1d8', roughness: 0.95 }),
    tecidoCinza: std({ color: '#9a978f', roughness: 0.95 }),
    tapete: std({ color: '#cfc8bb', roughness: 1, map: texturaCanvas(128, (g, s) => ruido(g, s, '#cdc6b8', 0.06, 900, 1)) }),
    madeiraMovel: std({ color: '#8a5c38', roughness: 0.6, map: texturaMadeira('#7d5232', [1, 1]) }),
    marmore: std({ color: '#f1efea', roughness: 0.25 }),
    armario: std({ color: '#d9d3c8', roughness: 0.6 }),
    folhaOliveira: std({ color: '#8b9873', roughness: 0.9, vertexColors: false }),
    folhaSebe: std({ color: '#1f3318', roughness: 1 }),
    folhaArbusto: std({ color: '#4f7a37', roughness: 0.95 }),
    capim: std({ color: '#a7a46b', roughness: 0.9, side: THREE.DoubleSide }),
    lavanda: std({ color: '#8a7bc0', roughness: 0.9 }),
    tronco: std({ color: '#6b5a4a', roughness: 1 }),
    vaso: std({ color: '#c9c3b8', roughness: 0.8 }),
    // Sem clearcoat: no traçado de raios (three-gpu-pathtracer 0.0.27) ele deixava a água preta de dia (medido em 12/12).
    agua: new THREE.MeshPhysicalMaterial({ color: '#3b8a96', roughness: 0.06, metalness: 0, emissive: '#5fe3ff', emissiveIntensity: 0 }),
  };
  return m;
}

// Material de lâmpada: brilha pela emissão; a intensidade é ajustada pelo motor.
export function materialEmissor(cor) {
  return new THREE.MeshStandardMaterial({ color: '#2a2622', emissive: new THREE.Color(cor), emissiveIntensity: 0, roughness: 0.4 });
}

// Texturas reais do Poly Haven (CC0, web/assets/ph). Substituem as procedurais nos materiais que já existem.
// `metros`: quantos metros uma repetição da textura cobre (as UVs são projetadas em metros, ver geo.js).
const TEXTURAS_REAIS = {
  concreto: { id: 'painted_plaster_wall', metros: 3, cor: '#f4f2ee' },
  reboco: { id: 'painted_plaster_wall', metros: 2.5, cor: '#f6f4f0' },
  concretoEscuro: { id: 'concrete_floor_01', metros: 3, cor: '#7a7874' },
  madeiraRipa: { id: 'oak_wood_planks', metros: 2.2, cor: '#d9b48c' },
  pisoMadeira: { id: 'laminate_floor_02', metros: 2.4, cor: '#ffffff' },
  pedraClara: { id: 'marble_01', metros: 1.6, cor: '#f1ede6' },
  pedraCaminho: { id: 'rectangular_paving', metros: 1.4, cor: '#e8e3da' },
  cascalho: { id: 'gravel_floor_02', metros: 1.2, cor: '#d8d2c8' },
  tecidoClaro: { id: 'rough_linen', metros: 0.6, cor: '#efe9df' },
  tecidoCinza: { id: 'wool_boucle', metros: 0.4, cor: '#a8a49c' },
  tapete: { id: 'wool_boucle', metros: 0.5, cor: '#e3ddd2' },
  madeiraMovel: { id: 'oak_wood_planks', metros: 1.2, cor: '#a07a58' },
  marmore: { id: 'marble_01', metros: 1.0, cor: '#ffffff' },
};

export async function aplicarTexturasReais(m, base = 'assets/ph') {
  const carregador = new THREE.TextureLoader();
  const cache = new Map();
  const carregar = (url, srgb) => {
    if (!cache.has(url)) {
      cache.set(url, carregador.loadAsync(url).then((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 8;
        if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }));
    }
    return cache.get(url);
  };
  await Promise.all(Object.entries(TEXTURAS_REAIS).map(async ([nome, { id, metros, cor }]) => {
    const mat = m[nome];
    if (!mat) throw new Error(`Material "${nome}" não existe em criarMateriais(); esperado um de: ${Object.keys(m).join(', ')}`);
    const [diff, nor, arm] = await Promise.all([carregar(`${base}/${id}/diff.jpg`, true), carregar(`${base}/${id}/nor.jpg`), carregar(`${base}/${id}/arm.jpg`)]);
    Object.assign(mat, { map: diff, normalMap: nor, roughnessMap: arm, aoMap: arm, roughness: 1, metalness: 0 });
    mat.color.set(cor);
    mat.userData.metros = metros;
    mat.needsUpdate = true;
  }));
}
