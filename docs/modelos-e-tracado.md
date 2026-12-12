# Modelos, texturas e traçado de raios

Como a casa ganha aparência de foto, e o que já deu errado no caminho.

## Duas formas de desenhar a mesma cena

| Quando | Como | Arquivo |
|---|---|---|
| Câmera, luz ou hora mudando | Rasterização do three.js com sombras e brilho (UnrealBloom) | `web/engine/casa-engine.js` |
| Tudo parado | Traçado de raios progressivo (`three-gpu-pathtracer`) com filtro de ruído; a imagem refina a cada quadro e para quando termina | `web/engine/tracador.js` |

`?tracado=0` na URL desliga o traçado (útil para testes rápidos).

### Mesma cor nas duas formas

A rasterização tende a sair mais clara que o traçado. Três escalas, valendo só para a rasterização, deixam as duas parecidas. Foram medidas com `tests/comparar-rapido-tracado.mjs`, que compara a cor média por faixa da imagem.

| Parâmetro na URL | Padrão | O que escala |
|---|---|---|
| `?amb=` | 0.08 | reflexo do ambiente de estúdio |
| `?hemi=` | 0.25 | luz do céu (o traçado usa a força cheia, guardada em `userData.intensidadeTracado`) |
| `?brilho=` | 0.3 | força do brilho (bloom) |

Diferença conhecida que ainda resta: à noite, nas áreas externas escuras, a rasterização fica cerca de 2× mais clara.

## Armadilhas do traçado (`three-gpu-pathtracer` 0.0.27)

- **Vidro:** com `transmission` e `thickness > 0` o vidro sai preto. Com `opacity` baixa ele vira um véu leitoso. Funciona assim: `transmission` 0.95, `thickness: 0`, `attenuationDistance` infinito. Desse jeito a biblioteca trata o vidro como película fina.
- **Cor por vértice de 3 componentes** é copiada errada e sai preta. O `tracador.js` converte para RGBA antes de entregar a cena e apaga as cores que o material não usa.
- **Geometria que se move** (portas de correr) exige `setScene` de novo, que leva cerca de 300 ms. O motor só faz isso quando a porta termina de andar.
- **Verniz (`clearcoat`)** deixa a superfície preta de dia. A água da piscina perdeu o verniz por isso.
- **Faces coplanares** piscam (z-fighting). `tests/achar-sobrepostas.mjs` lista as candidatas. A faixa de madeira da frente da varanda foi removida por causa disso.

## De onde vêm os modelos

Regra do projeto: móveis, plantas, escada e guarda-corpo vêm de modelos prontos, não modelados à mão.

| Fonte | Licença | Como entra |
|---|---|---|
| [Poly Haven](https://polyhaven.com) | CC0 | `npm run assets` baixa as texturas e os modelos (1k) para `web/assets/ph/<id>/`. Lista em `scripts/baixar-polyhaven.mjs`. |
| [Sketchfab](https://sketchfab.com) | CC BY, CC0 ou Sketchfab Standard | O arquivo GLB (texturas 1k) é baixado à mão e entra em `web/assets/terceiros/`, com autor e licença em `web/assets/terceiros/LEIAME.md`. |

As texturas recebem coordenadas em metros do mundo (`projetarUV` em `web/engine/geo.js`): um piso de 6 m não estica a textura. Modelos marcados com `userData.modelo` mantêm as coordenadas originais.

### Ajustes no Blender (`scripts/blender/`)

Rodam sem janela: `blender -b -P <script>.py -- <entrada> <saída> ...`

| Script | O que faz |
|---|---|
| `reduzir-modelo.py` | Reduz polígonos (a árvore do Poly Haven passou de 199 MB para os 29 MB de `arvore-leve.glb`) |
| `separar-escada.py` | Do modelo "Floating Steps": tira lajes e paredes, espelha, converte para metros e corta o vidro acima do vão |
| `montar-guarda-corpo.py` | Do modelo "Int Glass Railing Cutler": vidro, perfil, corrimão e suportes do lance reto, esticados de 11 para 13 degraus; botões de inox em degraus alternados |

O arquivo original de cada modelo baixado fica fora do repositório. Para refazer um derivado, baixe de novo o original pelo link do `LEIAME.md`.

## Portas de vidro

`web/engine/portas.js` cria as portas de correr do andar de cima (quarto, escritório e banheiro). Um clique na folha abre ou fecha a porta em 1,1 s, com suavização, e o motor emite `porta` `{ id, estado }`. `tests/testar-portas.mjs` mede quanto a folha andou e quanto o traçado demorou para refazer a cena.
