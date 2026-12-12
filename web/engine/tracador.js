// Traçado de raios quando a cena está parada: a imagem converge para luz física (sombra suave, luz rebatida).
// Em movimento, o motor desenha a versão rápida; ao parar, o traçador recomeça e vai refinando até `alvoAmostras`.
import * as THREE from 'three';
import { WebGLPathTracer, GradientEquirectTexture, DenoiseMaterial } from 'three-gpu-pathtracer';

export async function criarTracador(renderer, cena, camera, desenharRapido, { alvoAmostras = 400 } = {}) {
  const pt = new WebGLPathTracer(renderer);
  Object.assign(pt, { minSamples: 3, renderDelay: 150, fadeDuration: 450, bounces: 6, filterGlossyFactor: 0.5, renderScale: 1 });
  pt.tiles.set(2, 2);
  pt.rasterizeSceneCallback = () => desenharRapido();
  // Filtro de ruído na hora de mostrar o resultado (o acúmulo continua limpo por baixo).
  // Usa o quadro interno do traçador (_quad): a API pública não expõe o material de saída.
  const filtro = new DenoiseMaterial({ map: null, transparent: true, premultipliedAlpha: renderer.getContextAttributes().premultipliedAlpha });
  filtro.sigma = 2.2; filtro.kSigma = 1.0; filtro.threshold = 0.035;
  pt._quad.material = filtro;
  const sujo = { camera: true, luzes: true, ceu: true, geometria: false };
  let pronto = false;

  // O traçador não lê o ambiente pré-filtrado da versão rápida nem a luz hemisférica.
  // Para ele, o céu vira um degradê equirretangular com as cores e a força da luz hemisférica da hora.
  const ceuTracado = new GradientEquirectTexture(64);
  const hemi = cena.children.find((o) => o.isHemisphereLight);
  function comCeuTracado(f) {
    const forca = hemi.userData.intensidadeTracado ?? hemi.intensity;
    ceuTracado.topColor.copy(hemi.color).multiplyScalar(forca);
    ceuTracado.bottomColor.copy(hemi.groundColor).multiplyScalar(forca * 0.6);
    ceuTracado.exponent = 2;
    ceuTracado.update();
    const [env, intens] = [cena.environment, cena.environmentIntensity];
    cena.environment = ceuTracado;
    cena.environmentIntensity = 1;
    try { f(); } finally { cena.environment = env; cena.environmentIntensity = intens; }
  }

  // A biblioteca copia a cor por vértice ao contrário quando ela tem 3 componentes (sai preta).
  // Antes de entregar a cena: cor de 3 componentes vira RGBA; cor que o material não usa sai.
  cena.traverse((o) => {
    const cor = o.isMesh && o.geometry.attributes.color;
    if (!cor) return;
    if (!o.material.vertexColors) { o.geometry.deleteAttribute('color'); return; }
    if (cor.itemSize === 4) return;
    const rgba = new Float32Array(cor.count * 4);
    for (let i = 0; i < cor.count; i++) rgba.set([cor.getX(i), cor.getY(i), cor.getZ(i), 1], i * 4);
    o.geometry.setAttribute('color', new THREE.BufferAttribute(rgba, 4));
  });

  // Monta a árvore de aceleração depois do primeiro quadro rápido, para a casa aparecer antes.
  await new Promise((r) => setTimeout(r, 400));
  const t0 = performance.now();
  comCeuTracado(() => pt.setScene(cena, camera));
  console.info(`Traçado de raios pronto em ${Math.round(performance.now() - t0)} ms`);
  pronto = true;

  return {
    get pronto() { return pronto; },
    get amostras() { return pt.samples; },
    sujar(o) { sujo[o] = true; },
    terminou: () => pronto && pt.samples >= alvoAmostras,
    amostrar() {
      if (sujo.geometria) {
        // Algo se moveu (porta): refaz a árvore de aceleração. Trava a tela por esse tempo (medido no console).
        const t1 = performance.now();
        comCeuTracado(() => pt.setScene(cena, camera));
        console.info(`Cena refeita para o traçado em ${Math.round(performance.now() - t1)} ms`);
        sujo.geometria = false;
      }
      if (sujo.camera) pt.updateCamera();
      if (sujo.luzes || sujo.ceu) { pt.updateLights(); pt.updateMaterials(); }
      if (sujo.ceu) comCeuTracado(() => pt.updateEnvironment());
      sujo.camera = sujo.luzes = sujo.ceu = false;
      pt.renderSample();
    },
  };
}
