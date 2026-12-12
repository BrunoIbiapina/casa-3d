// Captura a casa em cada cena: node tests/capturar.mjs [pasta] [largura] [altura] [motor]
import { chromium, webkit } from 'playwright';
import { mkdirSync } from 'node:fs';
const [pasta = 'tests/saida/atual', w = '1440', h = '900', motor = 'chromium'] = process.argv.slice(2);
const base = process.env.URL || 'http://127.0.0.1:8740/';
mkdirSync(pasta, { recursive: true });
const navegador = await (motor === 'webkit' ? webkit : chromium).launch({ args: motor === 'chromium' ? ['--use-angle=metal', '--enable-gpu'] : [] });
const erros = [];
for (const cena of ['dia', 'por-do-sol', 'noite', 'cinema']) {
  const pagina = await navegador.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  pagina.on('console', (m) => {
    if (m.type() !== 'error' && m.type() !== 'warning') return;
    if (/cadeira-escandinava\.glb$/.test(m.location().url)) return; // arquivo opcional, fora do repositório público
    if (m.type() === 'warning' && /deprecated|has been renamed/.test(m.text())) return; // avisos de versão das bibliotecas em web/vendor
    erros.push(`[${cena}] ${m.type()}: ${m.text()}`);
  });
  pagina.on('pageerror', (e) => erros.push(`[${cena}] pageerror: ${e.message}`));
  await pagina.goto(`${base}?cena=${cena}`);
  await pagina.waitForSelector('body[data-pronto="true"]', { timeout: 30000 });
  await pagina.waitForTimeout(2500);
  await pagina.screenshot({ path: `${pasta}/${cena}-${w}.png` });
  await pagina.close();
}
await navegador.close();
console.log(erros.length ? erros.join('\n') : 'sem erros no console');
process.exitCode = erros.length ? 1 : 0;
