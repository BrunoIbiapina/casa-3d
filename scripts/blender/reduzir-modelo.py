# Reduz a malha de um glTF (Decimate) e exporta GLB. Uso:
# blender -b -P scripts/blender/reduzir-modelo.py -- entrada.gltf saida.glb 0.05
import bpy, sys
entrada, saida, razao = sys.argv[sys.argv.index('--') + 1:][:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=entrada)
antes = depois = 0
for o in bpy.context.scene.objects:
    if o.type != 'MESH':
        continue
    antes += sum(len(p.vertices) - 2 for p in o.data.polygons)
    m = o.modifiers.new('reduzir', 'DECIMATE')
    m.ratio = float(razao)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier=m.name)
    depois += sum(len(p.vertices) - 2 for p in o.data.polygons)
print(f'TRIANGULOS antes={antes} depois={depois}')
bpy.ops.export_scene.gltf(filepath=saida, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=85)
