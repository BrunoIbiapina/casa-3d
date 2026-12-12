// Copia o three.js de node_modules para web/vendor/three, para a página rodar sem CDN e sem build.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
const src = 'node_modules/three';
const dst = 'web/vendor/three';
rmSync(dst, { recursive: true, force: true });
mkdirSync(`${dst}/build`, { recursive: true });
for (const f of ['three.module.js', 'three.core.js']) cpSync(`${src}/build/${f}`, `${dst}/build/${f}`);
for (const d of ['controls', 'postprocessing', 'shaders', 'environments', 'utils', 'geometries', 'loaders']) {
  cpSync(`${src}/examples/jsm/${d}`, `${dst}/addons/${d}`, { recursive: true });
}
cpSync(`${src}/LICENSE`, `${dst}/LICENSE`);
// Traçador de raios (MIT) e a árvore de aceleração que ele usa
mkdirSync('web/vendor/pathtracer', { recursive: true });
cpSync('node_modules/three-gpu-pathtracer/build/index.module.js', 'web/vendor/pathtracer/three-gpu-pathtracer.module.js');
cpSync('node_modules/three-gpu-pathtracer/LICENSE', 'web/vendor/pathtracer/LICENSE-three-gpu-pathtracer');
cpSync('node_modules/three-mesh-bvh/build/index.module.js', 'web/vendor/pathtracer/three-mesh-bvh.module.js');
cpSync('node_modules/three-mesh-bvh/LICENSE', 'web/vendor/pathtracer/LICENSE-three-mesh-bvh');
console.log('three.js copiado para', dst);
