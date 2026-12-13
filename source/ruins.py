"""Sun cult architecture.  All sizes are in Blender units.  Z is up."""
from math import pi, sin, cos, hypot
from random import Random
import bpy

ASH, SLATE, AZURITE, GILT, BRASS, FIRE, CORONA = range(7)
TAU=2*pi

def _materials():
    result=[]
    for name, colour, metal, rough, glow in [
        ('Obsidian', (.012,.022,.031),.23,.49,None),
        ('Basalt', (.043,.07,.088),.28,.55,None),
        ('Malachite', (.077,.133,.15),.36,.39,None),
        ('Electrum', (.89,.47,.126),.74,.29,(1.,.36,.036,.18)),
        ('Bronze', (.375,.173,.062),.7,.45,None),
        ('Solar glass', (1.,.455,.05),.39,.28,(1.,.235,.016,3.6)),
        ('Corona', (1.,.93,.49),.18,.31,(1.,.665,.203,5.2))
    ]:
        m=bpy.data.materials.new('Ruins | '+name)
        m.diffuse_color=(*colour,1.)
        m.use_nodes=True
        node=m.node_tree.nodes.get('Principled BSDF').inputs
        node['Base Color'].default_value=(*colour,1.)
        node['Roughness'].default_value=rough
        node['Metallic'].default_value=metal
        if glow:
            node['Emission Color'].default_value=(*glow[:3],1.)
            node['Emission Strength'].default_value=glow[3]
        result.append(m)
    return result

class _Builder:
    """Closed swept profiles, batched per finish for instancing in the game."""
    def __init__(self):
        self.parts=[([],[]) for i in range(7)]

    def finish(self,name,materials):
        collection=bpy.data.collections.new(name)
        bpy.context.scene.collection.children.link(collection)
        root=bpy.data.objects.new(name,None)
        collection.objects.link(root)
        for material,(v,f) in zip(materials,self.parts):
            if not f: continue
            key=name+' - '+material.name.partition('| ')[2]
            mesh=bpy.data.meshes.new(key)
            mesh.from_pydata(v,[],f)
            mesh.materials.append(material)
            mesh.update()
            obj=bpy.data.objects.new(key,mesh)
            collection.objects.link(obj)
            obj.parent=root
        return root

    def sweep(self,m,profile,loop=False):
        vs,fs=self.parts[m]
        start=len(vs)
        n=len(profile[0])
        for p in profile: vs.extend(p)
        for i in range(len(profile)-(0 if loop else 1)):
            prev=start+i*n
            nxt=start+((i+1)%len(profile))*n
            for j in range(n):
                k=(j+1)%n
                fs.append((prev+j,prev+k,nxt+k,nxt+j))
        if not loop:
            fs.extend([tuple(reversed(range(start,start+n))),tuple(range(len(vs)-n,len(vs)))])

    def plate(self,m,y,d,points,bevel=0.):
        # XZ contour, centroid bevel
        if sum(x*q-z*p for (x,z),(p,q) in zip(points,points[1:]+[points[0]]))>0:
            points=list(reversed(points))
        lo=y-.5*d
        hi=y+.5*d
        def section(t): return [(x,t,z) for x,z in points]
        if bevel:
            cx=sum(x for x,z in points)/len(points)
            cz=sum(z for x,z in points)/len(points)
            def inner(t): return [(x+(cx-x)*bevel,t,z+(cz-z)*bevel) for x,z in points]
            b=d*min(.24,bevel)
            self.sweep(m,[inner(lo),section(lo+b),section(hi-b),inner(hi)])
        else: self.sweep(m,[section(lo),section(hi)])

    def ray(self,m,a,y,d,shape,cx=0.,cz=0.,b=0.):
        c,s=cos(a),sin(a)
        self.plate(m,y,d,[(cx+r*c-t*s,cz+r*s+t*c) for r,t in shape],b)

    def arc(self,m,r,R,y,d,n=32,a=0.,b=TAU,cx=0.,cz=0.,bevel=0.):
        lo=y-.5*d
        hi=y+.5*d
        if bevel:
            h=min((R-r)*.40,bevel)
            t=min(d*.4,bevel)
            profile=[(r+h,lo),(R-h,lo),(R,lo+t),(R,hi-t),(R-h,hi),(r+h,hi),(r,hi-t),(r,lo+t)]
        else:
            profile=[(r,lo),(R,lo),(R,hi),(r,hi)]
        closed=abs(b-a-TAU)<1e-7
        rings=[]
        for i in range(n+(0 if closed else 1)):
            angle=a+(b-a)*i/n
            c,s=cos(angle),sin(angle)
            rings.append([(cx+radius*c,depth,cz+radius*s) for radius,depth in profile])
        self.sweep(m,rings,closed)

    def pier(self,m,x,y,z,top,w,d,W=None,D=None,cut=.15,slant=0.,lean=0.,bevel=0.):
        W=w if W is None else W
        D=d if D is None else D
        def section(width,depth,height,tilt=0,shift=0):
            i,j=width/2,depth/2
            k=min(width,depth)*cut
            points=[(-i,-j),(i,-j),(i,j),(-i,j)] if not cut else [
                (-i+k,-j),(i-k,-j),(i,-j+k),(i,j-k),(i-k,j),(-i+k,j),(-i,j-k),(-i,-j+k)]
            return [(x+px+shift,y+py,height+tilt*px) for px,py in points]
        profile=[section(w,d,z)]
        if bevel:
            profile.append(section(W,D,top-bevel,slant,lean))
            profile.append(section(W-bevel*2,D-bevel*2,top,slant,lean))
        else:
            profile.append(section(W,D,top,slant,lean))
        self.sweep(m,profile)

    def shard(self,seed,m,x,y,z,r,h,angle=0.):
        n=seed.choice([4,5,6])
        rings=[]
        a=seed.random()
        dr=[seed.uniform(.7,1.16) for _ in range(n)]
        for height,rad in [(-.5,.24),(-.28,1),(.36,.83),(.5,.16)]:
            ring=[]
            for i in range(n):
                u=a+TAU*i/n
                dx=cos(u)*r*rad*dr[i]
                dy=sin(u)*r*rad*dr[i]
                dz=h*(height+(.0 if abs(height)==.5 else seed.uniform(-.12,.12)))
                ring.append((x+cos(angle)*dx-sin(angle)*dz,y+dy,z+sin(angle)*dx+cos(angle)*dz))
            rings.append(ring)
        self.sweep(m,rings)

def _gate(g):
    # Bright inner lip.  The tangent to each planar facet is exactly one unit
    # from the centre. Outer segmented masonry parallels the temple arch.
    g.arc(CORONA,1/cos(pi/120),1.031,0,.138,120)
    g.arc(FIRE,1.027,1.054,0,.155,80)
    g.arc(ASH,1.048,1.137,0,.128,80)
    g.arc(GILT,1.053,1.061,-.081,.023,80)
    for i in range(16):
        a=i*pi/8
        start,end=a-pi/16+.013,a+pi/16-.013
        R=[1.201,1.164,1.213,1.164][i%4]
        depth=.196 if i%2==0 else .179
        m=SLATE if i%2 else AZURITE
        g.arc(m,1.069,R,0,depth,5,start,end,bevel=.012)
        g.arc(BRASS,R-.023,R+.004,0,depth+.007,4,start+.006,end-.006)
        g.arc(GILT,R-.015,R-.006,-depth*.5-.004,.009,4,start+.011,end-.011)
        # Gold settings straddle the shadow joints.
        j=a+pi/16
        g.ray(GILT,j,0,.163,[(1.064,-.016),(1.16,-.011),(1.19,0),(1.16,.011),(1.064,.016)])
        if i%2:
            # Concentric dashes like a celestial astrolabe
            g.arc(CORONA,1.096,1.113,-.091,.01,4,a-.117,a+.117)
            for k in [-1,1]:
                g.ray(GILT,a+k*.139,-.093,.011,[(1.088,-.01),(1.131,-.01),(1.131,.01),(1.088,.01)])
            continue
        if i%4==0:
            g.ray(ASH,a,0,.218,[(1.045,0),(1.16,-.129),(1.222,-.094),(1.262,0),(1.222,.094),(1.16,.129)],b=.083)
            for k,m in [(0,CORONA),(.056,FIRE)]:
                g.ray(m,a,-.111,.016,[(1.059+k,0),(1.145+k,-.078),(1.19+k,-.078),(1.105+k,0),(1.19+k,.078),(1.145+k,.078)])
        else:
            # Four blades taper to freestanding vanes.
            g.ray(ASH,a,0,.242,[(1.065,0),(1.154,-.106),(1.30,-.105),(1.514,-.027),(1.277,.104),(1.164,.104)],b=.09)
            g.ray(GILT,a,-.005,.251,[(1.21,-.086),(1.297,-.093),(1.55,-.025),(1.375,-.037)])
            g.ray(BRASS,a,-.005,.249,[(1.206,.09),(1.276,.09),(1.502,-.01),(1.295,.044)])
            g.ray(CORONA,a,-.124,.015,[(1.082,0),(1.191,-.034),(1.422,-.019),(1.19,.034)])
            for k in [-1,1]:
                g.ray(GILT,a+k*.112,0,.139,[(1.17,-.025),(1.23,-.027),(1.332,-.001),(1.263,.013),(1.17,.015)])

def _sun(g,x,y,z,r,n=12):
    # The punctured disc is the only repeating sign on all three structures.
    g.arc(BRASS,.72*r,r,y,.17*r,16,cx=x,cz=z)
    g.arc(FIRE,.775*r,.91*r,y-.089*r,.031*r,16,cx=x,cz=z)
    g.arc(GILT,.32*r,.39*r,y-.013*r,.098*r,10,cx=x,cz=z)
    g.plate(CORONA,y-.06*r,.13*r,[(x,z+r*.29),(x+r*.108,z),(x,z-.29*r),(x-r*.108,z)])
    for i in range(n):
        L=1.51 if i%(n//4)==0 else 1.23
        g.ray(GILT,TAU*i/n,y,.12*r,[(.97*r,-.049*r),(L*r,0),(.97*r,.049*r)],x,z)

def _spire(g):
    rng=Random(218)
    # Square octagonal base with bronze reveal between courses.
    for m,lo,hi,w,d,W,D in [
        (SLATE,0,1.06,3.38,2.97,2.75,2.72),
        (ASH,1.02,2.03,2.47,2.28,2.42,2.26),
        (BRASS,1.19,1.34,2.74,2.63,2.73,2.61),
        (GILT,1.33,1.38,2.67,2.55,2.67,2.55),
        (SLATE,1.49,1.96,2.75,2.52,2.70,2.48),
        (AZURITE,1.92,2.42,2.70,2.48,2.37,2.29),
        (ASH,2.38,4.76,2.17,2.03,2.01,1.86),
        (FIRE,2.40,2.46,2.25,2.09,2.24,2.08)]:
        g.pier(m,0,0,lo,hi,w,d,W,D,.19,bevel=.048 if hi-lo>.2 else 0)
    for i in range(16):
        a=TAU*(i+.15)/16
        h=rng.uniform(.55,2.05)
        g.shard(rng,rng.choice([ASH,SLATE,SLATE,AZURITE]),1.53*cos(a),1.21*sin(a),h*.57,rng.uniform(.23,.55),h,.21*sin(a))
    # Offset blades shear apart at the summit. Secondary struts visible
    # from both sides, with apertures between them and the central shaft.
    g.pier(ASH,0,0,4.55,9.23,1.79,1.65,1.49,1.42,.15,slant=.32,bevel=.064)
    g.pier(SLATE,0,.13,8.96,11.44,.79,.95,.57,.72,.18,slant=1.18,bevel=.04)
    g.pier(GILT,0,.13,11.43,11.60,.55,.70,.52,.67,.18,slant=1.18,bevel=.027)
    g.pier(ASH,0,.13,9.37,11.37,.91,.088,.65,.068,.07,slant=1.18)
    for s in [-1,1]:
        peak=9.43+.82*s
        g.pier(SLATE,.792*s,0,2.05,peak,.73,2.18,.582,1.72,.194,slant=-.86*s,lean=.147*s,bevel=.053)
        g.pier(BRASS,.939*s,0,peak-.05,peak+.12,.58,1.721,.58,1.732,.20,slant=-.86*s)
        g.pier(GILT,.939*s,0,peak+.115,peak+.156,.57,1.73,.57,1.721,.2,slant=-.86*s)
        g.pier(AZURITE,.939*s,0,peak+.153,peak+.59,.53,1.65,.48,1.48,.2,slant=-.86*s,bevel=.045)
        p=6.92+s*.46
        g.pier(ASH,1.21*s,0,1.73,p,.494,1.45,.474,1.24,.14,slant=-1.54*s,bevel=.052)
        g.pier(BRASS,1.21*s,0,p+.113,p+.219,.458,1.21,.458,1.21,.14,slant=-1.54*s)
        g.pier(SLATE,1.21*s,0,p+.314,p+.814,.449,1.2,.39,1.15,.14,slant=-1.54*s,bevel=.037)
        # Inset gold channels on the narrow sides
        g.pier(BRASS,1.451*s,0,2.12,p-.70,.024,.623,.024,.589,0)
        g.pier(FIRE,1.467*s,0,2.24,p-.84,.02,.098,.02,.081,0)
        g.pier(GILT,1.469*s,0,p-.71,p-.63,.025,.652,cut=0)
        for j in [-1,1]:
            g.pier(GILT,1.46*s,.286*j,2.17,p-.74,.026,.036,cut=0)
            g.pier(AZURITE,.776*s,1.056*j,2.14,peak-.575,.35,.207,.265,.17,.17,slant=-1.26*s,lean=.143*s,bevel=.03)
            g.pier(GILT,.776*s,1.171*j,2.32,peak-.72,.048,.047,.042,.033,0,lean=.137*s)
            for k in range(5):
                z=3.66+k*.166
                g.pier(BRASS if k!=2 else FIRE,.801*s,1.051*j,z,z+.074,.44,.293,cut=.16)
    for s in [-1,1]:
        # Sun oracle and suspended pendulum
        g.plate(ASH,s*1.042,.13,[(-.59,3.15),(0,2.5),(.59,3.15),(.59,7.62),(0,8.32),(-.59,7.62)],.052)
        g.plate(SLATE,s*1.108,.074,[(-.52,3.22),(0,2.69),(.52,3.22),(.52,7.53),(0,8.23),(-.52,7.53)],.047)
        g.plate(BRASS,s*1.16,.06,[(-.125,3.31),(0,2.85),(.125,3.31),(.125,6.41),(0,6.65),(-.125,6.41)])
        g.plate(FIRE,s*1.197,.027,[(-.042,3.41),(0,3.12),(.042,3.41),(.042,6.46),(-.042,6.46)])
        for q in [-1,1]:
            x=.407*q
            g.pier(GILT,x,s*1.152,3.30,6.46,.036,.04,cut=0)
            for j in range(4):
                z=5.6+j*.164
                g.plate(GILT if j%2 else FIRE,s*1.167,.027,[(q*.16,z),(q*.37,z+.143),(q*.37,z+.214),(q*.16,z+.071)])
        for z,r in [(3.78,.11),(4.21,.18),(4.70,.12)]:
            for m,k in [(GILT,1.),(ASH,.65)]:
                g.plate(m,s*(1.253-k*.031),.024,[(-r*k,z),(0,z+1.56*r*k),(r*k,z),(0,z-1.56*r*k)])
        _sun(g,0,s*1.215,7.087,.436)
        g.plate(GILT,.52*s,.04,[(0,9.31),(-.054,9.42),(-.054,11.18),(.054,11.29),(.054,9.42)])
    # A levitating tip fragment and its dust
    g.shard(rng,GILT,.194,.04,12.27,.087,.38,-.081)
    for j in range(21):
        s=rng.choice([-1,1])
        r=rng.uniform(.041,.166)
        g.shard(rng,rng.choice([BRASS,SLATE,SLATE,ASH,GILT]),s*rng.uniform(.65,1.94),rng.uniform(-.73,.93),rng.uniform(8.74,11.7),r,r*rng.uniform(1.5,4),rng.uniform(-.34,.34))

def _temple(g):
    rng=Random(9425)
    z=7.65
    # A broken hour dial. Nineteen voussoirs, two of them separated by
    # small faults, surround a clean 13.2 by 14.25 clearance.
    for i in range(-9,10):
        a=pi/2+i*pi/19
        l=a-pi/38
        u=a+pi/38
        drift={-6:.32,-5:.171,3:.29,7:.092}.get(i,0)
        j=abs(i)
        R=8.77+(.21 if j%3==0 else 0)+drift
        depth=2.94-rng.uniform(.02,.21)
        g.arc(ASH,6.59+drift,7.76+drift,0,2.21,3,l+.005,u-.005,cz=z,bevel=.097)
        g.arc(BRASS,6.71+drift,7.08+drift,0,2.31,3,l+.009,u-.009,cz=z,bevel=.065)
        g.arc(FIRE,6.768+drift,6.872+drift,0,2.343,3,l+.013,u-.013,cz=z)
        g.arc(SLATE if j%3 else AZURITE,7.03+drift,R,0,depth,3,l+.003,u-.003,cz=z,bevel=.109)
        g.arc(GILT,R-.217,R-.115,0,depth+.023,3,l+.018,u-.018,cz=z)
        if j==0: continue
        g.ray(ASH,a,0,depth+.16,[(7.174+drift,0),(7.73+drift,-.36),(R+.214,-.43),(R+.37,0),(R+.214,.43),(7.73+drift,.36)],cz=z,b=.092)
        g.ray(GILT,a,0,depth+.19,[(7.348+drift,0),(7.78+drift,-.171),(R+.278,0),(7.78+drift,.171)],cz=z)
        g.ray(CORONA if j%3==0 else BRASS,a,0,depth+.237,[(7.5+drift,0),(7.794+drift,-.103),(R-.195,0),(7.794+drift,.103)],cz=z)
        if j<=5:
            g.arc(BRASS,R+.432,R+.55,0,.645,3,l+.011,u-.011,cz=z)
            g.arc(GILT,R+.682,R+.734,0,.386,3,l+.004,u-.004,cz=z)
            L=2.86 if j in [1,3] else 1.37
            g.ray(SLATE,a,0,1.15,[(R+.735,-.377),(R+L-.474,-.234),(R+L,0),(R+L-.474,.234),(R+.735,.377)],cz=z,b=.071)
            g.ray(GILT,a,0,1.17,[(R+.875,-.126),(R+L-.19,0),(R+.875,.126)],cz=z)
    # Gilded keystone, the black sun and its floating aureole
    g.plate(ASH,0,3.26,[(-1.33,15.33),(0,14.51),(1.33,15.33),(.686,16.85),(-.686,16.85)],.107)
    g.plate(GILT,0,3.337,[(-1.144,15.37),(0,14.74),(1.144,15.37),(0,15.046)])
    g.arc(BRASS,1.294,1.414,0,.58,24,cx=0,cz=16.254)
    g.arc(ASH,.062,1.163,0,3.874,24,cx=0,cz=16.254,bevel=.141)
    for s in [1,-1]:
        _sun(g,0,2.062*s,16.254,1.045,16)
    g.arc(GILT,.81,.893,0,.561,24,cx=0,cz=19.917)
    g.arc(FIRE,.723,.767,0,.354,24,cx=0,cz=19.917)
    g.plate(CORONA,0,.277,[(0,19.487),(.166,19.917),(0,20.347),(-.166,19.917)])
    for i in range(12):
        g.ray(GILT,TAU*i/12,0,.2,[(.877,-.046),(1.5 if i%3==0 else 1.088,0),(.877,.046)],cz=19.917)
    for s in [-1,1]:
        # Receding towers on either side create a sawtoothed skyline.
        for j in range(3):
            x=s*(8.35+2.74*j)
            y=[0,1.436,2.937][j]
            H=[9.38,14.41+s*.55,8.35-s*1.4][j]
            w=[3.386,2.39,1.87][j]
            d=[4.18,3.47,2.79][j]
            for m,lo,hi,W,D,U,V in [
                (SLATE,0,1.81,w+(.09 if j==0 else 1.025),d+1.165,w,d+.41),
                (ASH,1.788,H,w,d,w-.213,d-.572),
                (BRASS,1.813,2.146,w+.12,d+.23,w+.067,d+.23),
                (AZURITE,2.328,2.683,w+.121,d+.314,w-.017,d+.264),
                (SLATE,H-1.241,H-.732,w+.04,d,w+.014,d),
                (GILT,H-.746,H-.622,w+.071,d+.087,w+.071,d+.087),
                (SLATE,H-.534,H-.038,w+.04,d,w+.026,d),
                (AZURITE,H-.045,H+.355,w+.026,d,w-.244,d-.482)]:
                g.pier(m,x,y,lo,hi,W,D,U,V,.158,bevel=.063 if hi-lo>.375 else 0)
            # Front lintel tablet and pendant
            face=y-d/2
            g.pier(SLATE,x,face,2.636,H-1.215,w*.681,.666,w*.623,.611,.125,bevel=.07)
            g.pier(BRASS,x,face-.297,2.798,H-1.338,w*.457,.21,w*.396,.173,.116,bevel=.05)
            g.pier(ASH,x,face-.39,2.965,H-1.427,w*.39,.134,w*.334,.114,.125)
            for q in [-1,1]:
                g.pier(GILT,x+q*w*.288,face-.319,2.85,H-1.335,.06,.089,cut=0)
            length=H-1.68 - (w*.21 if j else .652)
            g.plate(FIRE,face-.481,.083,[(x,3.168),(x-.059,3.887),(x-.052,length-.907),(x,length-.529),(x+.056,length-.907),(x+.059,3.887)])
            for f in [0,.42,.84]:
                u=3.813+f
                g.plate(GILT,face-.519,.049,[(x,u),(x-.278,u+.247),(x-.278,u+.38),(x,u+.133),(x+.278,u+.38),(x+.278,u+.247)])
            if j:
                _sun(g,x,face-.593,H-2.316,w*.265)
                g.pier(SLATE,x,y,H+.356,H+2.72,w*.765,d*.716,w*.583,d*.528,.163,-.884*s,bevel=.083)
                g.pier(GILT,x,y,H+2.802,H+3.083,w*.554,d*.51,w*.538,d*.503,.151,-.884*s,bevel=.037)
                g.pier(ASH,x,y,H+3.216,H+4.517,w*.532,d*.5,.102,.188,.133,-.884*s)
                g.pier(GILT,x+1.018*s,y-.064,H,H+2.387,.31,.41,.063,.227,.139)
                g.pier(SLATE,x-1.044*s,y+.147,H,H+1.633,.43,.63,.373,.465,.139,-.883*s)
            else:
                # Vertical guide lights continue the inner circular reveal
                g.pier(BRASS,6.769*s,-.178,0,7.688,.263,2.62,cut=.091)
                g.pier(FIRE,6.783*s,-.254,0,7.684,.142,2.621,cut=.072)
                _sun(g,x,face-.593,H-2.326,.711)
                g.pier(SLATE,x+.315*s,.417,H+.3,H+2.103,w*.598,d*.67,w*.445,d*.53,.145,-1.45*s,bevel=.086)
                g.pier(BRASS,x+.315*s,.417,H+2.274,H+2.463,w*.427,d*.506,w*.427,d*.506,.143,-1.45*s)
        for j in range(8):
            x=s*rng.uniform(7.96,14.54)
            y=rng.choice([-1,1])*rng.uniform(1.13,2.764)
            r=rng.uniform(.16,.807)
            H=rng.uniform(1.28,4.482)
            g.shard(rng,rng.choice([ASH,SLATE,AZURITE]),x,y,H*.61,r,H,rng.uniform(-.326,.249))
        for j in range(21):
            x=s*rng.uniform(5.251,15.082)
            y=rng.uniform(-1.557,3.97)
            h=rng.uniform(12.317 if abs(x)>8 else 15.894,20.17)
            r=rng.uniform(.05,.321)
            g.shard(rng,rng.choice([BRASS,SLATE,SLATE,ASH,GILT]),x,y,h,r,r*rng.uniform(1.61,4.57),rng.uniform(-.417,.499))

def _dial(g):
    # A counter-rotating solar clock at the end of the trench.
    g.arc(ASH,1.041,1.114,0,.074,128)
    g.arc(FIRE,1.007,1.024,.003,.041,128)
    g.arc(GILT,1.036,1.067,-.037,.027,128)
    g.arc(BRASS,1.127,1.154,.014,.052,128)
    g.arc(GILT,1.39,1.397,.053,.012,128)
    g.arc(CORONA,1.433,1.438,.051,.009,128)
    for i in range(24):
        a=TAU*i/24.;b=pi/24-.011
        g.arc(SLATE,1.168,1.255,0,.087,6,a-b,a+b,bevel=.012)
        g.arc(GILT,1.244,1.264,-.032,.029,6,a-b,a+b)
        g.arc(FIRE,1.192,1.209,-.046,.009,7,a-b*.76,a+b*.76)
        g.ray(BRASS,a+b,0,.09,[(1.125,-.016),(1.36,-.014),(1.402,0),(1.36,.014),(1.125,.016)])
        g.ray(CORONA,a+b,-.05,.017,[(1.093,0),(1.127,.011),(1.174,0),(1.127,-.011)])
        for k in range(5):
            ang=a-.081+k*.04
            g.ray(GILT,ang,-.064,.023,[(1.083,.004),(1.089,.009),(1.119,0),(1.085,-.003)])
        if i%3==0:
            g.ray(ASH,a,-.025,.133,[(1.026,0),(1.239,-.091),(1.46,-.052),(1.71,0),(1.46,.052),(1.239,.091)],b=.078)
            g.ray(GILT,a,-.087,.027,[(1.053,0),(1.255,-.073),(1.62,0),(1.255,.073)])
            g.ray(AZURITE,a,-.104,.018,[(1.109,0),(1.251,-.049),(1.57,0),(1.251,.049)])
            g.ray(CORONA,a,-.119,.015,[(1.158,0),(1.25,-.021),(1.412,0),(1.25,.021)])
        else:
            g.ray(BRASS,a,0,.081,[(1.251,-.032),(1.39,0),(1.251,.032)])
            g.ray(FIRE,a,-.044,.018,[(1.267,-.021),(1.335,0),(1.267,.021)])

def make_ruins():
    mats=_materials()
    roots={}
    for name,build in [('Gate',_gate),('Spire',_spire),('Temple',_temple),('Dial',_dial)]:
        obj=_Builder()
        build(obj)
        roots[name]=obj.finish(name,mats)
    return roots
