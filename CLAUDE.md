# Casa 3D

Casa de dois andares em three.js com traçado de raios, luzes controláveis e hora do dia. Página estática em `web/`, sem empacotador (import map + `web/vendor/`).

## Comandos

- Instalar: `npm install`, depois `npm run vendor` (copia three.js e o traçador para `web/vendor/`).
- Rodar: `npm start` → http://127.0.0.1:8740 (porta em `PORTA`).
- Teste: `npm test` com o servidor no ar. Abre as 4 cenas no Chromium, salva capturas em `tests/saida/atual/` e falha se houver erro ou aviso no console (avisos de versão obsoleta das bibliotecas em `web/vendor/` são ignorados).
- Não há typecheck nem formatador configurados (JavaScript puro).

## Onde ler antes de mexer

- `docs/CONTRATO.md`: o que motor, estado e interface trocam entre si.
- `docs/modelos-e-tracado.md`: modelos prontos, Blender, armadilhas do traçado e calibração de cor.
- `web/assets/terceiros/LEIAME.md`: autor e licença de cada modelo baixado. Todo modelo novo entra ali.
