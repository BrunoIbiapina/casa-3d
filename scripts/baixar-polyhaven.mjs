// Baixa do Poly Haven (CC0) as texturas e os modelos que a casa usa, em 1k, para web/assets/ph/<id>/.
// Uso: node scripts/baixar-polyhaven.mjs   (pula o que já existe)
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const TEXTURAS = ['laminate_floor_02', 'painted_plaster_wall', 'oak_wood_planks', 'rough_linen', 'wool_boucle', 'rectangular_paving', 'concrete_floor_01', 'gravel_floor_02', 'marble_01'];
export const MODELOS = ['mid_century_lounge_chair', 'potted_plant_01', 'potted_plant_02', 'side_table_01', 'jacaranda_tree', 'wooden_display_shelves_01', 'throw_pillows_01', 'ceramic_vase_01', 'desk_lamp_arm_01'];
const MAPAS = { Diffuse: 'diff', nor_gl: 'nor', arm: 'arm' };

async function baixar(url, destino) {
  if (existsSync(destino)) return;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status} ao baixar ${url}`);
  mkdirSync(dirname(destino), { recursive: true });
  writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
}
const info = async (id) => (await fetch(`https://api.polyhaven.com/files/${id}`)).json();

for (const id of TEXTURAS) {
  const f = await info(id);
  for (const [chave, nome] of Object.entries(MAPAS)) {
    const u = f[chave]?.['1k']?.jpg?.url;
    if (!u) throw new Error(`Textura ${id} sem mapa ${chave} em 1k (esperado jpg).`);
    await baixar(u, `web/assets/ph/${id}/${nome}.jpg`);
  }
  console.log('textura', id);
}
for (const id of MODELOS) {
  const g = (await info(id)).gltf?.['1k']?.gltf;
  if (!g) throw new Error(`Modelo ${id} sem glTF 1k.`);
  await baixar(g.url, `web/assets/ph/${id}/${id}.gltf`);
  for (const [caminho, { url }] of Object.entries(g.include)) await baixar(url, `web/assets/ph/${id}/${caminho}`);
  console.log('modelo', id);
}
writeFileSync('web/assets/ph/LEIAME.md', `# Poly Haven (CC0)\n\nTexturas e modelos de https://polyhaven.com, licença CC0 (domínio público). Baixados por scripts/baixar-polyhaven.mjs.\n\nTexturas: ${TEXTURAS.join(', ')}\nModelos: ${MODELOS.join(', ')}\n`);
