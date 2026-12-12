// Pontos de luz sobre a cena: um botão por luz, posicionado pela projeção do motor a cada quadro.
export function criarMarcadores(raiz, dados, casa, aoEscolher) {
  const botoes = new Map();
  for (const d of dados.luzes) {
    const b = document.createElement('button');
    b.className = 'marcador';
    b.dataset.id = d.id;
    b.style.setProperty('--cor', d.cor);
    b.setAttribute('aria-expanded', 'false');
    b.addEventListener('click', () => aoEscolher(d.id));
    raiz.appendChild(b);
    botoes.set(d.id, b);
  }
  return {
    posicionar() {
      for (const [id, b] of botoes) {
        const p = casa.projetar(id);
        b.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
        b.hidden = !p.visivel;
        b.dataset.encoberta = String(p.encoberta);
      }
    },
    atualizar(luz, def) {
      const b = botoes.get(luz.id);
      b.dataset.ligada = luz.ligada;
      b.dataset.status = luz.status;
      b.setAttribute('aria-label', `${def.nome}, ${def.area}: ${luz.ligada ? `acesa, ${luz.brilho}%` : 'apagada'}`);
    },
    marcarAberto(id) { for (const [k, b] of botoes) b.setAttribute('aria-expanded', String(k === id)); },
    focar(id) { botoes.get(id)?.focus(); },
    mostrar(v) { raiz.dataset.oculto = String(!v); },
  };
}
