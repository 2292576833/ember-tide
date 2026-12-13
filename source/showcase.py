"""Arrange a reusable scene for the .blend file. The game meshes are exported before staging."""
def showcase(roots):
    scene=bpy.context.scene
    scene.name='烬海  |  EMBER TIDE'
    scene.render.engine='CYCLES'
    scene.render.resolution_x=1920;scene.render.resolution_y=1080
    scene.render.resolution_percentage=100
    scene.render.fps=30
    scene.frame_start=1;scene.frame_end=181
    scene.cycles.samples=48;scene.cycles.use_denoising=True
    scene.cycles.max_bounces=5;scene.cycles.diffuse_bounces=2
    scene.cycles.volume_bounces=0
    scene.view_settings.view_transform='AgX'
    try:scene.view_settings.look='AgX - Medium High Contrast'
    except:pass
    def collection(name):
        c=bpy.data.collections.new(name);scene.collection.children.link(c);return c
    decor=collection('Sea • Basalt outcrops')
    backdrop=collection('Coast • Architecture instances')
    lightset=collection('Cameras and lights')
    def put(obj,xyz,scale=1,yaw=0,tilt=0,roll=0):
        obj.location=xyz;obj.scale=(scale,)*3
        obj.rotation_euler=(tilt,roll,yaw)
        return obj
    def instance(kind,xyz,scale=1,yaw=0,tilt=0,roll=0):
        ob=bpy.data.objects.new(kind+' • instance',None)
        ob.empty_display_size=.4
        ob.instance_type='COLLECTION';ob.instance_collection=roots[kind].users_collection[0]
        backdrop.objects.link(ob)
        src=roots[kind];M=src.matrix_world.copy()
        from mathutils import Matrix
        loc=Matrix.Translation(Vector(xyz))@Euler((tilt,roll,yaw)).to_matrix().to_4x4()@Matrix.Scale(scale,4)
        ob.matrix_world=loc@M.inverted_safe()
        return ob
    # Main assembly of seven independent models.
    craft=put(roots['Ship'],(2.93,0,5.87),1.21,-.96,.081,-.115)
    portal=put(roots['Gate'],(-17.3,78.5,9.14),8.28,.11,.012,.22)
    put(roots['Spire'],(-28.4,33,-1.45),3.28,-.33,-.012,-.067)
    put(roots['Temple'],(6,283,-.8),3.34,-.05)
    whale=put(roots['Whale'],(-30,116,39.4),4.25,1.22,.128,.013)
    put(roots['Dial'],(6,252,24.7),21.13,0,0,.25)
    put(roots['Shard'],(-30,57,9.15),2.66,.5,.08,.37)
    bpy.context.view_layer.update()
    for x,y,z,r,a,b in [(39,41,-2,3.51,.3,.11),(34,80,-2,1.46,-.29,-.2),(-66,116,-3,2.8,.08,.12),(86,114,-3,5.51,.3,.17),(-115,197,-2,7.1,.32,-.11),(128,227,-4,8.5,-.4,.19),(-45,153,-2,1.94,-.28,.14),(143,200,-6,3.25,-.065,-.03)]:
        instance('Spire',(x,y,z),r,a,0,b)
    for x,y,z,r in [(1.12,138,10.7,8.65),(26.71,203,12,9.1)]:
        instance('Gate',(x,y,z),r,-.06,.11,-.22)
    instance('Shard',(-55,125,18),3.55,.26,.13,.24)
    instance('Shard',(16,102,7),2.15,.36,-.26,-.08)
    # A six-second loop. Keyed shape poses preserve the unmodified base mesh.
    body=whale.children[0]
    basis=body.shape_key_add(name='Neutral')
    for i in range(4):
        phase=i*pi/2
        key=body.shape_key_add(name='Swim '+str(i+1),from_mix=False)
        for p,q in zip(body.data.vertices,key.data):
            x,y,z=p.co;u=-y
            w=max(abs(x)-1.6,0.)*(1.-min(1.,max(0.,(u-4)/3)))
            fin=.061*w*w*sin(phase-w*.18-u*.09)
            tail=.024*max(u+1.35,0.)**2*sin(phase-u*.34)
            q.co.z+=tail+fin
            q.co.x-=math.copysign(abs(fin)*w*.055,x)
            q.co.y+=abs(tail)*max(u+1.35,0.)*.041
        for j in range(9):
            key.value=1. if j%4==i else 0.
            key.keyframe_insert(data_path='value',frame=1+j*22.5)
    for j in range(9):
        u=pi*j/4
        craft.location.z=5.87+.15*sin(2*u)
        craft.rotation_euler[2]=-.96+.05*sin(u)
        whale.location.z=39.4+1.44*sin(u)
        portal.rotation_euler[1]=.22+.205*sin(u)
        craft.keyframe_insert(data_path='location',frame=1+22.5*j)
        craft.keyframe_insert(data_path='rotation_euler',frame=1+22.5*j)
        whale.keyframe_insert(data_path='location',frame=1+22.5*j)
        portal.keyframe_insert(data_path='rotation_euler',frame=1+22.5*j)
        roots['Dial'].rotation_euler[1]=.25+u*.125
        roots['Dial'].keyframe_insert(data_path='rotation_euler',frame=1+22.5*j)
    # Water with camera-biased tessellation and procedural ripples.
    import mathutils.noise as noise
    water=mat('Sea | silver tide',(.008,.084,.09),.5,.149)
    bs=water.node_tree.nodes.get('Principled BSDF')
    bs.inputs['IOR'].default_value=1.34
    def node(tree,kind,x,y):
        item=tree.nodes.new(kind);item.location=(x,y);return item
    def join(tree,src,o,dst,i):tree.links.new(src.outputs[o],dst.inputs[i])
    tree=water.node_tree
    tex=node(tree,'ShaderNodeTexCoord',-1000,0)
    ns=node(tree,'ShaderNodeTexNoise',-741,0)
    ns.inputs['Scale'].default_value=1.65
    ns.inputs['Detail'].default_value=5.
    ns.inputs['Roughness'].default_value=.61
    bump=node(tree,'ShaderNodeBump',-405,0)
    bump.inputs['Strength'].default_value=.45;bump.inputs['Distance'].default_value=.115
    join(tree,tex,'Object',ns,'Vector');join(tree,ns,'Fac',bump,'Height');join(tree,bump,'Normal',bs,'Normal')
    vv=[];ff=[];nx=182;ny=211
    for j in range(ny):
        t=j/(ny-1);y=-15.+t*57+t**4.5*711
        for i in range(nx):
            f=(2*i/(nx-1))-1
            x=f*(39+abs(y)*1.41)*(.65+.35*f*f)
            z=.154*sin(.86*x+.51*y)+.11*sin(1.3*y-x*.41)+.56*noise.noise(Vector((x*.11,y*.158,.32)))
            vv.append((x,y,z))
            k=j*nx+i
            if j*i:ff.append((k-nx-1,k-nx,k,k-1))
    ocean=mesh('Tidal plane',vv,ff,[water],col=decor)
    for p in ocean.data.polygons:p.use_smooth=True
    chalk=mat('Shore | volcanic stone',(.028,.049,.066),.19,.78)
    r=random.Random(312)
    import bmesh
    bm=bmesh.new();bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1.)
    for p in bm.verts:
        p.co*=r.uniform(.89,1.13);p.co.x+=.13*p.co.z
    crag=bpy.data.meshes.new('Stone');bm.to_mesh(crag);bm.free()
    crag.materials.append(chalk)
    def stone(x,y,z,w,h):
        ob=bpy.data.objects.new('Basalt',crag)
        decor.objects.link(ob)
        ob.location=(x,y,z);ob.scale=(w,w*.79,h)
        ob.rotation_euler=(r.uniform(-.24,.24),r.uniform(-.24,.24),r.uniform(0,2*pi))
    for x,y,w in [(-28,33,5.6),(39,41,6.2),(34,80,4.9),(-66,116,7.4),(86,114,12),(-115,197,16),(128,227,17)]:
        for j in range(23):
            a=r.random()*pi*2;length=w*(1.+r.random()**2*1.6)
            stone(x+length*cos(a),y+length*sin(a),-1.17,w*r.uniform(.48,1.3),w*r.uniform(.25,1.27))
    for i in range(35):
        x=r.uniform(-553,553)
        if abs(x)<87 or (108<x<250):continue
        stone(x,508+r.uniform(-120,120),-4,r.uniform(21,66),r.uniform(19,103))
    for s in [-1,1]:
        for i in range(31):
            size=r.uniform(.21,1.49)
            stone(s*r.uniform(60,82),r.uniform(62,148),r.uniform(12,47),size,size*1.52)
    # HDR procedural environment, mapped to a celestial disc.
    world=bpy.data.worlds.new('Eclipse • Procedural sky');world.use_nodes=True
    scene.world=world;tree=world.node_tree
    bg=tree.nodes.get('Background')
    out=tree.nodes.get('World Output')
    tc=node(tree,'ShaderNodeTexCoord',-1240,0)
    sep=node(tree,'ShaderNodeSeparateXYZ',-1004,100)
    join(tree,tc,'Generated',sep,0)
    sun_dir=Vector((.33,1,.203)).normalized()
    distance=node(tree,'ShaderNodeVectorMath',-1004,-340)
    distance.operation='DISTANCE';distance.inputs[1].default_value=sun_dir
    join(tree,tc,'Generated',distance,0)
    def coloration(name,v,colors,x,y):
        cr=node(tree,'ShaderNodeValToRGB',x,y)
        ramp=cr.color_ramp;ramp.interpolation='EASE'
        for i,(n,c) in enumerate(colors):
            e=ramp.elements[i] if i<2 else ramp.elements.new(n)
            e.position=n;e.color=(*c,1)
        cr.label=name
        join(tree,v[0],v[1],cr,'Fac')
        return cr
    sky=coloration('Twilight',(sep,'Z'),[(0.,(.86,.468,.278)),(.095,(.47,.343,.278)),(.35,(.039,.126,.204)),(.66,(.024,.08,.145)),(1,(.011,.027,.056))],-713,250)
    corona=coloration('Solar corona',(distance,'Value'),[(0,(.004,.01,.025)),(.104,(.013,.013,.021)),(.111,(.33,.071,.001)),(.112,(32,20,6)),(.117,(19,6,.9)),(.135,(4,1.3,.37)),(.21,(1.6,.476,.175)),(.41,(.13,.053,.042)),(.69,(.03,.041,.083))],-726,-311)
    fall=coloration('Veil',(distance,'Value'),[(.112,(0,0,0)),(.138,(.17,.17,.17)),(.455,(.88,.88,.88)),(.785,(1,1,1))],-720,-620)
    mix=node(tree,'ShaderNodeMixRGB',-319,50)
    join(tree,fall,0,mix,0);join(tree,corona,0,mix,1);join(tree,sky,0,mix,2)
    cloud=node(tree,'ShaderNodeTexNoise',-750,685)
    cloud.inputs['Scale'].default_value=4.9
    cloud.inputs['Detail'].default_value=6.9;cloud.inputs['Roughness'].default_value=.63
    cloud.inputs['Distortion'].default_value=.39
    scaled=node(tree,'ShaderNodeVectorMath',-1001,571);scaled.operation='MULTIPLY'
    scaled.inputs[1].default_value=(1.14,1.,4.27)
    join(tree,tc,'Generated',scaled,0);join(tree,scaled,0,cloud,'Vector')
    air=coloration('Wind',(cloud,'Fac'),[(.2,(.12,.19,.267)),(.445,(.35,.464,.54)),(.57,(1.58,1.34,1.2)),(.7,(1.85,1.85,1.85))],-465,550)
    combine=node(tree,'ShaderNodeMixRGB',-47,304)
    combine.blend_type='MULTIPLY';combine.inputs[0].default_value=.88
    join(tree,mix,0,combine,1);join(tree,air,0,combine,2)
    bg.location=(233,302);out.location=(500,301)
    bg.inputs['Strength'].default_value=.87;join(tree,combine,0,bg,'Color')
    # Lights and cameras.
    def lamp(name,pos,c,power,radius,kind='AREA'):
        data=bpy.data.lights.new(name,kind)
        ob=bpy.data.objects.new(name,data);lightset.objects.link(ob)
        ob.location=pos
        ob.rotation_euler=(Vector((0,1,5))-ob.location).to_track_quat('-Z','Y').to_euler()
        ob.data.energy=power;ob.data.color=c
        if kind=='AREA':data.shape='DISK';data.size=radius
        elif kind=='SUN':data.angle=radius
        return ob
    lamp('Pale key',(-4,-6,15),(.695,.83,1.),930,8.5)
    lamp('Rim',(8,8,10),(1,.54,.25),1610,8.)
    lamp('Sundown',(28,66,32),(1,.64,.38),3.56,.145,'SUN')
    lamp('North sky',(-29,-14,50),(.51,.79,1.),1.8,.6,'SUN')
    def lens(name,pos,look,focal):
        data=bpy.data.cameras.new(name)
        cam=bpy.data.objects.new(name,data);lightset.objects.link(cam)
        cam.location=pos;cam.rotation_euler=(Vector(look)-cam.location).to_track_quat('-Z','Y').to_euler()
        data.lens=focal;data.clip_end=1600;data.clip_start=.085;data.display_size=1.
        return cam
    camera=lens('01  |  The crossing',(0,-12,9.21),(0,95,2.01),21.6)
    lens('02  |  Kestrel • detail',(-7.45,6.7,10.53),(2.36,0,5.72),42)
    lens('03  |  Heliarch',(-36.1,31,42),(-14,100,32),28)
    scene.camera=camera
    # Atmosphere via camera-distance mist that leaves the sky intact.
    for m in bpy.data.materials:
        if not m.node_tree or m==water:continue
        tree=m.node_tree;end=tree.nodes.get('Material Output')
        surface=tree.nodes.get('Principled BSDF')
        if not surface or not end:continue
        end.location=(920,270)
        em=node(tree,'ShaderNodeEmission',300,-140)
        em.inputs['Color'].default_value=(.637,.421,.297,1)
        em.inputs['Strength'].default_value=.81
        distance=node(tree,'ShaderNodeCameraData',-330,500)
        mapping=node(tree,'ShaderNodeMapRange',-40,500)
        mapping.inputs['From Min'].default_value=16.;mapping.inputs['From Max'].default_value=338
        mapping.inputs['To Min'].default_value=0;mapping.inputs['To Max'].default_value=.88
        join(tree,distance,'View Distance',mapping,'Value')
        mix=node(tree,'ShaderNodeMixShader',618,274)
        join(tree,mapping,0,mix,0);join(tree,surface,0,mix,1)
        join(tree,em,0,mix,2);join(tree,mix,0,end,'Surface')
    comp=bpy.data.node_groups.new('Ember Tide • highlights','CompositorNodeTree')
    scene.compositing_node_group=comp
    comp.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    layers=node(comp,'CompositorNodeRLayers',-510,60)
    glare=node(comp,'CompositorNodeGlare',-200,60)
    glare.inputs['Type'].default_value='Fog Glow'
    glare.inputs['Threshold'].default_value=1.12
    glare.inputs['Strength'].default_value=.54
    glare.inputs['Size'].default_value=.54
    dest=node(comp,'NodeGroupOutput',120,60)
    join(comp,layers,'Image',glare,'Image');join(comp,glare,'Image',dest,'Image')
    scene.frame_set(1)
    # An unobstructed material-colour preview is ready even without the render engine.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            space=area.spaces.active
            space.clip_end=2000;space.clip_start=.075
            space.region_3d.view_distance=15
            space.region_3d.view_location=(0,0,6)
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=15
            space.overlay.show_overlays=False
            space.shading.type='SOLID';space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True;space.shading.cavity_type='BOTH'
            space.shading.show_specular_highlight=True
    report('showcase ready',len(scene.objects),'objects')
