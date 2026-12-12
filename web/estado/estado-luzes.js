// Estado das luzes. A interface pede; o provedor confirma; só então o estado muda e a cena acompanha.
// Sem confirmação em 4 s, a luz fica 'sem-resposta' e o último estado confirmado continua valendo.
const LIMITE_MS = 4000;

export function criarEstadoLuzes(dadosLuzes, provedor) {
  const luzes = new Map(dadosLuzes.map((d) => [d.id, { id: d.id, ligada: false, brilho: 100, status: 'ok' }]));
  const ouvintes = [];
  const avisar = (ids) => ouvintes.forEach((f) => f(ids.map((id) => ({ ...luzes.get(id) }))));

  function confirmar(relatos) {
    const ids = [];
    for (const r of relatos) {
      const l = luzes.get(r.id);
      if (!l) continue;
      Object.assign(l, { ligada: r.ligada, brilho: r.brilho, status: 'ok' });
      ids.push(r.id);
    }
    if (ids.length) avisar(ids);
  }
  provedor.on('relato', (r) => confirmar([r]));

  async function pedir(pedidos) {
    const comandos = pedidos.map((p) => {
      const atual = luzes.get(p.id);
      if (!atual) throw new Error(`Luz desconhecida: "${p.id}". Esperado um id de demo-casa.json.`);
      return { id: p.id, ligada: p.ligada ?? atual.ligada, brilho: p.brilho ?? atual.brilho };
    });
    for (const c of comandos) luzes.get(c.id).status = 'pendente';
    avisar(comandos.map((c) => c.id));
    const tempo = new Promise((_, rej) => setTimeout(() => rej(new Error('tempo')), LIMITE_MS));
    try {
      confirmar(await Promise.race([provedor.aplicar(comandos), tempo]));
    } catch {
      for (const c of comandos) {
        const l = luzes.get(c.id);
        if (l.status === 'pendente') l.status = 'sem-resposta';
      }
      avisar(comandos.map((c) => c.id));
    }
  }

  return {
    obter: (id) => ({ ...luzes.get(id) }),
    todas: () => [...luzes.values()].map((l) => ({ ...l })),
    pedir,
    // Cena: luzes listadas com o brilho dado; as outras apagam.
    aplicarCena(cena) {
      return pedir([...luzes.keys()].map((id) => {
        const b = cena.luzes[id];
        return b ? { id, ligada: true, brilho: b } : { id, ligada: false };
      }));
    },
    on(f) { ouvintes.push(f); },
  };
}
