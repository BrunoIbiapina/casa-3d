// Provedor de demonstração: finge ser os aparelhos, com atraso de rede de 120 a 450 ms.
// Mesma interface que um provedor real (docs/CONTRATO.md), para a interface não saber a diferença.
export function criarProvedorDemo() {
  const ouvintes = [];
  return {
    simulado: true,
    async aplicar(comandos) {
      await new Promise((r) => setTimeout(r, 120 + Math.random() * 330));
      return comandos.map(({ id, ligada, brilho }) => ({ id, ligada, brilho }));
    },
    on(nome, f) { if (nome === 'relato') ouvintes.push(f); },
  };
}
