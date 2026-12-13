import bpy, os, math, random, traceback, sys
from mathutils import Vector, Euler
from math import pi,sin,cos
from pathlib import Path
base=Path(__file__).resolve().parent
log=open(base/'assembly.txt','w',encoding='utf8')
def report(*args): print(*args,file=log,flush=True)
def mat(name,color,metal=0,rough=.6,e=None):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value=(*color,1)
    b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough
    if e:
        b.inputs['Emission Color'].default_value=(*e[:3],1)
        b.inputs['Emission Strength'].default_value=e[3]
    m.diffuse_color=(*color,1)
    return m
def mesh(name,vs,fs,ms,idx=[],parent=None,col=None):
    me=bpy.data.meshes.new(name)
    me.from_pydata(vs,[],fs)
    me.update()
    for m in ms: me.materials.append(m)
    for p,i in zip(me.polygons,idx): p.material_index=i
    obj=bpy.data.objects.new(name,me)
    (col or bpy.context.collection).objects.link(obj)
    obj.parent=parent
    return obj
def danger():
    r=random.Random(987)
    c=bpy.data.collections.new('Volcanic glass')
    bpy.context.scene.collection.children.link(c)
    par=bpy.data.objects.new('Shard',None)
    c.objects.link(par)
    ms=[mat('Glass | abyss',(.012,.007,.016),.55,.24),mat('Glass | iron',(.066,.019,.023),.68,.4),mat('Glass | crust',(.025,.034,.054),.7,.27),mat('Glass | garnet',(.18,.002,.006),.25,.47,(1,.003,.006,.47)),mat('Glass | lava',(.7,.012,.003),.3,.42,(1,.012,.003,3.8))]
    vs=[];fs=[];mi=[]
    def part(x,y,z,w,l,rot,a,hot):
        off=len(vs)
        ori=Euler(rot).to_matrix()
        n=r.choice([4,5,6])
        for i in range(n):
            u=i*2*pi/n+a
            rad=w*r.uniform(.7,1.2)
            for h,k in [(-.5,.32),(-.26,1),(.29,.8),(.5,.07)]:
                v=Vector((cos(u)*k*rad,sin(u)*k*rad,l*(h+r.uniform(-.088,.088))))
                vs.append(ori@v+Vector((x,y,z)))
        for i in range(n):
            s=off+4*i;t=off+4*((i+1)%n)
            for j in range(3):
                fs.extend([(s+j,t+j,s+j+1),(s+j+1,t+j,t+j+1)])
                m=r.choice([0,0,1,2,2,0,1,3]) if not hot else r.choice([3,4,4])
                mi.extend([m,m if r.random()<.7 else r.choice([m,3,2])])
        fs.extend([tuple(off+4*i+3 for i in range(n)),tuple(off+4*i for i in reversed(range(n)))])
        mi.extend([4,3])
    part(0,0,0,.56,1.92,(.2,.16,.2),.2,1)
    for i in range(14):
        a=i*2*pi/14
        part(.53*cos(a),.53*sin(a),r.uniform(-.23,.23),r.uniform(.17,.34),r.uniform(1.05,1.96),(r.uniform(-.31,.32),r.uniform(-.38,.39),a),a,False)
    for i in range(32):
        a=r.uniform(0,6.28)
        part(.92*cos(a),.92*sin(a),r.uniform(-.95,.95),r.uniform(.018,.098),r.uniform(.1,.41),(a,i,4),a,i%4==0)
    mesh('Fractured core',vs,fs,ms,mi,par,c)
def run():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    danger()
    for script in ['ship','ruins','leviathan']:
        if not (base/(script+'.py')).exists(): raise FileNotFoundError(script+'.py')
        import importlib.util
        spec=importlib.util.spec_from_file_location(script,str(base/(script+'.py')))
        m=importlib.util.module_from_spec(spec)
        spec.loader.exec_module(m)
        getattr(m,'make_'+('whale' if script=='leviathan' else script))()
        report(script,'done')
    roots={o.name:o for o in bpy.data.objects if not o.parent}
    report(roots)
    bpy.context.view_layer.update()
    for m in bpy.data.materials:
        if m.node_tree and (b:=m.node_tree.nodes.get('Principled BSDF')):
            report(m.name, [round(x,3) for x in b.inputs['Base Color'].default_value],round(b.inputs['Emission Strength'].default_value,2))
    bpy.ops.export_scene.gltf(filepath=str(base/'flight.glb'),export_format='GLB',export_apply=True,export_yup=True,export_extras=False,export_animations=False,export_cameras=False,export_lights=False)
    report('exported', (base/'flight.glb').stat().st_size)
    if 'Ship' in roots and 'Gate' in roots and (base/'showcase.py').exists() and '--mesh-only' not in sys.argv:
        exec((base/'showcase.py').read_text(encoding='utf8'),globals())
        showcase(roots)
        (base.parent/'outputs').mkdir(parents=True,exist_ok=True)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(base.parent/'outputs'/'烬海 · 飞行器与遗迹.blend'),compress=True)
        if '--preview' in sys.argv:
            sc=bpy.context.scene
            sc.render.resolution_x=1152;sc.render.resolution_y=648
            sc.cycles.samples=4
            sc.render.filepath=str(base/'blend-preview.png')
            bpy.ops.render.render(write_still=True)
try:
    run()
    report('OK')
except:
    traceback.print_exc(file=log)
    raise
finally:
    log.close()
