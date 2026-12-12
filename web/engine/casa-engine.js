// Motor 3D da casa. Desenha só quando algo muda (câmera, luz, hora) e para quando a página some.
// API descrita em docs/CONTRATO.md. O motor só relata gestos; quem decide o estado é a interface.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { criarMateriais, aplicarTexturasReais } from './materiais.js';
import { reprojetarUVs } from './geo.js';
import { decorar } from './decorar.js';
import { criarPortas } from './portas.js';
import { construirCasa } from './build-casa.js';
import { construirMoveis } from './build-moveis.js';
import { construirJardim } from './build-jardim.js';
import { criarRegistro, montarLuzes } from './luzes.js';
import { criarCeuESol } from './ceu-e-sol.js';
import { criarTracador } from './tracador.js';

const CAMERA_INICIAL = { pos: new THREE.Vector3(9, 10.5, 28), alvo: new THREE.Vector3(0, 1.4, 3.2) };

export async function createCasa(el, { dados, qualidade = 'alta' }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, qualidade === 'alta' ? 2 : 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  el.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  cena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 200);
  camera.position.copy(CAMERA_INICIAL.pos);
  const controles = new OrbitControls(camera, renderer.domElement);
  controles.target.copy(CAMERA_INICIAL.alvo);
  Object.assign(controles, { enableDamping: true, dampingFactor: 0.08, minDistance: 8, maxDistance: 55, maxPolarAngle: 1.42, screenSpacePanning: true });
  controles.update();

  // Monta a cena
  const m = criarMateriais();
  // O ambiente da cena é atenuado na versão rápida (ceu-e-sol.js); o vidro reflete com força própria.
  m.vidro.envMap = cena.environment;
  const cores = Object.fromEntries(dados.luzes.map((l) => [l.id, l.cor]));
  const registro = criarRegistro();
  cena.add(construirCasa(m), construirMoveis(m, registro, cores), construirJardim(m, registro, cores));
  await aplicarTexturasReais(m);
  reprojetarUVs(cena);
  await decorar(cena, m);
  const portas = criarPortas(m);
  cena.add(portas.grupo);
  const luzes = montarLuzes(cena, registro, dados.luzes);
  const ceu = criarCeuESol(cena);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(cena, camera));
  const brilho = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.45, 1.0);
  composer.addPass(brilho);
  composer.addPass(new OutputPass());

  // Estado do laço de desenho
  const ouvintes = { selecionar: [], quadro: [], porta: [] };
  const emitir = (nome, dado) => ouvintes[nome].forEach((f) => f(dado));
  let ativo = true, oculto = document.hidden, raf = 0, quadros = 0, ultimo = 0;
  let hora = 12, horaAlvo = 12, camSuja = false, ceuSujo = false, portaAndando = false;

  const FORCA_BRILHO = Number(new URLSearchParams(location.search).get('brilho') ?? 0.3);
  function aplicarHora(h) {
    const e = ceu.aplicar(h);
    // De dia o reboco branco ao sol passa do limiar e "brilha" inteiro; o brilho só entra com a noite.
    brilho.strength = FORCA_BRILHO * e.noite;
    brilho.enabled = e.noite > 0.02;
    renderer.toneMappingExposure = 1.0 + 0.25 * e.noite;
    // Reflexo do vidro acompanha o céu: forte de dia, quase nada à noite (o céu escuro não reflete).
    m.vidro.envMapIntensity = 0.06 + 0.45 * (1 - e.noite);
  }
  aplicarHora(hora);

  // Traçado de raios (padrão ligado; ?tracado=0 desliga). Monta a árvore de aceleração em segundo plano.
  let tracador = null;
  if (new URLSearchParams(location.search).get('tracado') !== '0') {
    criarTracador(renderer, cena, camera, () => composer.render())
      .then((t) => { tracador = t; pedirQuadro(); })
      .catch((e) => console.warn(`Traçado de raios indisponível, seguindo com a versão rápida: ${e.stack}`));
  }

  function pedirQuadro() {
    if (!ativo || oculto || raf) return;
    raf = requestAnimationFrame(quadro);
  }

  function quadro(t) {
    raf = 0;
    const dt = ultimo ? Math.min((t - ultimo) / 1000, 0.05) : 0.016;
    ultimo = t;
    const camMexeu = controles.update() || camSuja;
    const luzMexeu = luzes.passo(dt);
    let horaMexeu = false;
    if (hora !== horaAlvo) {
      const d = horaAlvo - hora;
      hora = Math.abs(d) < 0.01 ? horaAlvo : hora + Math.sign(d) * Math.min(Math.abs(d), dt * 6);
      aplicarHora(hora);
      horaMexeu = true;
    }
    const portaMexeu = portas.passo(dt);
    camSuja = false;
    let continuar = camMexeu || luzMexeu || horaMexeu || portaMexeu;
    if (portaMexeu) portaAndando = true;
    else if (portaAndando) { portaAndando = false; tracador?.sujar('geometria'); }
    if (tracador) {
      if (camMexeu) tracador.sujar('camera');
      if (luzMexeu) tracador.sujar('luzes');
      if (horaMexeu || ceuSujo) { tracador.sujar('ceu'); ceuSujo = false; }
    }
    if (continuar || !tracador) {
      composer.render();
    } else {
      tracador.amostrar();
      continuar = !tracador.terminou();
    }
    quadros++;
    emitir('quadro');
    if (continuar) pedirQuadro(); else ultimo = 0;
  }

  function redimensionar() {
    const w = el.clientWidth, h = el.clientHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // Em tela estreita (celular em pé), afasta a câmera para a casa caber
    camera.fov = w / h < 0.9 ? 48 : 32;
    camera.updateProjectionMatrix();
    camSuja = true;
    pedirQuadro();
  }
  new ResizeObserver(redimensionar).observe(el);
  controles.addEventListener('change', pedirQuadro);
  document.addEventListener('visibilitychange', () => { oculto = document.hidden; pedirQuadro(); });

  // Clique numa luz: o primeiro objeto atingido tem que ser o alvo da luz (luz atrás de parede não conta)
  const raio = new THREE.Raycaster();
  let inicioToque = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { inicioToque = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!inicioToque || Math.hypot(e.clientX - inicioToque[0], e.clientY - inicioToque[1]) > 6) return;
    const id = luzNoPonto(e.clientX, e.clientY);
    if (id) { const p = projetar(id); emitir('selecionar', { id, x: p.x, y: p.y }); return; }
    const porta = portaNoPonto(e.clientX, e.clientY);
    if (porta) { emitir('porta', { id: porta, estado: portas.alternar(porta) }); pedirQuadro(); }
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.buttons) return;
    renderer.domElement.style.cursor = luzNoPonto(e.clientX, e.clientY) || portaNoPonto(e.clientX, e.clientY) ? 'pointer' : '';
  });

  const ehVidro = (o) => o.material.transparent || o.material.transmission > 0;

  // Porta clicável: o primeiro objeto sólido atingido tem que ser a folha (vidro conta, ele está na frente).
  function portaNoPonto(cx, cy) {
    const r = renderer.domElement.getBoundingClientRect();
    raio.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    const primeiro = raio.intersectObjects(cena.children.filter((o) => o.isGroup), true)
      .find((h) => h.object.userData.porta || !ehVidro(h.object));
    return primeiro?.object.userData.porta ?? null;
  }

  function luzNoPonto(cx, cy) {
    const r = renderer.domElement.getBoundingClientRect();
    raio.setFromCamera(new THREE.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), camera);
    const alvos = raio.intersectObjects(luzes.alvosClique, false);
    if (!alvos.length) return null;
    const bloqueio = raio.intersectObjects(cena.children.filter((o) => o.isGroup), true)[0];
    return !bloqueio || bloqueio.distance > alvos[0].distance - 0.5 ? alvos[0].object.userData.idLuz : null;
  }

  function projetar(id) {
    const a = luzes.ancora(id);
    if (!a) return { x: 0, y: 0, visivel: false };
    const v = a.clone().project(camera);
    const r = renderer.domElement.getBoundingClientRect();
    return { x: (v.x + 1) / 2 * r.width, y: (1 - v.y) / 2 * r.height, visivel: v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05, encoberta: encoberta(a) };
  }

  // A luz está atrás da estrutura da casa (laje, parede)? Só testa contra a casa, que é barata.
  const raioOclusao = new THREE.Raycaster();
  const estrutura = cena.getObjectByName('casa');
  function encoberta(ponto) {
    const dir = ponto.clone().sub(camera.position);
    const dist = dir.length();
    raioOclusao.set(camera.position, dir.normalize());
    raioOclusao.far = dist - 0.3;
    return raioOclusao.intersectObject(estrutura, true).some((h) => !ehVidro(h.object));
  }

  redimensionar();

  return {
    _cena: cena, _camera: camera, _controles: controles, // só para os testes automáticos
    // Ponto do mundo -> pixel na tela (testes automáticos e marcadores futuros)
    projetarPonto(x, y, z) {
      const v = new THREE.Vector3(x, y, z).project(camera);
      const r = renderer.domElement.getBoundingClientRect();
      return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
    },
    aplicarLuzes(estados, { imediato = false } = {}) { luzes.definir(estados, imediato); pedirQuadro(); },
    definirHora(h, { animar = true } = {}) {
      horaAlvo = h;
      if (!animar) { hora = h; aplicarHora(h); ceuSujo = true; }
      pedirQuadro();
    },
    hora: () => horaAlvo,
    projetar,
    focar(id) {
      const a = luzes.ancora(id);
      if (!a) return;
      controles.target.lerp(a, 0.6);
      pedirQuadro();
    },
    voltarCamera() {
      camera.position.copy(CAMERA_INICIAL.pos);
      controles.target.copy(CAMERA_INICIAL.alvo);
      pedirQuadro();
    },
    definirAtivo(v) { ativo = v; pedirQuadro(); },
    on(nome, f) { ouvintes[nome].push(f); },
    contarQuadros: () => quadros,
    amostras: () => (tracador ? tracador.amostras : 0),
  };
}
