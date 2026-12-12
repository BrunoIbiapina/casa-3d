# Contrato entre a interface, o estado e o motor 3D — v1 (12/12/2026)

Três partes, cada uma com seus arquivos. Nenhuma importa os detalhes da outra; elas conversam só pelo que está aqui.

| Parte | Arquivos | Papel |
|---|---|---|
| Motor 3D | `web/engine/*` | Desenha a casa, as luzes e a hora do dia. Só relata gestos; nunca muda estado sozinho. |
| Estado | `web/estado/*` | Guarda o estado das luzes, envia comandos ao provedor e só confirma o que o provedor confirmar. |
| Interface | `web/index.html`, `web/app.js`, `web/ui/*`, `web/styles.css` | Barra de cenas, hora, cartão da luz, lista de luzes. |

## Dados: `web/engine/demo-casa.json`

- `luzes[]`: `{ id, nome, area, andar, tipo, cor, brilhoMax }`. `tipo` ∈ `teto`, `luminaria`, `pendente`, `fita`, `tela`, `balizador`, `arvore`, `piscina`, `arandela`.
- `cenas[]`: `{ id, nome, hora, luzes: { <id>: brilho 0–100 } }`. Luz fora da lista fica apagada.
- `paradasHora[]`: `{ nome, hora }` (0–24).

O id de uma luz é o mesmo nos três lados. Id que não está no JSON não existe.

## Estado de uma luz

`{ id, ligada: boolean, brilho: 0–100, status: 'ok' | 'pendente' | 'sem-resposta' }`

## API do motor (`createCasa`)

```js
const casa = await createCasa(elemento, { dados });
casa.aplicarLuzes([{ id, ligada, brilho }]);  // parcial, com transição
casa.definirHora(h, { animar });               // 0–24
casa.projetar(id) -> { x, y, visivel }         // posição da luz na tela, em px CSS
casa.focar(id)                                 // aproxima a câmera da luz
casa.definirAtivo(bool)                        // false = não desenha nada
casa.on('selecionar', ({ id, x, y }) => {})    // clique numa luz na cena
casa.on('quadro', () => {})                    // depois de cada quadro com câmera ou luz mudando
casa.contarQuadros() -> número de quadros desenhados (para teste de ocioso)
```

## Provedor de dispositivos (`web/estado/provedor-*.js`)

```js
provedor.aplicar([{ id, ligada, brilho }]) -> Promise<[{ id, ligada, brilho }]>  // estado relatado pelo aparelho
provedor.on('relato', ({ id, ligada, brilho }) => {})                           // mudança feita fora do app
```

Regra: a interface mostra `pendente` até o relato bater com o pedido; sem relato em 4 s vira `sem-resposta`. O provedor de demonstração responde entre 120 e 450 ms.
