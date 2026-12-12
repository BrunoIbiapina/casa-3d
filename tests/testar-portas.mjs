// Clica na porta de vidro do escritório e mede: a folha andou? quanto o traçado travou para refazer a cena?
import { chromium } from 'playwright';
const nav = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await nav.newPage({ viewport: { width: 1440, height: 900 } });
const logs = [];
p.on('console', (m) => logs.push(`${m.type()}: ${m.text()}`));
p.on('pageerror', (e) => logs.push(`pageerror: ${e.message}`));
await p.goto('http://127.0.0.1:8740/?cena=noite'); await p.waitForSelector('body[data-pronto="true"]');
await p.waitForFunction(() => window.casa.amostras() > 5, null, { timeout: 60000 });
const info = () => p.evaluate(() => {
  const g = window.casa._cena.getObjectByName('portas');
  const folhas = []; g.traverse((o) => { if (o.isMesh && o.userData.porta === 'escritorio' && o.material.transmission > 0) folhas.push(o); });
  const movel = folhas[1]; movel.updateWorldMatrix(true, false);
  const c = new movel.position.constructor().setFromMatrixPosition(movel.matrixWorld);
  return { x: c.x.toFixed(2), centro: c.toArray() };
});
const antes = await info();
const tela = await p.evaluate(([x, y, z]) => window.casa.projetarPonto ? window.casa.projetarPonto(x, y, z) : null, antes.centro);
console.log('antes', antes.x, 'tela', JSON.stringify(tela));
await p.mouse.click(tela.x, tela.y);
await p.waitForTimeout(12000);
console.log('depois', (await info()).x);
await p.screenshot({ path: 'tests/saida/atual/porta-aberta.png' });
console.log(logs.filter((l) => /refeita|error|Porta/.test(l)).join('\n') || 'sem log de refazer');
await nav.close();
