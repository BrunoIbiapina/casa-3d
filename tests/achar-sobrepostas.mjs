// Procura faces coplanares sobrepostas (causa de piscar/z-fighting): node tests/achar-sobrepostas.mjs
import { chromium } from 'playwright';
const nav = await chromium.launch({ args: ['--use-angle=metal'] });
const p = await nav.newPage({ viewport: { width: 800, height: 500 } });
await p.goto('http://127.0.0.1:8740/?cena=dia&tracado=0');
await p.waitForSelector('body[data-pronto="true"]', { timeout: 60000 });
const r = await p.evaluate(() => {
  const THREE_Box = window.casa._cena.children[0].constructor; // só para garantir acesso
  const itens = [];
  window.casa._cena.updateMatrixWorld(true);
  window.casa._cena.traverse((o) => {
    if (!o.isMesh || !o.visible || o.userData.modelo || o.material.transparent) return;
    const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox.clone().applyMatrix4(o.matrixWorld);
    itens.push({ nome: o.name || o.material.name || o.material.color?.getHexString(), b, mat: o.material.uuid });
  });
  const achados = [];
  const eps = 0.002;
  const lados = [['y', 'max'], ['y', 'min'], ['x', 'max'], ['x', 'min'], ['z', 'max'], ['z', 'min']];
  for (let i = 0; i < itens.length; i++) for (let j = i + 1; j < itens.length; j++) {
    const A = itens[i].b, B = itens[j].b;
    for (const [e, l] of lados) {
      const va = A[l][e], vb = B[l][e];
      if (Math.abs(va - vb) > eps) continue;
      const outros = ['x', 'y', 'z'].filter((k) => k !== e);
      const sob = outros.map((k) => Math.min(A.max[k], B.max[k]) - Math.max(A.min[k], B.min[k]));
      if (sob.every((s) => s > 0.05)) achados.push({ a: itens[i].nome, b: itens[j].nome, face: `${e}${l}=${va.toFixed(3)}`, area: +(sob[0] * sob[1]).toFixed(2), regiao: outros.map((k, n) => `${k}:${Math.max(A.min[k], B.min[k]).toFixed(2)}..${Math.min(A.max[k], B.max[k]).toFixed(2)}`).join(' ') });
    }
  }
  return achados.sort((x, y) => y.area - x.area);
});
console.log(r.length, 'pares'); for (const a of r.slice(0, 40)) console.log(JSON.stringify(a));
await nav.close();
