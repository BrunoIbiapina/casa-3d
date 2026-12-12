// Hora do dia: posição e cor do sol (ou da lua), luz do céu, fundo e reflexo do ambiente, por quadros-chave.
import * as THREE from 'three';

// [hora, elevação do sol (graus), cor do sol, intensidade do sol, cor do céu, cor do chão, intensidade do céu, fundo, ambiente, noite 0..1]
const CHAVES = [
  [0, -30, '#9fb4ff', 0.6, '#1b2a4a', '#0b0d12', 0.32, '#0a0f1c', 0.06, 1],
  [5.4, -8, '#9fb4ff', 0.5, '#24314f', '#0d0f14', 0.36, '#11182a', 0.1, 1],
  [6.3, 6, '#ffb27a', 1.6, '#8a98bd', '#2a2420', 0.55, '#2a2631', 0.35, 0.45],
  [8.5, 32, '#fff0da', 3.0, '#b9cde8', '#3b342c', 0.85, '#2a2c30', 0.85, 0],
  [12, 62, '#ffffff', 3.4, '#cfe0f5', '#40382f', 1.0, '#2b2d31', 1.0, 0],
  [15.5, 38, '#ffe8c8', 3.0, '#c3d4ea', '#3d352d', 0.9, '#2b2c30', 0.85, 0],
  [17.6, 6, '#ff9a55', 2.1, '#c08d7c', '#2d231d', 0.5, '#2b201c', 0.35, 0.35],
  [18.5, -4, '#7f9bff', 0.25, '#3a4f80', '#141218', 0.42, '#141c30', 0.16, 0.8],
  [20, -20, '#9fb4ff', 0.55, '#1f2d50', '#0b0d12', 0.34, '#0b1120', 0.07, 1],
  [24, -30, '#9fb4ff', 0.6, '#1b2a4a', '#0b0d12', 0.32, '#0a0f1c', 0.06, 1],
];

// O reflexo de ambiente (sala de estúdio) só existe na versão rápida; o traçado usa o céu da hora.
// Escalas medidas em 12/12 para as duas versões ficarem com brilho parecido (tests/comparar-rapido-tracado.mjs).
const consulta = new URLSearchParams(location.search);
const AMBIENTE_RAPIDO = Number(consulta.get('amb') ?? 0.08);
// A luz de céu da versão rápida não tem sombra; atenuada para não clarear o que a casa encobre.
const CEU_RAPIDO = Number(consulta.get('hemi') ?? 0.25);

function misturar(a, b, t) { return a + (b - a) * t; }
function misturarCor(a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t); }

export function estadoDaHora(hora) {
  const h = ((hora % 24) + 24) % 24;
  let i = 0;
  while (i < CHAVES.length - 2 && CHAVES[i + 1][0] <= h) i++;
  const [a, b] = [CHAVES[i], CHAVES[i + 1]];
  const t = THREE.MathUtils.smoothstep(h, a[0], b[0]);
  return {
    elevacao: misturar(a[1], b[1], t),
    corSol: misturarCor(a[2], b[2], t),
    intensidadeSol: misturar(a[3], b[3], t),
    corCeu: misturarCor(a[4], b[4], t),
    corChao: misturarCor(a[5], b[5], t),
    intensidadeCeu: misturar(a[6], b[6], t),
    fundo: misturarCor(a[7], b[7], t),
    ambiente: misturar(a[8], b[8], t),
    noite: misturar(a[9], b[9], t),
    azimute: ((h - 6) / 12) * Math.PI, // nasce a leste (x+), passa pela frente, põe a oeste
  };
}

export function criarCeuESol(cena) {
  const sol = new THREE.DirectionalLight('#ffffff', 3);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  const cam = sol.shadow.camera;
  Object.assign(cam, { left: -19, right: 19, top: 19, bottom: -19, near: 1, far: 80 });
  sol.shadow.bias = Number(consulta.get('sbias') ?? -0.0004);
  sol.shadow.normalBias = Number(consulta.get('snb') ?? 0.03);
  sol.target.position.set(0, 0, 1.5);
  cena.add(sol, sol.target);

  const ceu = new THREE.HemisphereLight('#cfe0f5', '#40382f', 1);
  cena.add(ceu);

  function aplicar(hora) {
    const e = estadoDaHora(hora);
    // Abaixo do horizonte, a luz direcional vira a lua: vem do alto, do lado oposto.
    const acima = e.elevacao > 0;
    const elev = THREE.MathUtils.degToRad(acima ? Math.max(e.elevacao, 4) : 48);
    const az = acima ? e.azimute : e.azimute + Math.PI;
    const r = 40;
    sol.position.set(Math.cos(az) * Math.cos(elev) * r, Math.sin(elev) * r, Math.sin(az) * Math.cos(elev) * r * 0.6 + 14);
    sol.color.copy(e.corSol);
    sol.intensity = e.intensidadeSol;
    ceu.color.copy(e.corCeu);
    ceu.groundColor.copy(e.corChao);
    ceu.userData.intensidadeTracado = e.intensidadeCeu; // o traçado usa a força cheia (ver tracador.js)
    ceu.intensity = e.intensidadeCeu * CEU_RAPIDO;
    cena.background = e.fundo;
    cena.environmentIntensity = e.ambiente * AMBIENTE_RAPIDO;
    return e;
  }

  return { aplicar };
}
