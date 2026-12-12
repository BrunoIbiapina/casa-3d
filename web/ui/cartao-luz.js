// Cartão de uma luz: liga/desliga, brilho e o que o aparelho respondeu. Abre ancorado no ponto da luz.
const TEXTO_STATUS = {
  ok: 'Confirmado pela luz',
  pendente: 'Enviando…',
  'sem-resposta': 'A luz não respondeu. Tente de novo.',
};
const ICONE_FECHAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

export function criarCartao(el, { aoPedir, aoFechar }) {
  let id = null, def = null, arrastando = false;

  el.innerHTML = `
    <div class="cartao-cabeca">
      <div><h2 class="cartao-nome" id="cartao-nome"></h2><p class="cartao-local"></p></div>
      <button class="fechar" aria-label="Fechar">${ICONE_FECHAR}</button>
    </div>
    <div class="cartao-linha">
      <span id="cartao-rotulo-int">Ligada</span>
      <button class="interruptor" role="switch" aria-checked="false" aria-labelledby="cartao-rotulo-int"></button>
    </div>
    <div class="cartao-brilho">
      <input type="range" min="1" max="100" step="1" aria-label="Brilho">
      <output>100%</output>
    </div>
    <p class="cartao-status" aria-live="polite"></p>`;
  const [nome, local, fechar, chave, faixa, valor, status] = ['.cartao-nome', '.cartao-local', '.fechar', '.interruptor', '[type=range]', 'output', '.cartao-status'].map((s) => el.querySelector(s));

  fechar.addEventListener('click', () => aoFechar());
  chave.addEventListener('click', () => aoPedir({ id, ligada: chave.getAttribute('aria-checked') !== 'true' }));
  faixa.addEventListener('input', () => { arrastando = true; valor.textContent = `${faixa.value}%`; });
  faixa.addEventListener('change', () => { arrastando = false; aoPedir({ id, ligada: true, brilho: Number(faixa.value) }); });
  // Rolar sobre o cartão ajusta o brilho
  let espera = 0;
  el.addEventListener('wheel', (e) => {
    if (!id) return;
    e.preventDefault();
    faixa.value = Math.max(1, Math.min(100, Number(faixa.value) - Math.sign(e.deltaY) * 5));
    valor.textContent = `${faixa.value}%`;
    clearTimeout(espera);
    espera = setTimeout(() => aoPedir({ id, ligada: true, brilho: Number(faixa.value) }), 180);
  }, { passive: false });

  return {
    get id() { return id; },
    abrir(luzDef, luz) {
      id = luzDef.id; def = luzDef;
      el.style.setProperty('--cor', def.cor);
      nome.textContent = def.nome;
      local.textContent = def.area === def.andar ? def.area : `${def.area}, ${def.andar.toLowerCase()}`;
      el.hidden = false;
      this.atualizar(luz);
    },
    atualizar(luz) {
      if (!id || luz.id !== id) return;
      chave.setAttribute('aria-checked', String(luz.ligada));
      faixa.disabled = !luz.ligada;
      if (!arrastando) { faixa.value = luz.brilho; valor.textContent = `${luz.brilho}%`; }
      status.textContent = TEXTO_STATUS[luz.status];
      status.dataset.status = luz.status;
    },
    posicionar(p) {
      if (!id) return;
      if (window.innerWidth <= 640) { el.style.transform = ''; return; }
      const w = el.offsetWidth, h = el.offsetHeight;
      const x = Math.max(12, Math.min(window.innerWidth - w - 12, p.x - w / 2));
      const cima = p.y - h - 26;
      const y = cima > 12 ? cima : Math.min(window.innerHeight - h - 12, p.y + 26);
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    },
    fechar() { id = null; el.hidden = true; },
    focarInterruptor() { chave.focus(); },
  };
}
