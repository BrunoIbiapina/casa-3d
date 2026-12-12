# Mantém só escada, vidro e ferragens; espelha (sobe para +x como a nossa), converte para metros e exporta GLB.
import bpy, sys
src, out, png = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
MANTER = {'Material2.001', 'Material2.002', 'Material3', 'Material3.001', 'Material2.008'}
for o in list(bpy.context.scene.objects):
    if o.type == 'MESH' and o.name not in MANTER:
        bpy.data.objects.remove(o)
s = 3.25 / 111.93  # pé-direito do modelo (111,93) -> o nosso (3,25 m)
malhas = [o for o in bpy.context.scene.objects if o.type == 'MESH']
for o in malhas:
    o.select_set(True)
    print('MANTIDO', o.name, len(o.data.polygons), [m.name for m in o.data.materials])
bpy.context.view_layer.objects.active = malhas[0]
# aplica a hierarquia de importação antes de escalar
for o in malhas:
    mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in malhas:
    o.scale = (-s, s, s)
bpy.ops.object.transform_apply(scale=True)
for o in malhas:  # espelhar inverte as faces: corrige as normais
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.flip_normals(); bpy.ops.object.mode_set(mode='OBJECT')
import mathutils, bmesh
# A laje do modelo tem ~87 cm; a nossa, 25 cm. Corta o vidro 25 cm abaixo do piso de cima (3,25 m)
# e tira as ferragens pequenas (botões) que ficariam soltas abaixo do corte.
CORTE = 3.25 - 0.25
vidro = bpy.data.objects['Material2.001']
bm = bmesh.new(); bm.from_mesh(vidro.data)
geo = bm.verts[:] + bm.edges[:] + bm.faces[:]
r = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=(0, 0, CORTE), plane_no=(0, 0, 1), clear_inner=True)
bm.to_mesh(vidro.data); bm.free()
metal = bpy.data.objects['Material2.002']
bpy.context.view_layer.objects.active = metal
for o in bpy.context.scene.objects: o.select_set(o == metal)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')
bm = bmesh.from_edit_mesh(metal.data)
vistos = set(); apagar = []
for v in bm.verts:
    if v.index in vistos: continue
    ilha = []; pilha = [v]
    while pilha:
        x = pilha.pop()
        if x.index in vistos: continue
        vistos.add(x.index); ilha.append(x)
        pilha.extend(e.other_vert(x) for e in x.link_edges)
    zs = [x.co.z for x in ilha]; xs = [x.co.x for x in ilha]; ys = [x.co.y for x in ilha]
    pequena = max(xs) - min(xs) < 0.12 and max(ys) - min(ys) < 0.12 and max(zs) - min(zs) < 0.12
    if pequena and max(zs) < CORTE: apagar.extend(ilha)
print('BOTOES_REMOVIDOS', len(apagar))
bmesh.ops.delete(bm, geom=apagar, context='VERTS')
bmesh.update_edit_mesh(metal.data)
bpy.ops.object.mode_set(mode='OBJECT')
for o in malhas:
    bb = [o.matrix_world @ mathutils.Vector(c) for c in o.bound_box]
    print('CAIXA', o.name, [round(min(v[i] for v in bb), 3) for i in range(3)], [round(max(v[i] for v in bb), 3) for i in range(3)])
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_image_format='JPEG')
# imagem de conferência
cena = bpy.context.scene
cena.render.engine = 'BLENDER_WORKBENCH'; cena.display.shading.color_type = 'MATERIAL'
cena.render.resolution_x, cena.render.resolution_y = 900, 700
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cena.collection.objects.link(cam); cena.camera = cam
cam.location = (-3.5, -7.5, 7.5)
cam.rotation_euler = (mathutils.Vector((0, -0.4, 2.0)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
cena.render.filepath = png
bpy.ops.render.render(write_still=True)
