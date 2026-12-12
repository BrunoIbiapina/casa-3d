// Liga as partes: motor 3D, estado das luzes (com provedor de demonstração) e os controles da tela.
import { createCasa } from './engine/casa-engine.js';
import { criarProvedorDemo } from './estado/provedor-demo.js';
import { criarEstadoLuzes } from './estado/estado-luzes.js';
import { criarMarcadores } from './ui/marcadores.js';
import { criarCartao } from './ui/cartao-luz.js';
import { criarLista } from './ui/lista-luzes.js';

const $ = (s) => document.querySelector(s);
const CENA_INICIAL = new URLSearchParams(location.search).get('cena') || 'noite';

function formatarHora(h) {
  const total = Math.round((((h % 24) + 24) % 24) * 60);
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

async function iniciar() {
  const resposta = await fetch('engine/demo-casa.json');
  if (!resposta.ok) throw new Error(`Não foi possível carregar engine/demo-casa.json (HTTP ${resposta.status}).`);
  const dados = await resposta.json();
  const defs = new Map(dados.luzes.map((l) => [l.id, l]));

  const casa = await createCasa($('#cena'), { dados });
  const estado = criarEstadoLuzes(dados.luzes, criarProvedorDemo());
  window.casa = casa; // usado pelos testes automáticos

  let cenaAtiva = null;
  const pedir = (p) => { marcarCena(null); estado.pedir([p]); };

  const cartao = criarCartao($('#cartao'), {
    aoPedir: pedir,
    aoFechar: () => { const id = cartao.id; cartao.fechar(); marcadores.marcarAberto(null); marcadores.focar(id); },
  });
  const abrirLuz = (id) => {
    cartao.abrir(defs.get(id), estado.obter(id));
    marcadores.marcarAberto(id);
    cartao.posicionar(casa.projetar(id));
    cartao.focarInterruptor();
  };
  const marcadores = criarMarcadores($('#marcadores'), dados, casa, abrirLuz);
  const lista = criarLista($('#lista'), dados, { aoPedir: pedir, aoAbrir: (id) => { alternarLista(false); abrirLuz(id); } });

  casa.on('selecionar', ({ id }) => abrirLuz(id));
  casa.on('quadro', () => {
    marcadores.posicionar();
    if (cartao.id) cartao.posicionar(casa.projetar(cartao.id));
  });

  // Estado confirmado -> cena, pontos, cartão, lista e contagem
  estado.on((mudancas) => {
    casa.aplicarLuzes(mudancas.map(({ id, ligada, brilho }) => ({ id, ligada, brilho })));
    for (const l of mudancas) {
      marcadores.atualizar(l, defs.get(l.id));
      cartao.atualizar(l);
      lista.atualizar(l, defs.get(l.id));
    }
    const acesas = estado.todas().filter((l) => l.ligada).length;
    $('#contagem').textContent = acesas;
    $('#contagem-texto').textContent = acesas === 1 ? 'luz acesa' : 'luzes acesas';
  });

  // Cenas: um seletor segmentado
  const caixaCenas = $('#cenas');
  caixaCenas.innerHTML = dados.cenas.map((c) => `<button class="cena-botao" data-cena="${c.id}" aria-pressed="false">${c.nome}</button>`).join('');
  function marcarCena(id) {
    cenaAtiva = id;
    for (const b of caixaCenas.children) b.setAttribute('aria-pressed', String(b.dataset.cena === id));
  }
  function aplicarCena(id, animar = true) {
    const c = dados.cenas.find((x) => x.id === id);
    if (!c) throw new Error(`Cena "${id}" não existe. Cenas: ${dados.cenas.map((x) => x.id).join(', ')}`);
    if (c.hora !== null) { casa.definirHora(c.hora, { animar }); mostrarHora(c.hora); }
    estado.aplicarCena(c);
    marcarCena(id);
  }
  caixaCenas.addEventListener('click', (e) => { const b = e.target.closest('[data-cena]'); if (b) aplicarCena(b.dataset.cena); });

  // Hora do dia
  const faixaHora = $('#hora');
  function mostrarHora(h) {
    faixaHora.value = h;
    $('#hora-valor').textContent = formatarHora(h);
    const nomeParada = dados.paradasHora.reduce((a, p) => (Math.abs(p.hora - h) < Math.abs(a.hora - h) ? p : a));
    $('#hora-texto').textContent = `${formatarHora(h)}, ${nomeParada.nome.toLowerCase()}`;
  }
  faixaHora.addEventListener('input', () => {
    const h = Number(faixaHora.value);
    casa.definirHora(h, { animar: false });
    mostrarHora(h);
    if (cenaAtiva && dados.cenas.find((c) => c.id === cenaAtiva)?.hora !== null) marcarCena(null);
  });
  $('#paradas').innerHTML = dados.paradasHora.filter((p) => p.nome !== 'Hora azul').map((p) => `<span style="left:${(p.hora / 24) * 100}%">${p.nome}</span>`).join('');

  // Ferramentas do canto
  const botaoLista = $('#botao-lista');
  function alternarLista(abrir = $('#lista').hidden) {
    $('#lista').hidden = !abrir;
    botaoLista.setAttribute('aria-expanded', String(abrir));
    if (abrir) { cartao.fechar(); marcadores.marcarAberto(null); $('#lista .interruptor')?.focus(); }
  }
  botaoLista.addEventListener('click', () => alternarLista());
  $('#botao-pontos').addEventListener('click', (e) => {
    const v = e.currentTarget.getAttribute('aria-pressed') !== 'true';
    e.currentTarget.setAttribute('aria-pressed', String(v));
    marcadores.mostrar(v);
  });
  $('#botao-camera').addEventListener('click', () => casa.voltarCamera());
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (cartao.id) { const id = cartao.id; cartao.fechar(); marcadores.marcarAberto(null); marcadores.focar(id); }
    else if (!$('#lista').hidden) { alternarLista(false); botaoLista.focus(); }
  });

  for (const l of estado.todas()) { marcadores.atualizar(l, defs.get(l.id)); lista.atualizar(l, defs.get(l.id)); }
  aplicarCena(CENA_INICIAL, false);
  document.body.dataset.pronto = 'true';
}

iniciar().catch((erro) => {
  console.error(erro);
  const el = $('#erro');
  el.textContent = `A casa não carregou: ${erro.message}`;
  el.hidden = false;
});
