"""Grows the trees of the map in Blender, each 1 tall: broadleaf trees with scanned leaves from ambientCG (CC0), and two conifers.
The other scripts in this folder use it. README.md says how to run them."""
import math, glob, os
import numpy as np
try:
    import bpy
    from mathutils import Matrix, Vector
except ImportError: bpy=None  # wood.py grows only the branches, which needs no Blender
from scipy.spatial import cKDTree
from scipy import ndimage

WORK = os.environ.get('TREES', '/tmp/trees-made')  # where the leaves lie, and everything these scripts make

ART = {
 # Every length is a share of the tree's height: leaf set, first branches, crown radius, where it is widest, leaf length, twigs, trunk radius, lift of branches, lumpiness, color of leaves
 'oak':   dict(leaf='016', foot=.17, wide=.46, belly=.45, leaf_len=.0115, trunk=.027, up=.05, lump=.34, clump=.128, clouds=46, tint=(.62,.74,.66), bark=(.135,.118,.098), seed=3),
 'lime':   dict(leaf='009', foot=.14, wide=.335, belly=.36, leaf_len=.0110, trunk=.022, up=.22, lump=.22, clump=.105, clouds=50, tint=(.52,.74,.90), bark=(.125,.113,.100), seed=8),
 'maple':  dict(leaf='010', foot=.19, wide=.385, belly=.47, leaf_len=.0130, trunk=.021, up=.14, lump=.26, clump=.115, clouds=44, tint=(.70,.68,1.05), bark=(.140,.126,.110), seed=14),
 'young':  dict(leaf='001', foot=.26, wide=.32, belly=.42, leaf_len=.024, trunk=.014, up=.20, lump=.26, clump=.125, clouds=22, tint=(.9,1.0,.78), bark=(.160,.145,.125), seed=31, points=1400, twig=.08),
 # Trees of a wood in Westphalia. Between others they grow tall and narrow, and their lowest branches die.
 'beech':  dict(leaf='024', foot=.27, wide=.35, belly=.50, leaf_len=.0108, trunk=.023, up=.14, lump=.24, clump=.112, clouds=54, tint=(.78,.92,.86), bark=(.190,.195,.168), seed=5),
 'birch':  dict(leaf='014', foot=.27, wide=.225, belly=.40, leaf_len=.0090, trunk=.0125, up=.16, lump=.40, clump=.078, clouds=40, tint=(.66,.74,.56), bark=(.42,.45,.40), seed=22, points=3200),
 'alder':  dict(leaf='001', foot=.20, wide=.245, belly=.36, leaf_len=.0098, trunk=.0165, up=.10, lump=.26, clump=.090, clouds=46, tint=(.60,.98,.44), bark=(.080,.078,.066), seed=12, points=3600),
 'poplar': dict(leaf='004', foot=.24, wide=.225, belly=.52, leaf_len=.0085, trunk=.0185, up=.32, lump=.30, clump=.080, clouds=60, tint=(1.95,1.75,3.6), bark=(.150,.150,.122), seed=17),
 # Needles instead of leaves. A spruce grows in whorls around one straight trunk, a pine like a broadleaf tree with a bare trunk.
 'spruce': dict(needles=(.0085,.0007,46), wide=.19, trunk=.016, tint=(.030,.052,.026), bark=(.115,.085,.066), seed=41, twig=.036),
 'pine':   dict(needles=(.0150,.0007,64), foot=.50, wide=.23, belly=.42, trunk=.017, up=.10, lump=.42, clump=.088, clouds=26, tint=(.040,.066,.040), bark=(.150,.092,.062), seed=57, points=2600, twig=.034),
}

def sets(n):
    base = glob.glob(f'{WORK}/leaves/LeafSet{n}/*_1K-PNG_Color.png')[0].replace('_Color.png','')
    op = bpy.data.images.load(base+'_Opacity.png'); w,h = op.size
    a = np.array(op.pixels[:]).reshape(h,w,-1)[:,:,0] > .5
    lab,k = ndimage.label(ndimage.binary_closing(a, iterations=2)); boxes=[]
    for s in ndimage.find_objects(lab):
        y,x = s
        if (y.stop-y.start)*(x.stop-x.start) > .012*w*h: boxes.append((x.start/w, y.start/h, x.stop/w, y.stop/h))
    return base, boxes

def envelope(t, wide, belly):
    """Crown radius at t, from its foot (0) to its top (1)."""
    t = np.clip(t,0,1); low = np.clip(1-((belly-t)/belly)**2,0,1)**.45; high = np.clip(1-((t-belly)/(1-belly))**2.2,0,1)**.62
    return wide*np.where(t<belly, .30+.70*low, high)

def whorls(p):
    """The branches of a spruce: rings around the trunk, which hang a little and turn up at their tips."""
    r = np.random.default_rng(p['seed']); N=[np.zeros(3)]; par=[-1]
    def go(at, to): N.append(np.array(to)); par.append(at); return len(N)-1
    trunk=[0]
    while N[trunk[-1]][2]<.985: trunk.append(go(trunk[-1],[0,0,N[trunk[-1]][2]+.0125]))
    for k in range(5,len(trunk)-1):
        z=N[trunk[k]][2]; t=(z-.06)/.94; full=p['wide']*(1-t)**.86*(1 if t>.06 else .72); strong=k%3==0; many=7 if strong else 3; turn=k*2.4
        for i in range(many):
            a=turn+2*math.pi*(i+r.uniform(-.25,.25))/many; long=max(full*r.uniform(.62,1.12)*(1 if strong else .6),.006); steps=max(2,int(long/.011)); at=trunk[k]
            for q in range(1,steps+1):
                u=q/steps; at=go(at,[math.cos(a)*long*u,math.sin(a)*long*u,z+long*(-.42*u+.24*u*u*u+.10*(1-t))])
                wide=long*.42*(1-u)**.8*min(1,u*3.5)
                if wide>.010:
                    for sign in (-1,1):
                        b=a+sign*r.uniform(.75,1.05); n=max(1,int(wide/.016)); own=at; f=N[at]
                        for m in range(1,n+1): own=go(own,f+np.array([math.cos(b),math.sin(b),-.30-.25*(1-t)])*wide*m/n)
    return np.array(N),np.array(par),r

def skeleton(p):
    if 'foot' not in p: return thick(p,*whorls(p))
    r = np.random.default_rng(p['seed']); n = p.get('points',4200)
    dirs = r.normal(size=(16,3)); dirs/=np.linalg.norm(dirs,axis=1)[:,None]; amp = r.uniform(-1,1,16)
    # A crown is made of clouds of leaves with gaps in between, one for each strong branch.
    def spot():
        t,a = r.random(),r.random()*2*math.pi; d = np.array([math.cos(a),math.sin(a),(t-.5)*1.6]); d/=np.linalg.norm(d)
        q = 1-.62*r.random()**1.8; R = envelope(np.array(t),p['wide'],p['belly'])*(1+p['lump']*np.sum(amp*np.exp(6*(dirs@d-1))))
        c = p['clump']*(1.05-.35*t); return np.array([(q*R-c*.75 if q*R>c*.75 else q*R*.2)*math.cos(a),(q*R-c*.75 if q*R>c*.75 else q*R*.2)*math.sin(a),p['foot']+.05+t*(.97-p['foot']-.05-c*.5)])
    clouds=[np.array([0,0,1-p['clump']*.62])]
    while len(clouds)<p['clouds']:
        tries=[spot() for _ in range(14)]; C=np.array(clouds); clouds.append(max(tries,key=lambda q:np.min(np.linalg.norm((C-q)*[1,1,1.25],axis=1))))
    size=p['clump']*r.uniform(.72,1.28,len(clouds)); share=size**2/np.sum(size**2); pts=[]
    for c,q,k in zip(clouds,size,share):
        d=r.normal(size=(int(n*k)+1,3)); d/=np.linalg.norm(d,axis=1)[:,None]; d*=(r.random(len(d))**(1/4.5))[:,None]; d[:,2]=np.where(d[:,2]<0,d[:,2]*.45,d[:,2]*.82)
        pts+=list(c+d*q)
    pts=np.array(pts)
    step=.0155 if n>2000 else .024; nodes=[np.array([0,0,0.])]; par=[-1]; wob=r.normal(size=(60,2))*.0022
    top=p['foot']+ (.42 if p['up']>.1 else .2)*(1-p['foot'])
    while nodes[-1][2]<top:
        q=nodes[-1]; nodes.append(q+np.array([wob[len(nodes)%60][0],wob[len(nodes)%60][1],step])); par.append(len(nodes)-2)
    alive=np.ones(len(pts),bool); N=np.array(nodes)
    for it in range(140):
        if not alive.any(): break
        A=pts[alive]; d,i=cKDTree(N).query(A); ok=d<.42
        kill=step*2.0; idx=np.where(alive)[0]; alive[idx[d<kill]]=False
        use=ok&(d>=kill)
        if not use.any(): break
        v=(A[use]-N[i[use]]); v/=np.linalg.norm(v,axis=1)[:,None]
        s=np.zeros_like(N); np.add.at(s,i[use],v); grow=np.where(np.linalg.norm(s,axis=1)>1e-6)[0]
        g=s[grow]/np.linalg.norm(s[grow],axis=1)[:,None]
        g+= r.normal(size=g.shape)*.16; g[:,2]+=p['up']*.5; g/=np.linalg.norm(g,axis=1)[:,None]
        new=N[grow]+g*step
        dd,_=cKDTree(N).query(new); keep=dd>step*.45
        if not keep.any(): break
        par+=list(grow[keep]); N=np.vstack([N,new[keep]])
    return thick(p,N,np.array(par),r)

def thick(p,N,par,r):
    """How thick every branch is, from how much it carries."""
    m=len(N); R=np.zeros(m); kids=np.zeros(m,int); e=2.15
    for k in range(m-1,-1,-1):
        if R[k]==0: R[k]=1
        if par[k]>=0: R[par[k]]+=R[k]; kids[par[k]]+=1
    rad=R**(1/e); rad*=p['trunk']/rad[1]; rad=np.maximum(rad,.0007)
    # The foot of the trunk flares into its roots.
    rad*=1+.55*np.exp(-N[:,2]/.02)*(np.hypot(N[:,0],N[:,1])<.05)
    return N,par,rad,R,kids,r

def twig_meshes(name,p,r):
    """Seven twigs, which every branch of the tree carries over and over."""
    twigs=[]; long=p.get('twig',.052)
    if 'needles' in p:
        size,wide,many=p['needles']; green=material(name+'-needle',None,p['tint'])
        for t in range(7):
            V=[];F=[]
            for s in range(5):
                a=0 if s==0 else (1 if s%2 else -1)*r.uniform(.6,1.0); f=np.array([0,0,0.]) if s==0 else np.array([0,long*(.08+.17*s),0]); ln=long*(1 if s==0 else r.uniform(.4,.6)); di=np.array([math.sin(a),math.cos(a),r.uniform(-.1,.1)])
                for j in range(many if s==0 else many//2):
                    at=f+di*ln*(j+1)/(many if s==0 else many//2); b=r.uniform(0,2*math.pi); side=np.cross(di,[0,0,1.]); side/=np.linalg.norm(side); up=np.cross(side,di); d=di*.75+(math.cos(b)*side+math.sin(b)*up*.8); d/=np.linalg.norm(d); w=np.cross(d,r.normal(size=3)); w*=wide/np.linalg.norm(w); o=len(V); l=size*r.uniform(.75,1.2)
                    V.extend([at-w,at+w,at+d*l]); F.append((o,o+1,o+2))
            me=bpy.data.meshes.new(f'{name}-twig{t}'); me.from_pydata([tuple(v) for v in V],[],F); me.materials.append(green); twigs.append(me)
        return twigs
    base,boxes=sets(p['leaf']); leafy=material(name+'-leaf',base,p['tint'])
    for t in range(7):
        V=[];F=[];U=[]
        def leaf(at,out,nor,l):
            bx=boxes[r.integers(len(boxes))]; asp=(bx[2]-bx[0])/(bx[3]-bx[1]); out=out/np.linalg.norm(out); side=np.cross(out,nor); side/=np.linalg.norm(side); nor=np.cross(side,out); w=l*asp/2; o=len(V); fold=.28*w
            tip=out*l-nor*l*.16
            V.extend([at-side*w+nor*fold,at,at+side*w+nor*fold,at+side*w+tip+nor*fold,at+tip,at-side*w+tip+nor*fold]); F.extend([(o,o+1,o+4,o+5),(o+1,o+2,o+3,o+4)]); mu=(bx[0]+bx[2])/2
            U.extend([(bx[0],bx[1]),(mu,bx[1]),(mu,bx[3]),(bx[0],bx[3]),(mu,bx[1]),(bx[2],bx[1]),(bx[2],bx[3]),(mu,bx[3])])
        for s in range(5):
            a=0 if s==0 else (1 if s%2 else -1)*r.uniform(.5,1.05); f=np.array([0,0,0.]) if s==0 else np.array([0,long*(.12+.17*s),0]); ln=long*(1 if s==0 else r.uniform(.45,.7)); di=np.array([math.sin(a),math.cos(a),r.uniform(-.15,.2)])
            m=9 if s==0 else 6
            for j in range(m):
                at=f+di*ln*(j+1)/m; sgn=1 if j%2 else -1; b=a+sgn*r.uniform(.5,1.2) if j<m-1 else a
                leaf(at,np.array([math.sin(b),math.cos(b),r.uniform(-.45,.25)]),np.array([r.uniform(-.4,.4),r.uniform(-.4,.4),1.]),p['leaf_len']*r.uniform(.7,1.2))
        tm=bpy.data.meshes.new(f'{name}-twig{t}'); tm.from_pydata([tuple(v) for v in V],[],F); uv=tm.uv_layers.new(); uv.data.foreach_set('uv',np.array(U).ravel()); tm.materials.append(leafy); twigs.append(tm)
    return twigs

def twig_spots(N,load,foot): return [k for k in range(1,len(N)) if load[k]<=5 and N[k][2]>foot*.9]

def tree(name):
    p=ART[name]; N,par,rad,load,kids,r=skeleton(p); col=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(col)
    # Wood
    S=7; vs=[];fs=[]
    for k in range(1,len(N)):
        a,b=N[par[k]],N[k]; d=b-a; L=np.linalg.norm(d); d/=L; h=np.cross(d,[0,0,1] if abs(d[2])<.9 else [1,0,0]); h/=np.linalg.norm(h); g=np.cross(d,h); o=len(vs)
        ra=min(rad[par[k]],rad[k]*1.35) if kids[par[k]]>1 else rad[par[k]]
        for c,q in ((a-d*min(L*.25,ra*.6),ra),(b+d*min(L*.25,rad[k]*.6),rad[k])):
            for j in range(S): w=2*math.pi*j/S; vs.append(tuple(c+q*(math.cos(w)*h+math.sin(w)*g)))
        fs+=[(o+j,o+(j+1)%S,o+S+(j+1)%S,o+S+j) for j in range(S)]
    me=bpy.data.meshes.new(name+'-wood'); me.from_pydata(vs,[],fs); me.shade_smooth(); ob=bpy.data.objects.new(name+'-wood',me); col.objects.link(ob)
    me.materials.append(material(name+'-bark',None,p['bark']))
    twigs=twig_meshes(name,p,r)
    foot=p.get('foot',.05); mid=np.array([0,0,foot+(1-foot)*.42]); spots=twig_spots(N,load,foot)
    count=0
    for k in spots:
        for c in range(2 if load[k]<=2 else 1):
            d=N[k]-N[par[k]]; d/=np.linalg.norm(d); out=(N[k]-mid)*np.array([1,1,.8]); out/=max(np.linalg.norm(out),1e-6)
            y=d*.7+out*.8+r.normal(size=3)*.45+np.array([0,0,-.08]) if 'foot' in p else d+r.normal(size=3)*.22; y/=np.linalg.norm(y); z=np.array([0,0,1.])*.75+out*.7+r.normal(size=3)*.3; x=np.cross(y,z); x/=np.linalg.norm(x); z=np.cross(x,y); s=r.uniform(.75,1.2)*(1 if 'foot' in p else np.clip((1.02-N[k][2])/.30,.22,1))
            o=bpy.data.objects.new('t',twigs[r.integers(len(twigs))]); M=Matrix.Identity(4)
            for q,ax in enumerate((x,y,z)):
                for w in range(3): M[w][q]=ax[w]*s
            for w in range(3): M[w][3]=N[k][w]
            o.matrix_world=M; col.objects.link(o); count+=1
    print(name,len(N),'pieces of wood,',count,'twigs',flush=True)
    return col

def material(name,base,tint):
    m=bpy.data.materials.new(name); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); out=t.nodes.new('ShaderNodeOutputMaterial'); dif=t.nodes.new('ShaderNodeBsdfDiffuse')
    if not base: dif.inputs['Color'].default_value=(*tint,1); t.links.new(dif.outputs[0],out.inputs[0]); return m
    img=t.nodes.new('ShaderNodeTexImage'); img.image=bpy.data.images.load(base+'_Color.png'); op=t.nodes.new('ShaderNodeTexImage'); op.image=bpy.data.images.load(base+'_Opacity.png',check_existing=True); op.image.colorspace_settings.name='Non-Color'
    mul=t.nodes.new('ShaderNodeMix'); mul.data_type='RGBA'; mul.blend_type='MULTIPLY'; mul.inputs[0].default_value=1; t.links.new(img.outputs[0],mul.inputs[6]); mul.inputs[7].default_value=(*tint,1)
    t.links.new(mul.outputs[2],dif.inputs['Color']); tr=t.nodes.new('ShaderNodeBsdfTransparent'); mix=t.nodes.new('ShaderNodeMixShader'); t.links.new(op.outputs[0],mix.inputs[0]); t.links.new(tr.outputs[0],mix.inputs[1])
    shade=dif
    if material.glow:
        tl=t.nodes.new('ShaderNodeBsdfTranslucent'); t.links.new(mul.outputs[2],tl.inputs[0]); mm=t.nodes.new('ShaderNodeMixShader'); mm.inputs[0].default_value=.4; t.links.new(dif.outputs[0],mm.inputs[1]); t.links.new(tl.outputs[0],mm.inputs[2]); shade=mm
    t.links.new(shade.outputs[0],mix.inputs[2]); t.links.new(mix.outputs[0],out.inputs[0]); return m
material.glow=False
