# Guarda-corpo da escada a partir do modelo "Int Glass Railing Cutler" (Sketchfab, CC BY):
# placas de vidro com perfil no topo, corrimão preto com suportes e botões de inox na lateral dos degraus,
# do lance reto do produto, ajustados à nossa escada reta. Saída no referencial de escada-vidro.glb
# (sobe para +x, parede em +y, altura em z, metros, piso em z=0).
import bpy, sys, mathutils
src, out, png, escada = sys.argv[sys.argv.index('--') + 1:][:4]
POL = 0.0254
# Cutler (polegadas): lance reto sobe para +y; bocel do 1º degrau y=60,3, topo z=15,6; avanço 10", espelho 6,857";
# lado aberto dos degraus em x=52,5. As placas cobrem 11 degraus.
Y0, ZT, AV_C, ESP_C, XB = 60.3, 15.6, 10.0, 6.857, 52.5
# Nossa escada: 13 degraus, bocel do 1º em x=-1,864, topo z=0,232, avanço 0,2745, espelho 0,2321, lado aberto y=-1,018.
X0, Z0, AV, ESP, YP = -1.864, 0.232, 0.2745, 0.2321, -1.018
K = 13 / 11  # 11 degraus do produto viram os nossos 13

def mapear(c):
    t = (c.y - Y0) / AV_C
    h = (c.z - (ZT + ESP_C * t)) * POL
    tn = t * K
    return mathutils.Vector((X0 + AV * tn, YP + (c.x - XB) * POL, Z0 + ESP * tn + h))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
cena = bpy.context.scene
for o in cena.objects:
    if o.type == 'MESH':
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
def caixa(o):
    bb = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
    return [min(v[i] for v in bb) for i in range(3)], [max(v[i] for v in bb) for i in range(3)]

esticar, rigido, botao = [], [], []
for o in list(cena.objects):
    if o.type != 'MESH': continue
    mat = o.data.materials[0].name; mn, mx = caixa(o)
    lado = mx[0] <= 54 and mn[1] >= 57 and mx[1] <= 170 and mx[2] <= 129
    if not lado: continue
    if mat in ('material_1', 'material_3', 'material_4'): esticar.append(o)   # vidro, perfil do topo, corrimão
    elif mat == 'material_12': rigido.append(o)                              # suportes do corrimão
    elif mat == 'material_5' and mx[1] < 72 and mx[2] < 16: botao.append(o)  # par de botões do 1º degrau
for o in list(cena.objects):
    if o not in esticar + rigido + botao: bpy.data.objects.remove(o)
print('PECAS esticar', len(esticar), 'rigido', len(rigido), 'botao', len(botao))

def assar(o):
    o.data.transform(o.matrix_world); o.matrix_world = mathutils.Matrix()
for o in esticar + rigido + botao: assar(o)
# troca de eixos (x<->y) espelha: corrige as normais
for o in esticar:
    for v in o.data.vertices: v.co = mapear(v.co)
    o.data.flip_normals(); o.data.update()
def mover_rigido(o, destino_de):
    pts = [v.co.copy() for v in o.data.vertices]
    c = sum(pts, mathutils.Vector()) / len(pts); d = destino_de(c)
    for v, p in zip(o.data.vertices, pts):
        q = (p - c) * POL
        v.co = d + mathutils.Vector((q.y, q.x, q.z))
    o.data.flip_normals(); o.data.update()
for o in rigido: mover_rigido(o, mapear)

# Botões: o produto põe um par na lateral de degraus alternados; repito o par nos nossos degraus, evitando a
# junta entre as placas. Centro do botão a meia espessura do nosso degrau (4,4 cm), tamanho 80%.
juntas = []
for o in esticar:
    if o.data.materials[0].name == 'material_1':
        xs = [v.co.x for v in o.data.vertices]; juntas += [min(xs), max(xs)]
base = bpy.data.meshes.new('botoes')
bm_pts = []
import bmesh
bm = bmesh.new()
for o in botao: bm.from_mesh(o.data)
bm.to_mesh(base); bm.free()
for o in botao: bpy.data.objects.remove(o)
cz = (12.4 + 14.3) / 2
degraus, i = [], 0
while i < 13:
    x0, x1 = X0 + AV * i, X0 + AV * i + 0.23
    if any(x0 - 0.03 < j < x1 + 0.03 for j in juntas[1:-1]): i += 1; continue
    degraus.append(i); i += 2
for i in degraus:
    me = base.copy()
    for v in me.vertices:
        p = v.co
        v.co = mathutils.Vector((X0 + AV * i + (p.y - Y0) * POL * 0.8 + 0.01,
                                 YP + (p.x - XB) * POL,
                                 Z0 + ESP * i - 0.022 + (p.z - cz) * POL * 0.8))
    me.flip_normals(); me.update()
    ob = bpy.data.objects.new(f'botoes_{i}', me); cena.collection.objects.link(ob)
print('DEGRAUS_COM_BOTAO', degraus, 'JUNTAS', [round(j, 3) for j in juntas])
pts = [o.matrix_world @ v.co for o in cena.objects if o.type == 'MESH' for v in o.data.vertices]
print('CAIXA', [round(min(p[i] for p in pts), 3) for i in range(3)], [round(max(p[i] for p in pts), 3) for i in range(3)])
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB')
bpy.ops.import_scene.gltf(filepath=escada)
cena.render.engine = 'BLENDER_WORKBENCH'; cena.display.shading.color_type = 'MATERIAL'
cena.render.resolution_x, cena.render.resolution_y = 1000, 700
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cena.collection.objects.link(cam); cena.camera = cam
cam.location = (0.2, -5.5, 2.6); cam.rotation_euler = (mathutils.Vector((0, -0.5, 1.6)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cena.render.filepath = png
bpy.ops.render.render(write_still=True)
cam.location = (-1.3, -1.9, 0.6); cam.rotation_euler = (mathutils.Vector((-1.5, -1.05, 0.25)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cena.render.filepath = png.replace('.png', '-perto.png')
bpy.ops.render.render(write_still=True)
