# Casa 3D

Casa moderna de dois andares, com jardim e piscina, desenhada no navegador com three.js. A hora do dia move o sol e a lua. As 14 luzes da casa acendem e apagam uma a uma, e a imagem se refina com traçado de raios sempre que a câmera para.

![A casa à noite, com as luzes acesas](docs/midia/geral-noite.jpg)

[▶ Baixar o vídeo de apresentação (MP4, 30 s, 20 MB)](https://github.com/BrunoIbiapina/casa-3d/raw/main/docs/midia/casa-3d.mp4)

![Do dia à noite](docs/midia/dia-noite.gif)

<p>
  <img src="docs/midia/geral-por-do-sol.jpg" alt="Fim de tarde" width="49%">
  <img src="docs/midia/lateral-noite.jpg" alt="Lateral à noite" width="49%">
  <img src="docs/midia/interior-noite.jpg" alt="Cozinha, jantar e escada de vidro" width="49%">
  <img src="docs/midia/piscina-noite.jpg" alt="Piscina à noite" width="49%">
</p>

## O que dá para fazer

- **Cenas prontas:** Dia, Pôr do sol, Noite, Cinema e Apagar tudo.
- **Hora do dia:** a régua de 0 a 24 h muda a posição e a cor do sol (ou da lua), o céu e os reflexos.
- **Luzes:** clique num ponto de luz da cena ou abra a lista para ligar, desligar e ajustar o brilho. São 14 luzes, de 9 tipos: teto, luminária, pendente, fita, tela, balizador, árvore, piscina e arandela.
- **Portas de vidro:** no andar de cima, um clique na porta do quarto, do escritório ou do banheiro abre ou fecha a folha de correr.
- **Câmera:** arraste para girar e role para aproximar. O botão de câmera volta à vista inicial.

## Rodar

```bash
npm install
npm start            # http://127.0.0.1:8740
```

As cadeiras da mesa de jantar não vêm no repositório: a licença do modelo não permite redistribuir o arquivo. Para tê-las, baixe o modelo pelo link em [web/assets/terceiros/LEIAME.md](web/assets/terceiros/LEIAME.md). Sem ele, a casa abre normalmente, só que sem as cadeiras.

A página é estática e não passa por build: o three.js e o traçador já estão em `web/vendor/`. Para atualizar as versões, rode `npm run vendor` depois do `npm install`.

Parâmetros úteis na URL:

| Parâmetro | Efeito |
|---|---|
| `?cena=dia` | abre numa cena (`dia`, `por-do-sol`, `noite`, `cinema`) |
| `?tracado=0` | desliga o traçado de raios |
| `?amb=`, `?hemi=`, `?brilho=` | calibram a versão rápida (ver `docs/modelos-e-tracado.md`) |

## Testes

Com o servidor no ar:

```bash
npm test                                   # 4 cenas no Chromium; falha se houver erro no console
node tests/capturar-tracado.mjs noite 200  # captura com traçado de raios
node tests/testar-portas.mjs               # abre uma porta e mede o tempo de refazer o traçado
node tests/comparar-rapido-tracado.mjs     # compara o brilho da versão rápida com o traçado
node tests/achar-sobrepostas.mjs           # procura faces que piscam (z-fighting)
```

## Estrutura

```
web/
  index.html, app.js, styles.css, ui/   interface (cenas, hora, lista e cartão de luz)
  estado/                               estado das luzes e provedor de demonstração
  engine/                               motor 3D: casa, móveis, jardim, luzes, céu, portas, traçado
  assets/ph/                            texturas e modelos do Poly Haven (CC0)
  assets/terceiros/                     modelos do Sketchfab, com créditos em LEIAME.md
  vendor/                               three.js e three-gpu-pathtracer
scripts/                                servidor local, cópia do three.js, download do Poly Haven, Blender
tests/                                  capturas e medições com Playwright
docs/                                   contrato entre as partes, modelos e traçado, imagens-alvo
```

- [docs/CONTRATO.md](docs/CONTRATO.md): o que o motor 3D, o estado e a interface trocam entre si.
- [docs/modelos-e-tracado.md](docs/modelos-e-tracado.md): de onde vêm os modelos, os ajustes no Blender e as armadilhas do traçado de raios.

## Créditos

- [three.js](https://threejs.org) e [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) (MIT).
- Texturas e modelos do [Poly Haven](https://polyhaven.com) (CC0).
- Modelos do Sketchfab: autor e licença de cada um em [web/assets/terceiros/LEIAME.md](web/assets/terceiros/LEIAME.md).
