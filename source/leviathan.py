"""Heliarch. All wave-plate armour, lamellae and bridgework are modeled in local coordinates.
The mesh runs along +Y, allowing bend weights to be derived in the vertex shader."""
import bpy, math, random
from mathutils import Vector
from math import sin,cos,pi,sqrt
from mathutils.geometry import interpolate_bezier
def make_whale():
    random.seed(48)
    c=bpy.data.collections.new('Heliarch • Tide whale')
    bpy.context.scene.collection.children.link(c)
    root=bpy.data.objects.new('Whale',None)
    c.objects.link(root)
    ms=[]
    def material(name,tint,metal=.2,rough=.42,em=None):
        m=bpy.data.materials.new('Heliarch | '+name)
        m.use_nodes=True
        b=m.node_tree.nodes.get('Principled BSDF')
        b.inputs['Base Color'].default_value=(*tint,1)
        b.inputs['Metallic'].default_value=metal
        b.inputs['Roughness'].default_value=rough
        if em:
            b.inputs['Emission Color'].default_value=(*em[:3],1)
            b.inputs['Emission Strength'].default_value=em[-1]
        m.diffuse_color=(*tint,1)
        ms.append(m)
        return len(ms)-1
    INK=material('Deepwater',(.008,.019,.032),.39)
    BLUE=material('Lapis',(.02,.063,.088),.42)
    JADE=material('Patina',(.033,.126,.139),.45)
    PEARL=material('Shell',(.28,.395,.379),.24)
    GOLD=material('Gold leaf',(.85,.43,.091),.68,.32)
    FLAME=material('Sunfire',(1,.57,.18),.38,.26,(1,.48,.06,3.5))
    TEAL=material('Lumen',(.09,.75,1),.25,.24,(.045,.86,1,3.8))
    vs=[];fs=[];ids=[];sm=[]
    def vert(pt):
        vs.append(tuple(pt));return len(vs)-1
    def face(idx,kind,smooth=True,flip=False):
        fs.append(tuple(idx[::-1] if flip else idx))
        ids.append(kind);sm.append(smooth)
    def bridge(rows,kind,smooth=True,wrap=False,flip=False):
        for i,(a,b) in enumerate(zip(rows,rows[1:])):
            for j in range(len(a) if wrap else len(a)-1):
                e=(j+1)%len(a)
                mat=kind(i,j) if callable(kind) else kind
                face([a[j],b[j],b[e],a[e]],mat,smooth,flip)
    def pipe(points,radius,mat,n=6,flat=1):
        points=[Vector(p) for p in points]
        rows=[]
        axis=Vector((0,0,1))
        if abs((points[1]-points[0]).normalized().dot(axis))>.94:axis=Vector((1,0,0))
        for i,p in enumerate(points):
            tangent=(points[min(len(points)-1,i+1)]-points[max(0,i-1)]).normalized()
            across=tangent.cross(axis).normalized()
            axis=across.cross(tangent).normalized()
            row=[];r=radius[i] if hasattr(radius,'__len__') else radius
            for j in range(n):
                a=2*pi*j/n
                row.append(vert(p+(across*cos(a)+axis*sin(a)*flat)*r))
            rows.append(row)
        bridge(rows,mat,True,True)
        face(rows[0],mat,False);face(rows[-1],mat,False,True)
    def orb(x,y,z,a,b,d,mat,n=10):
        rows=[]
        for i in range(5):
            t=(i-2)*.75
            rows.append([vert((x+a*cos(t)*cos(j*2*pi/n),y+b*sin(t),z+d*cos(t)*sin(j*2*pi/n))) for j in range(n)])
        bridge(rows,mat,True,True)
        face(rows[0],mat);face(rows[-1],mat,True,True)
    # y, half width, half height, vertical centre line
    profile=[
      (-8.45,.078,.064,.18),(-7.85,.26,.22,.27),(-7.15,.37,.32,.24),(-6.3,.395,.375,.18),
      (-5.3,.49,.52,.13),(-4.4,.68,.69,.095),(-3.65,.89,.86,.04),(-2.8,1.14,1.053,.01),
      (-1.8,1.45,1.28,-.03),(-.8,1.72,1.44,0),(.3,1.91,1.535,0),(1.52,2.01,1.525,.025),
      (2.84,2.075,1.43,.079),(3.85,1.99,1.22,.12),(4.55,1.81,1,.165),(5.12,1.44,.72,.24),
      (5.57,.99,.49,.305),(5.84,.6,.32,.31),(6.01,.07,.04,.29)]
    def interpolate(profile,y):
        i=0
        while i<len(profile)-2 and y>profile[i+1][0]:i+=1
        a=profile[i];b=profile[i+1];pre=profile[max(0,i-1)];nxt=profile[min(len(profile)-1,i+2)]
        t=min(1,max(0,(y-a[0])/(b[0]-a[0])));t2=t*t;t3=t*t2
        return tuple((2*t3-3*t2+1)*a[k]+(t3-2*t2+t)*(b[k]-pre[k])*.5+(3*t2-2*t3)*b[k]+(t3-t2)*(nxt[k]-a[k])*.5 for k in range(1,len(a)))
    # Parameterize the surface by angle from the starboard waterline.
    def body(y,r,side=1,out=0):
        w,h,zc=interpolate(profile,y)
        return Vector((side*(w+out)*cos(r),y,zc+(h+out)*sin(r)))
    rows=[]
    for i in range(64):
        y=-8.45+i*14.46/63
        rows.append([vert(body(y,j*2*pi/32)) for j in range(32)])
    def belly(i,j):
        if 18<=j<=29:return PEARL if i>20 else BLUE
        return INK if j in [0,15,16,17,30,31] else BLUE
    bridge(rows,belly,True,True)
    face(rows[0],INK,False);face(rows[-1],BLUE,False,True)
    # Pleated throat and gilded scallops.
    for side in [-1,1]:
        for j in range(8):
            a=-.42-j*.148
            pts=[body(5.67-i*.395,a-.12*sin(i*pi/23),side,.022) for i in range(24)]
            pipe(pts,[.004+.038*sin(i*pi/23)**.66 for i in range(24)],JADE if j%3 else GOLD,5)
        for k in range(3):
            pts=[]
            for i in range(40):
                u=i/39
                y=5.97-(11.35-k*.8)*u
                pts.append(body(y,-.085-.225*sin(2.8*u)-.078*k,side,.029))
            pipe(pts,[.008+(.035 if k!=1 else .022)*sin(i*pi/39)**.47 for i in range(40)],(GOLD,FLAME,INK)[k],5)
        # Swept plates along the crown, each with a gilded aft rim.
        for k,(y0,y1) in enumerate([(4.19,5.93),(2.91,4.22),(1.55,2.96),(.24,1.58),(-1.02,.27),(-2.09,-.99),(-3.08,-2.06),(-3.99,-3.05),(-4.88,-3.96),(-5.69,-4.85),(-6.51,-5.66)]):
            rows=[]
            for u in [0,.027,.08,.41,.76,.949,1.]:
                row=[]
                for j in range(11):
                    a=j*.10+.32
                    if k<2:a+=.13
                    q=(j-5)*.2
                    y=y0+(y1-y0)*u-(.43-.12*sin(q*pi))*q*q*(1-(u if k==0 else 0))
                    out=(.108-.05*u)*(.6+.4*cos(q*1.1))
                    if u==0 or u==1:out=.004
                    row.append(vert(body(y,a,side,out)))
                rows.append(row)
            bridge(rows,lambda i,j:GOLD if i==1 or j==0 else INK if i==0 else (BLUE if k%3 else JADE),True,False,side<0)
            if k<7:
                pts=[body(y0+.138*(y1-y0)-(.43-.12*sin(q*pi))*q*q, a+.0,side,.126) for a,q in [(.48,-.73),(.61,-.48),(.78,-.15),(.94,.23),(1.16,.63)]]
                pipe(pts,[.007,.019,.023,.017,.007],TEAL,5)
        # Inlaid eyes beneath the side ridges.
        p=body(3.91,.073,side,.03)
        for mat,x,b,h in [(INK,.0,.44,.236),(GOLD,.058,.33,.157),(TEAL,.106,.27,.104),(INK,.128,.05,.114)]:
            orb(p.x+side*x,p.y,p.z,.085,b,h,mat,12)
        # Rows of luminescent pores.
        for i in range(27):
            q=i/26;y=5.69-q*11.7
            p=body(y,.12+.06*cos(q*pi*3),side,.024)
            sz=.018+.043*sin(q*pi)**.66
            if y<3.4 or y>4.36:
                orb(*p,sz,sz*1.23,sz,FLAME if i%3 else TEAL,5)
        # Coronal crest and a pair of curling whiskers.
        pts=[body(5.93-i*.45,1.46,side,.033) for i in range(24)]
        pipe(pts,[.018+.062*sin(i*pi/23) for i in range(24)],GOLD,6)
        for k in range(2):
            pts=[]
            for i in range(30):
                t=i/29;pts.append((side*(1.43+t*(3.62+k*.91)+.69*sin(t*pi)),4.91-t*(7+1.73*k),.07+(.41+.35*k)*sin(pi*t)-1.17*t))
            pipe(pts,[.07*(1-i/30)+.012 for i in range(30)],GOLD if k==0 else TEAL,6)
            orb(*pts[-1],.067,.12,.067,TEAL,6)
    # Convex flippers and forked, flexible flukes.
    def appendage(profile,side,tail=False):
        x0=profile[0][0];x1=profile[-1][0]
        def point(x,a,out=0):
            y,w,h,z=interpolate(profile,x)
            return Vector((x*side,y+(w+out)*cos(a),z+(h+out)*sin(a)))
        rows=[]
        for i in range(26):
            x=x0+(x1-x0)*i/25
            rows.append([vert(point(x,j*2*pi/12)) for j in range(12)])
        def mark(i,j):
            if j==0 or i in (16,17,22):return GOLD
            if j==11 or i==21:return TEAL
            if j<6:return BLUE if i<13 else JADE
            return PEARL if (i<16 and j>=7) else INK
        bridge(rows,mark,True,True,side>0)
        face(rows[0],BLUE,False,side>0)
        face(rows[-1],GOLD,False,side<0)
        for j in range(3):
            pts=[point(x0+(x1-x0)*i/18,4.1+j*.56,.02) for i in range(1,18)]
            pipe(pts,[.006+.017*sin(i*pi/16) for i in range(17)],FLAME if j==0 else GOLD,5)
        for i in [6,9,12,15,18]:
            x=x0+(x1-x0)*i/25
            p=point(x,3.25)
            l=.42 if tail else .85
            pipe([p,(p.x+.19*side,p.y-.23*l,p.z-.075),(p.x+.47*side,p.y-.57*l,p.z-.15),(p.x+.68*side,p.y-.98*l,p.z-.15)],[.096,.14,.093,.006],JADE if i%2 else GOLD,6,.6)
    for side in [-1,1]:
        appendage([(1.25,1.12,1.06,.36,-.37),(1.88,1.1,1.23,.35,-.34),(2.84,.77,1.21,.263,-.42),
                   (3.8,.14,1.12,.192,-.64),(4.97,-.76,.91,.14,-1.04),(6,-1.63,.63,.106,-1.36),
                   (6.85,-2.5,.39,.07,-1.41),(7.79,-3.65,.012,.019,-1.04)],side)
        appendage([(.012,-7.97,.47,.12,.23),(.33,-8.13,.88,.21,.22),(1.16,-8.02,.97,.22,.14),
                   (2.25,-8.42,.72,.157,-.02),(3.41,-8.96,.41,.09,.05),(4.26,-9.71,.015,.02,.32)],side,True)
    # Dorsal spikes. Tapered, curved in the direction of the current.
    for k in range(9):
        y=2.2-k*.93
        h=[.14,.26,.37,.67,1.52,.78,.45,.35,.21][k]
        p=body(y,pi/2,1,-.02)
        points=[(p.x,p.y-v*h*.71,p.z+h*(1.08*v-.085*v*v)) for v in (0,.19,.4,.67,.91,1)]
        pipe(points,[h*q for q in (.32,.28,.22,.14,.065,.009)],GOLD if k%2 else BLUE,8,1.3)
        pipe([(0,v[1]+h*o,v[2]) for v,o in zip(points,[.37,.33,.26,.16,.075,.01])],.028,FLAME,5)
    me=bpy.data.meshes.new('Tide whale • scales')
    me.from_pydata(vs,[],fs);me.update()
    for m in ms:me.materials.append(m)
    for poly,mat,smooth in zip(me.polygons,ids,sm):
        poly.material_index=mat;poly.use_smooth=smooth
    whale=bpy.data.objects.new('Tide whale • solar markings',me)
    c.objects.link(whale)
    whale.parent=root
    return root
