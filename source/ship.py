"""Kestrel 07 | original handmade sectional surface model for Ember Tide.
Coordinate system: longitudinal +Y, lateral X, up Z. One Blender unit is 1 m.
Each component is lofted or extruded from its own sections. Evaluated edge
fillets are baked. Material batches keep the glTF draw count low.
"""
import bpy
import bmesh
from math import sin, cos, pi, tau, sqrt
from mathutils import Vector

def make_ship():
    collection=bpy.data.collections.new('Kestrel 07')
    bpy.context.scene.collection.children.link(collection)
    pilot=bpy.data.objects.new('Ship',None)
    pilot.empty_display_size=.36
    collection.objects.link(pilot)
    def material(label,rgb,metal,rough,light=None):
        m=bpy.data.materials.new('K07 | '+label)
        m.use_nodes=True
        m.diffuse_color=(*rgb,1)
        m.metallic=metal
        m.roughness=rough
        p=m.node_tree.nodes.get('Principled BSDF')
        p.inputs['Base Color'].default_value=m.diffuse_color
        p.inputs['Metallic'].default_value=metal
        p.inputs['Roughness'].default_value=rough
        if light:
            p.inputs['Emission Color'].default_value=(*light[:3],1)
            p.inputs['Emission Strength'].default_value=light[3]
        return m
    pearl=material('Porcelain',(.94,.888,.795),.18,.26)
    snow=material('Ice satin',(.60,.67,.72),.41,.32)
    red=material('Cinnabar',(.86,.018,.008),.19,.255,(1,.012,.002,.085))
    deep=material('Oxide',(.27,.008,.004),.46,.3)
    black=material('Basalt',(.009,.014,.025),.31,.36)
    graphite=material('Graphite',(.055,.068,.091),.6,.32)
    steel=material('Gunmetal',(.153,.206,.24),.68,.28)
    alloy=material('Alloy',(.42,.465,.51),.77,.23)
    copper=material('Gold titanium',(.72,.324,.073),.6,.275)
    glass=material('Storm canopy',(.014,.067,.112),.53,.11)
    neon=material('Cold plasma',(.52,.97,1),.1,.18,(.14,.96,1,5.4))
    core=material('Ion core',(.86,.99,1),.1,.1,(.73,.98,1,7.8))
    blue=material('Electroluminescence',(.002,.36,.62),.15,.15,(.004,.61,1,2.55))
    tail=material('Navigation light',(1,.055,.007),.1,.14,(1,.024,.002,4.4))
    # Closed shells are made watertight independently, so mirrored lofts can
    # share the same winding. Open markings arrive wound toward the viewer.
    chunks={}
    def shell(m,verts,faces,b=0,smooth=False,closed=True):
        vs,fs=chunks.setdefault((m,b,smooth,closed),([],[]))
        idx=len(vs)
        vs.extend(verts)
        fs.extend([tuple(idx+j for j in f) for f in faces])
    def loft(m,rings,b=0,smooth=False):
        n=len(rings[0]); k=len(rings)
        verts=[p for r in rings for p in r]
        faces=[tuple(range(n-1,-1,-1)),tuple(range((k-1)*n,k*n))]
        faces += [(h*n+j,h*n+(j+1)%n,(h+1)*n+(j+1)%n,(h+1)*n+j)
                 for h in range(k-1) for j in range(n)]
        shell(m,verts,faces,b,smooth)
    def prism(m,pts,offset,b=0):
        loft(m,[pts,[Vector(p)+Vector(offset) for p in pts]],b)
    def decal(m,pts,n=(0,0,1)):
        if (Vector(pts[1])-Vector(pts[0])).cross(Vector(pts[2])-Vector(pts[0])).dot(Vector(n))<0:
            pts=pts[::-1]
        shell(m,pts,[tuple(range(len(pts)))],0,False,False)
    def stamp(m,fn,x,y,w,h,n=(0,0,1)):
        decal(m,[fn(x,y),fn(x+w,y),fn(x+w,y+h),fn(x,y+h)],n)
    def numeral(fn,m,n=(0,0,1)):
        # The number 07 is mapped onto different planes without fonts.
        def p(x,y):
            return fn(x+.14*y-.57,y-.5)
        outer=[(0,.1),(.1,0),(.4,0),(.5,.1),(.5,.9),(.4,1),(.1,1),(0,.9)]
        inner=[(.147,.175),(.172,.15),(.328,.15),(.353,.175),(.353,.825),(.328,.85),(.172,.85),(.147,.825)]
        for i in range(8):
            decal(m,[p(*outer[i-1]),p(*outer[i]),p(*inner[i]),p(*inner[i-1])],n)
        decal(m,[p(.566,1),p(1,1),p(1,.845),p(.566,.845)],n)
        decal(m,[p(.825,.845),p(1,.845),p(.747,0),p(.566,0)],n)
    def body(m,profile,rows,b=0,smooth=False):
        loft(m,[[(x+w*u,y,z+h*v) for u,v in profile] for x,y,z,w,h in rows],b,smooth)
    def tube(m,x,z,rows,n=36,b=0):
        loft(m,[[(x+r*cos(tau*j/n),y,z+r*sin(tau*j/n)) for j in range(n)] for y,r in rows],b,False)
    def collar(m,x,z,rows,n=36,arc=0,end=tau):
        # (longitudinal, radial) profile revolved around the Y axis
        span=end-arc
        k=n if abs(span-tau)<1e-6 else n+1
        v=[(x+r*cos(arc+span*j/n),y,z+r*sin(arc+span*j/n)) for j in range(k) for y,r in rows]
        a=len(rows)
        f=[(a*j+i,a*j+(i+1)%a,a*((j+1)%k)+(i+1)%a,a*((j+1)%k)+i) for j in range(n) for i in range(a)]
        if k>n: f+=[tuple(range(a)),tuple(range((k-1)*a,k*a))]
        shell(m,v,f)
    def box(m,x,y,z,w,d,h,b=0):
        prism(m,[(x+w*u/2,y+d*v/2,z-h/2) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],(0,0,h),b)
    octagon=[(-.64,1),(.64,1),(.92,.63),(1,.16),(.98,-.26),(.64,-.87),(.42,-1),(-.42,-1),(-.64,-.87),(-.98,-.26),(-1,.16),(-.92,.63)]
    # Main pressure cell. The dark shear band is visible between the fairings.
    body(black,octagon,[(0,-2.44,.033,.455,.201),(0,-1.67,.01,.728,.342),(0,-.22,.004,.798,.438),(0,1.03,-.023,.634,.355),(0,2.41,-.102,.435,.227),(0,3.9,-.139,.136,.104)],.037)
    body(steel,octagon,[(0,-2.61,-.056,.304,.077),(0,-1.88,-.231,.478,.099),(0,-.64,-.35,.57,.139),(0,1.44,-.247,.385,.15),(0,3.71,-.192,.123,.06)],.02)
    profile=[(-.61,1),(.61,1),(.86,.71),(1,.198),(.99,0),(-.99,0),(-1,.198),(-.86,.71)]
    # Porcelain rear fairing and race bib
    body(pearl,profile,[(0,-2.43,.135,.449,.142),(0,-2.18,.149,.58,.242),(0,-1.1,.183,.745,.352),(0,-.70,.185,.708,.34)],.025)
    def deck(x,y,h=.004):
        return (x,y,.391+(y+2.18)*.144/1.08+h)
    numeral(lambda x,y:deck(x*.57,-1.627+y*.836),black)
    for i in range(3):
        stamp(red,lambda x,y:deck(x+.065*(y+1.65),y),.311+.029*i,-1.38,.017,.151)
    stamp(red,deck,-.29,-2.118,.565,.033)
    # Cockpit shoulders, graphite glazing seal and a titanium gold reveal
    body(pearl,profile,[(0,-.664,.134,.704,.37),(0,.58,.09,.739,.34),(0,1.472,.023,.595,.293),(0,2.057,-.026,.477,.216)],.027)
    seat=[(-.35,1),(.35,1),(.73,.763),(.926,.355),(1,0),(-1,0),(-.926,.355),(-.73,.763)]
    base=[(-1.08,.46,.284,.093),(-.78,.42,.428,.254),(-.3,.39,.523,.383),(.29,.326,.55,.413),(.95,.244,.463,.318),(1.58,.177,.322,.19),(1.979,.166,.123,.057)]
    for m,w,z,h in [(black,1.118,-.046,.996),(copper,1.069,-.019,.987),(glass,1,0,1)]:
        body(m,seat,[(0,y,t+z,r*w,l*h) for y,t,r,l in base],.022,True)
    # Thin black roll hoop behind the windscreen
    body(graphite,seat,[(0,y,.399,.523,.392) for y in (-.343,-.286)],.009)
    # Red taper across the spear-like prow
    nose=[(0,2.095,-.026,.483,.21),(0,2.777,-.07,.375,.173),(0,3.71,-.122,.191,.113),(0,4.01,-.109,.111,.078)]
    body(pearl,profile,nose,.019)
    for a,q in zip(nose,nose[1:]):
        def stripe(row,i):
            x,y,z,w,h=row
            return (w*i,y,z+h+.004)
        decal(red,[stripe(a,-.43),stripe(a,.43),stripe(q,.43),stripe(q,-.43)])
    body(red,profile,[(0,3.999,-.178,.115,.153),(0,4.115,-.15,.063,.093)],.012)
    # Flush central rear marker
    body(graphite,octagon,[(0,-2.517,.075,.399,.142),(0,-2.379,.06,.482,.181)],.013)
    box(black,0,-2.532,.093,.702,.041,.131,.016)
    box(tail,0,-2.558,.108,.628,.017,.038,.006)
    for i in range(9):
        box(steel,(i-4)*.065,-2.542,.016,.023,.054,.053,.004)

    for side in (-1,1):
        # Engine support with exposed vents. The nacelles sit forward of the
        # rear wing roots, so the yaw silhouette remains split into three.
        s=side
        body(graphite,octagon,[(s*.72,-2.184,.076,.285,.131),(s*.865,-.826,.04,.522,.247),(s*.768,.934,.015,.397,.148),(s*.494,2.377,-.079,.109,.07)],.027)
        body(steel,profile,[(s*.704,-1.967,.095,.131,.145),(s*.814,-.67,.19,.191,.19),(s*.75,.895,.08,.233,.115),(s*.502,2.32,-.078,.098,.056)],.015)
        for i in range(8):
            box(alloy,s*(.713+.013*i),-1.926+.136*i,.263+.015*i,.196,.067,.058,.009)
        # White lateral splitter and prow running lights
        body(pearl,profile,[(s*.966,.25,.015,.236,.302),(s*.869,1.039,-.038,.261,.247),(s*.531,2.438,-.123,.123,.153),(s*.34,3.116,-.136,.065,.074)],.013)
        body(red,octagon,[(s*1.072,.44,-.015,.159,.08),(s*.684,2.127,-.119,.129,.068),(s*.301,3.42,-.149,.062,.041)],.013)
        body(neon,octagon,[(s*.783,1.95,-.088,.035,.025),(s*.437,3.049,-.115,.025,.014)],.005)
        # Nacelle, induction fan and inlet lip.
        x=s*1.25; z=.03
        tube(graphite,x,z,[(-2.586,.446),(-2.23,.457),(-.295,.482),(.442,.416),(.783,.369)],32)
        collar(alloy,x,z,[(.598,.428),(.793,.401),(.84,.361),(.824,.344),(.692,.349)],32)
        tube(black,x,z,[(.77,.355),(.792,.355)],32)
        for i in range(15):
            a=tau*i/15
            verts=[(x+r*cos(a+q),y,z+r*sin(a+q)) for r,q,y in [(.125,0,.821),(.332,.141,.833),(.332,.397,.81),(.125,.351,.8)]]
            decal(steel,verts,(0,1,0))
        tube(red,x,z,[(.79,.14),(.863,.122),(.996,.03)],24)
        collar(copper,x,z,[(.754,.412),(.804,.405),(.82,.386),(.772,.391)],32)
        # A segmented ivory jacket is lofted over the titanium pressure skin.
        def sleeve(m,rows):
            body(m,octagon,[(x,y,z,r,r*.975) for y,r in rows],.021)
        sleeve(pearl,[(-2.347,.476),(-2.139,.502),(-1.977,.508)])
        sleeve(red,[(-1.955,.513),(-1.66,.527)])
        sleeve(pearl,[(-1.631,.525),(-.821,.545),(-.433,.531)])
        sleeve(red,[(-.406,.53),(-.301,.529)])
        sleeve(pearl,[(-.277,.528),(.21,.492),(.569,.435),(.653,.409)])
        for i in range(5):
            y=-1.453+i*.139
            box(black,s*1.159,y,z+.519+(y+1.45)*.024,.319,.093,.022,.008)
            box(steel,s*1.159,y+.024,z+.527+(y+1.45)*.024,.285,.027,.022,.006)
        # Thermal collar, split vanes and luminous nested annuli.
        collar(black,x,z,[(-2.31,.486),(-2.584,.51),(-2.853,.446),(-2.894,.392),(-2.726,.315),(-2.335,.347)],40)
        collar(copper,x,z,[(-2.356,.49),(-2.398,.51),(-2.469,.514),(-2.469,.485),(-2.356,.465)],40)
        collar(blue,x,z,[(-2.484,.505),(-2.484,.518),(-2.533,.521),(-2.533,.49)],40)
        for i in range(20):
            a=tau*i/20
            collar(steel if i%2 else graphite,x,z,[(-2.561,.528),(-2.653,.532),(-2.838,.48),(-2.9,.453),(-2.896,.409),(-2.748,.407),(-2.57,.483)],3,a+.023,a+.292)
        collar(alloy,x,z,[(-2.82,.415),(-2.918,.409),(-2.926,.365),(-2.85,.366)],40)
        collar(neon,x,z,[(-2.819,.368),(-2.927,.364),(-2.925,.332),(-2.826,.324)],40)
        collar(steel,x,z,[(-2.834,.337),(-2.917,.323),(-2.871,.291),(-2.778,.28)],40)
        tube(blue,x,z,[(-2.845,.315),(-2.781,.319)],40)
        tube(neon,x,z,[(-2.865,.258),(-2.822,.269)],40)
        tube(core,x,z,[(-2.892,.193),(-2.841,.211)],40)
        # Fin plane coordinates. The fins cant outboard and have broad roots.
        def fin(y,t,d=0):
            return (s*(1.39+.433*t+d),y,.414+t)
        def fin_plate(m,uv,w,b):
            prism(m,[fin(y,t,-w/2) for y,t in uv],(s*w,0,0),b)
        fin_plate(black,[(-2.511,-.058),(-1.98,.174),(-.611,.12),(-.6,-.08)],.192,.024)
        fin_plate(pearl,[(-2.49,.047),(-2.706,.691),(-2.264,.691),(-.706,.079),(-.673,.041)],.117,.017)
        fin_plate(red,[(-2.713,.688),(-2.824,.989),(-2.634,.989),(-2.247,.688)],.115,.012)
        fin_plate(graphite,[(-1.952,.524),(-1.213,.24),(-.662,.109),(-.683,.069)],.126,.01)
        for k in (-1,1):
            fn=lambda y,t:fin(y,t,k*.061)
            nn=(k*s,0,-k*.433)
            decal(red,[fn(-2.466,.068),fn(-2.665,.665),fn(-2.572,.665),fn(-2.124,.068)],nn)
            numeral(lambda u,v:fn(-2.081+k*s*u*.345,.364+v*.305),black,nn)
        # Gull wings are laid out with a linear sweep. Each slat is an
        # independent tapered airfoil; their visible gaps expose spars.
        def point(a,v,w=0):
            return (s*a,.426-1.437*(a-1.51)-v*(2.336-.768*(a-1.51)),.033+.096*(a-1.51)+w)
        def feather(m,a0,a1,v0,v1,h,w,b):
            def section(a):
                l=(v1-v0); k=1.0-.263*(a-1.51)
                return [point(a,v0+l*t,h+w*q*k) for t,q in [(0,-.05),(.063,.65),(.191,1),(.77,.74),(1,.114),(.924,-.429),(.33,-.623),(.061,-.36)]]
            loft(m,[section(a0),section(a1)],b)
        feather(black,1.479,3.224,-.016,1.024,-.059,.122,.022)
        feather(pearl,1.58,2.373,-.035,.777,.031,.138,.015)
        feather(red,2.392,2.505,-.035,.777,.031,.138,.011)
        feather(pearl,2.528,2.689,-.035,.777,.031,.138,.011)
        feather(red,2.707,3.092,-.035,.777,.031,.138,.013)
        feather(steel,1.607,3.103,.797,.999,-.003,.126,.011)
        feather(pearl,1.635,2.306,.784,.997,.053,.09,.012)
        feather(graphite,2.326,3.114,.789,.997,.033,.077,.009)
        # Sweep insignia laid directly onto the upper airfoil.
        def enamel(a,v):
            grade=1-.26*((v+.035)/.812-.191)/(.77-.191)
            return point(a,v,.039+.138*grade*(1-.263*(a-1.51)))
        for j,m in enumerate((red,graphite,graphite)):
            v=.16+j*.092
            decal(m,[enamel(1.896,v+.083),enamel(2.307-j*.066,v),
                      enamel(2.278-j*.066,v+.06),enamel(1.916,v+.147)])
        for j in range(7):
            p=1.912+j*.055
            decal(steel,[enamel(p,.522),enamel(p+.03,.522),enamel(p+.03,.566),enamel(p,.566)])
        for a,b in [(1.882,2.296),(2.336,2.889),(2.927,3.076)]:
            loft(neon,[[point(q,1.012,z0) for z0 in (.03,-.022)]+[point(q,1.043,z0) for z0 in (-.022,.03)] for q in (a,b)],.006)
        # Upturned red tip with a thin white outer skeg.
        body(black,octagon,[(s*3.236,-3.384,.364,.069,.101),(s*3.13,-2.689,.227,.136,.164),(s*3.022,-1.839,.168,.076,.072)],.015)
        body(red,profile,[(s*3.27,-3.428,.381,.042,.124),(s*3.167,-2.789,.293,.142,.128),(s*3.023,-1.66,.156,.045,.091)],.014)
        body(pearl,octagon,[(s*3.309,-3.289,.342,.036,.086),(s*3.269,-2.819,.251,.044,.105),(s*3.105,-1.927,.19,.037,.081)],.009)
        box(tail,s*3.264,-3.425,.419,.082,.033,.035,.007)
    # Bake edge highlights and merge by material. No dependency on user
    # selections, object mode operators or the active collection.
    deps=bpy.context.evaluated_depsgraph_get()
    batches={}
    for (m,b,smooth,closed),(vs,fs) in chunks.items():
        me=bpy.data.meshes.new('K07 component')
        me.from_pydata(vs,[],fs)
        me.update()
        if closed:
            bm=bmesh.new()
            bm.from_mesh(me)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            bm.to_mesh(me)
            bm.free()
        if smooth:
            for f in me.polygons: f.use_smooth=True
        piece=bpy.data.objects.new('K07 component',me)
        collection.objects.link(piece)
        if b:
            mod=piece.modifiers.new('Machined edges','BEVEL')
            mod.width=b
            mod.segments=2
            mod.limit_method='ANGLE'
            mod.angle_limit=.34
            mod.use_clamp_overlap=True
        deps.update()
        obj=piece.evaluated_get(deps)
        baked=obj.to_mesh()
        vv,ff,sm=batches.setdefault(m,([],[],[]))
        idx=len(vv)
        vv.extend(v.co.copy() for v in baked.vertices)
        ff.extend(tuple(i+idx for i in f.vertices) for f in baked.polygons)
        sm.extend(f.use_smooth for f in baked.polygons)
        obj.to_mesh_clear()
        bpy.data.objects.remove(piece,do_unlink=True)
        bpy.data.meshes.remove(me)
    for m,(vs,fs,sm) in batches.items():
        me=bpy.data.meshes.new(m.name)
        me.from_pydata(vs,[],fs)
        me.update()
        me.materials.append(m)
        for p,q in zip(me.polygons,sm):p.use_smooth=q
        obj=bpy.data.objects.new(m.name,me)
        collection.objects.link(obj)
        obj.parent=pilot
    return pilot
