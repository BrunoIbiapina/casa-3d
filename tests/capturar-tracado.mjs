// Captura com traçado de raios, esperando as amostras: node tests/capturar-tracado.mjs [cena] [amostras] [arquivo]
import { chromium } from 'playwright';
const [cena = 'noite', alvo = '200', arquivo = `tests/saida/atual/tracado-${cena}.png`] = process.argv.slice(2);
const navegador = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pagina = await navegador.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const erros = [];
pagina.on('console', (m) => { if (['error', 'warning', 'info'].includes(m.type())) erros.push(`${m.type()}: ${m.text()}`); });
pagina.on('pageerror', (e) => erros.push(`pageerror: ${e.message}`));
await pagina.goto(`http://127.0.0.1:8740/?cena=${cena}`);
await pagina.waitForSelector('body[data-pronto="true"]', { timeout: 60000 });
const inicio = Date.now();
await pagina.waitForFunction((n) => window.casa.amostras() >= n, Number(alvo), { timeout: 240000, polling: 500 }).catch(() => {});
const amostras = await pagina.evaluate(() => window.casa.amostras());
await pagina.evaluate(() => { document.querySelector('.doca').style.visibility = 'hidden'; document.querySelector('.marcadores').style.visibility = 'hidden'; });
await pagina.waitForTimeout(300);
await pagina.screenshot({ path: arquivo });
console.log(`${cena}: ${amostras} amostras em ${((Date.now() - inicio) / 1000).toFixed(1)} s`);
console.log(erros.length ? erros.join('\n') : 'sem erros');
await navegador.close();
