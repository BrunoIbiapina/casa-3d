// Registro das luzes controláveis: cada id tem luzes do three.js, materiais que brilham e um ponto de clique.
// O nível de cada luz anima até o alvo; o motor pergunta `animando()` para saber se precisa de mais quadros.
import * as THREE from 'three';

export function criarRegistro() {
  const itens = new Map(); // id -> { pontos: [], emissores: [{ mat, fator }] }
  const item = (id) => {
    if (!itens.has(id)) itens.set(id, { pontos: [], emissores: [] });
    return itens.get(id);
  };
  return {
    itens,
    ponto(id, def) { item(id).pontos.push(def); },
    emissor(id, mat, fator = 1) { item(id).emissores.push({ mat, fator }); },
  };
}

export function montarLuzes(cena, registro, dadosLuzes) {
  const porId = new Map();
  const alvosClique = [];
  const geoClique = new THREE.SphereGeometry(0.45, 8, 6);
  const matClique = new THREE.MeshBasicMaterial({ visible: false });

  for (const def of dadosLuzes) {
    const reg = registro.itens.get(def.id);
    if (!reg) throw new Error(`Luz "${def.id}" está no demo-casa.json mas nenhuma luminária foi construída para ela.`);
    const cor = new THREE.Color(def.cor);
    const luzes = reg.pontos.map((p) => {
      let l;
      if (p.tipo === 'spot') {
        l = new THREE.SpotLight(cor, 0, p.alcance, p.angulo ?? 0.6, 0.6, 1.6);
        l.target.position.set(...p.alvo);
        cena.add(l.target);
      } else {
        l = new THREE.PointLight(cor, 0, p.alcance, 1.6);
      }
      l.position.set(...p.pos);
      cena.add(l);
      return l;
    });
    // Ponto de clique: invisível, no primeiro ponto de luz (é ali que o cartão se ancora)
    const ancora = new THREE.Vector3(...reg.pontos[0].pos);
    const alvo = new THREE.Mesh(geoClique, matClique);
    alvo.position.copy(ancora);
    alvo.userData.idLuz = def.id;
    alvo.visible = false; // o raio do clique acha mesmo invisível; o traçador e o desenho ignoram
    cena.add(alvo);
    alvosClique.push(alvo);
    porId.set(def.id, { def, luzes, emissores: reg.emissores, ancora, nivel: 0, alvo: 0 });
  }

  function aplicarNivel(l) {
    const n = l.nivel;
    for (const luz of l.luzes) {
      // Não alternar `visible`: mudar o número de luzes recompila todos os shaders e trava um quadro.
      luz.intensity = n * l.def.brilhoMax;
    }
    for (const { mat, fator } of l.emissores) mat.emissiveIntensity = n * fator;
  }

  return {
    alvosClique,
    ancora: (id) => porId.get(id)?.ancora,
    // estados: [{ id, ligada, brilho }]
    definir(estados, imediato = false) {
      for (const e of estados) {
        const l = porId.get(e.id);
        if (!l) { console.warn(`Luz desconhecida: "${e.id}". Ids válidos: ${[...porId.keys()].join(', ')}`); continue; }
        l.alvo = e.ligada ? Math.max(0, Math.min(100, e.brilho)) / 100 : 0;
        if (imediato) { l.nivel = l.alvo; aplicarNivel(l); }
      }
    },
    // Avança a transição; devolve true enquanto alguma luz ainda está a caminho do alvo.
    passo(dt) {
      let mexendo = false;
      for (const l of porId.values()) {
        if (l.nivel === l.alvo) continue;
        const d = l.alvo - l.nivel;
        const passo = Math.sign(d) * Math.min(Math.abs(d), dt * 2.2);
        l.nivel = Math.abs(d) < 0.002 ? l.alvo : l.nivel + passo;
        aplicarNivel(l);
        mexendo = true;
      }
      return mexendo;
    },
  };
}
