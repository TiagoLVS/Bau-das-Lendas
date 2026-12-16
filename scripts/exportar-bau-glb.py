"""Exporta public/modelos/bau.glb a partir de assets/modelos/bau.blend (Blender 5.x).

Uso (raiz do projeto; o .blend original não é salvo nem alterado):
    blender -b assets/modelos/bau.blend --python scripts/exportar-bau-glb.py -- public/modelos/bau.glb

Exporta somente o grupo BauDasLendas (vazio) com as malhas Base e Tampa separadas,
materiais Principled (glTF PBR), normais e as animações das trilhas NLA
(OpenChest/CloseChest; Idle é constante e o exportador a descarta).
Sem câmera, luzes, UVs (o modelo não tem texturas), Draco ou decimação: a comparação
está em docs/DESEMPENHO.md.
"""
import sys

import bpy

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else 'public/modelos/bau.glb'
names = {p.identifier for p in bpy.ops.export_scene.gltf.get_rna_type().properties}

bpy.ops.object.select_all(action='DESELECT')
for name in ('BauDasLendas', 'Base', 'Tampa'):
    bpy.data.objects[name].select_set(True)
bpy.context.view_layer.objects.active = bpy.data.objects['BauDasLendas']

options = dict(filepath=out, export_format='GLB', use_selection=True, export_cameras=False,
               export_lights=False, export_yup=True, export_apply=False, export_animations=True,
               export_animation_mode='NLA_TRACKS', export_materials='EXPORT', export_extras=False,
               export_texcoords=False, export_normals=True)
bpy.ops.export_scene.gltf(**{key: value for key, value in options.items() if key in names})
print(f'Baú exportado: {out}')
