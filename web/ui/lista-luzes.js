// Lista de todas as luzes, agrupada por andar: liga e desliga sem precisar achar o ponto na cena.
export function criarLista(el, dados, { aoPedir, aoAbrir }) {
  const andares = [...new Set(dados.luzes.map((l) => l.andar))];
  el.innerHTML = andares.map((andar) => `
    <h2>${andar}</h2>
    <ul>${dados.luzes.filter((l) => l.andar === andar).map((l) => `
      <li data-id="${l.id}">
        <button class="lista-abrir" data-abrir="${l.id}"><span class="lista-nome">${l.nome}</span><span class="lista-sub"></span></button>
        <button class="interruptor" role="switch" aria-checked="false" aria-label="${l.nome}, ${l.area}"></button>
      </li>`).join('')}
    </ul>`).join('');

  el.addEventListener('click', (e) => {
    const chave = e.target.closest('.interruptor');
    if (chave) { aoPedir({ id: chave.closest('li').dataset.id, ligada: chave.getAttribute('aria-checked') !== 'true' }); return; }
    const abrir = e.target.closest('[data-abrir]');
    if (abrir) aoAbrir(abrir.dataset.abrir);
  });

  return {
    atualizar(luz, def) {
      const li = el.querySelector(`li[data-id="${luz.id}"]`);
      li.querySelector('.interruptor').setAttribute('aria-checked', String(luz.ligada));
      const sub = luz.status === 'pendente' ? 'Enviando…' : luz.status === 'sem-resposta' ? 'Sem resposta' : luz.ligada ? `${def.area}, ${luz.brilho}%` : `${def.area}, apagada`;
      li.querySelector('.lista-sub').textContent = sub;
    },
  };
}
