// Mesmo enquadramento: versão rápida (sem traçado) x traçado. Mede a cor média por faixa da imagem.
import { chromium } from 'playwright';
const nav = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
async function tirar(url, esperar) {
  const p = await nav.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(url); await p.waitForSelector('body[data-pronto="true"]', { timeout: 60000 });
  if (esperar) await p.waitForFunction(() => window.casa.amostras() >= 60, null, { timeout: 200000, polling: 500 });
  else await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelector('.doca').style.visibility = 'hidden'; document.querySelector('.marcadores').style.visibility = 'hidden'; });
  const f = `tests/saida/atual/cmp-${esperar ? 'tracado' : 'rapido'}.png`;
  await p.screenshot({ path: f }); await p.close(); return f;
}
const cena = process.argv[2] || 'noite';
await tirar(`http://127.0.0.1:8740/?cena=${cena}&tracado=0`, false);
await tirar(`http://127.0.0.1:8740/?cena=${cena}`, true);
await nav.close();
