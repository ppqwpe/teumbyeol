"""Build editable Blender source and a separate glTF character for each role."""
import bpy,json,math,os
from mathutils import Vector
for name in ('01-mochi','02-waekguri','03-moonduck'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.resolution_x=720
    scene.render.resolution_y=1280
    scene.render.resolution_percentage=100
    scene.frame_start=1
    scene.frame_end=216
    scene.render.fps=24
    scene.world=bpy.data.worlds.new('Night')
    scene.world.color=(0.045,0.032,0.12)
    def light(at,power,size,color):
        bpy.ops.object.light_add(type='AREA',location=at)
        ob=bpy.context.object
        ob.data.energy=power
        ob.data.shape='DISK'
        ob.data.size=size
        ob.data.color=color
        ob.rotation_euler=Vector(at).to_track_quat('Z','Y').to_euler()
    light((-4,-5,6),680,5,(1,.83,.68))
    light((4,1,3),760,4,(.64,.74,1))
    light((1,-4,-1),135,5,(.9,.78,1))
    bpy.ops.object.camera_add(location=(0,-15,0),rotation=(math.pi/2,0,0))
    scene.camera=bpy.context.object
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=6*1280/720
    mat={}
    cast=[]
    frames=json.load(open(name+'.json'))
    for j,data in enumerate(frames[0]):
        role,*_,col,g,l=data
        if col not in mat:
            m=bpy.data.materials.new(col)
            m.diffuse_color=[(x/255)**2.2 for x in bytes.fromhex(col)]+[1.]
            m.roughness=.34 if g else .74
            mat[col]=m
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=16)
        obj=bpy.context.object
        obj.name=role+'_'+str(j)
        obj.data.materials.append(mat[col])
        for poly in obj.data.polygons:poly.use_smooth=True
        cast.append(obj)
    for k,frame in enumerate(frames):
        assert len(frame)==len(cast)
        for obj,entry in zip(cast,frame):
            role,x,y,z,w,h,d,r,*_=entry
            obj.location=(x,-z,y)
            obj.scale=(w,d,h)
            obj.rotation_euler=(0,-r,0)
            for field in ['location','scale','rotation_euler']:
                obj.keyframe_insert(data_path=field,frame=1+3*k)
    for obj in cast:
        if hasattr(obj.animation_data.action,'fcurves'):
            for curve in obj.animation_data.action.fcurves:
                for point in curve.keyframe_points:point.interpolation='LINEAR'
    scene.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in cast:
        obj.select_set(obj.name.startswith('resident'))
    bpy.context.view_layer.objects.active=cast[0]
    bpy.ops.export_scene.gltf(filepath=os.path.abspath('out/'+name+'.glb'),export_format='GLB',use_selection=True,export_animations=False)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('out/'+name+'.blend'),compress=True)
