"""Makes a tree for up close: pictures of its boughs, cards that carry them, and the branches that can be seen.
   python close.py oak"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, json, math, numpy as np, OpenEXR, grow
from mathutils import Matrix
from scipy import ndimage

# How many cards of leaves, and how wide one is. A bough fills a little less than its card, so no leaf is cut off.
CARDS={"oak":(1150,.130),"lime":(1050,.117),"maple":(1050,.126),"young":(420,.190),"beech":(1100,.120),"birch":(900,.092),"alder":(950,.100),"poplar":(1050,.092),"spruce":(1000,.100),"pine":(720,.108)}
SIDE=256; name=sys.argv[1]; many,size=CARDS[name]; p=grow.ART[name]; needles='needles' in p
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
N,par,rad,load,kids,r=grow.skeleton(p); foot=p.get('foot',.05); twigs=grow.twig_meshes(name,p,r); r=np.random.default_rng(p['seed']*7+1)

def bough(k):
    """A bough lies flat, with its foot at the bottom of the picture. Its twigs point away from the foot and lie in loose layers, and their outline is ragged, so nobody sees a card."""
    c=bpy.data.collections.new(f'bough{k}'); s.collection.children.link(c); long=p.get('twig',.052)/size*1.14; spots=[]
    for i in range(400):
        a=r.uniform(0,2*math.pi); q=math.sqrt(r.random())*(.33+.08*math.sin(a*3+k*2.1)+.04*math.sin(a*7+k)); x,y=math.cos(a)*q,math.sin(a)*q*1.02
        if all(math.hypot(x-u,y-v)>long*(.36 if not needles else .30) for u,v in spots): spots.append((x,y))
    for i,(x,y) in enumerate(spots):
        turn=math.atan2(x,y+.55)+r.uniform(-.55,.55); o=bpy.data.objects.new('t',twigs[r.integers(len(twigs))]); f=long*.45
        o.matrix_world=Matrix.Translation((x-math.sin(turn)*f,y-math.cos(turn)*f,r.uniform(0,.16)))@Matrix.Rotation(-turn,4,'Z')@Matrix.Rotation(r.uniform(-.6,.6),4,'Y')@Matrix.Rotation(r.uniform(-.35,.35),4,'X')@Matrix.Scale(r.uniform(.75,1.1)/size*1.14,4); c.objects.link(o)
    for i,(x,y) in enumerate(spots[:9]):
        w=.004; me=bpy.data.meshes.new('stem'); me.from_pydata([(-w,-.45,-.03),(w,-.45,-.03),(x+w*.4,y,-.01),(x-w*.4,y,-.01)],[],[(0,1,2,3)]); me.materials.append(stem); c.objects.link(bpy.data.objects.new('stem',me))
    return c
stem=grow.material('stem',None,p['bark'])

W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; W.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1)
s.render.engine='CYCLES'; c=s.cycles; c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=0; c.transparent_max_bounces=24; c.samples=24; c.pixel_filter_type='BOX'; c.filter_width=1.
s.render.film_transparent=True; s.render.resolution_x=s.render.resolution_y=SIDE*2; v=s.view_layers[0]; v.use_pass_diffuse_color=True; v.use_pass_diffuse_direct=True
im=s.render.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=1.14; co=bpy.data.objects.new('c',cam); co.location=(0,0,3); s.collection.objects.link(co); s.camera=co
sheet=[]
for k in range(2):
    b=bough(k); f=f'{grow.WORK}/{name}-bough.exr'; s.render.filepath=f; bpy.ops.render.render(write_still=True)
    ch={(q.name() or '')+'|'+n:c for q in OpenEXR.File(f).parts for n,c in q.channels.items()}; get=lambda n: next(np.asarray(ch[i].pixels,dtype=np.float32) for i in ch if n in i.replace(' ',''))
    a=get('Combined')[:,:,3]; o=np.dstack([get('DiffuseColor')[:,:,:3],a,get('DiffuseDirect')[:,:,0]]).reshape(SIDE,2,SIDE,2,5).mean((1,3)); sheet.append(o); s.collection.children.unlink(b); os.remove(f)
    print(name,'bough',k,'covers',round(float(o[:,:,3].mean()),2),flush=True)
np.save(f'{grow.WORK}/{name}-boughs.npy',np.array(sheet))

# How open every spot of the crown is, and to which side: rays through a grid that knows how many leaves are where.
G=56; box=1.12; at=lambda q: np.stack([(q[...,0]/box+.5)*G,(q[...,1]/box+.5)*G,q[...,2]/box*G],-1)
spots=np.array(grow.twig_spots(N,load,foot)); full=np.zeros((G,G,G)); np.add.at(full,tuple(np.clip(at(N[spots]).astype(int),0,G-1).T),(2*(load[spots]<=2)+(load[spots]>2))*(p.get('twig',.052)/.052)**2); full=ndimage.gaussian_filter(full,1.1)
g=np.arange(96)+.5; h=1-2*g/96; a=g*2.399963; ways=np.stack([np.sqrt(1-h*h)*np.cos(a),np.sqrt(1-h*h)*np.sin(a),h],1)
def open_at(q,thick):
    if len(q)>1500: e,d=zip(*(open_at(q[i:i+1500],thick) for i in range(0,len(q),1500))); return np.concatenate(e),np.concatenate(d)
    seen=np.zeros((len(q),len(ways)))
    for t in np.arange(.02,.75,.02): seen+=ndimage.map_coordinates(full,at(q[:,None]+ways[None]*t).reshape(-1,3).T,order=1,cval=0).reshape(seen.shape)
    seen=np.exp(-seen*thick)*np.where(ways[:,2]<-.05,.55,1); d=seen@ways; d/=np.linalg.norm(d,axis=1)[:,None]; w=np.maximum(d@ways.T,0); return (seen*w).sum(1)/w.sum(1),d

# The far pictures say how open the leaves are that people see. The cards get as much light, so a tree looks the same when it changes over.
far=np.load(f'{grow.WORK}/{name}.npy'); goal=float(far[:,:,7].sum()/far[:,:,3].sum())
crown=N[spots]; mid=np.array([0,0,foot+(1-foot)*.42]); low,high=.0005,30.
for _ in range(14):
    k=math.sqrt(low*high); e,_d=open_at(crown[::9],k); seen=np.average(e,weights=e**1.5+.02)
    if seen>goal: low=k
    else: high=k
e,d=open_at(crown,k); rank=r.random(len(spots))**(1/(.05+e**1.2)); keep=np.argsort(-rank)[:many]
rows=np.zeros((len(keep),12),np.uint8); view=lambda q: np.array([q[0],q[2],-q[1]]); b16=lambda q: np.clip(np.round(q*25000),-32767,32767).astype('<i2').tobytes(); b8=lambda q: np.clip(np.round(q*127),-127,127).astype(np.int8).tobytes()
unit=lambda q: q/max(np.linalg.norm(q),1e-9)
for i,q in enumerate(keep):
    n=spots[q]; along=unit(N[n]-N[par[n]]); out=unit((N[n]-mid)*np.array([1,1,.8])); own=size*r.uniform(.8,1.2)
    up=unit(along*.6+out*.7+r.normal(size=3)*.35+np.array([0,0,-.12])) if not needles or name=='pine' else unit(along+np.array([0,0,-.1])+r.normal(size=3)*.15)
    # Two cards in three turn toward the light, so a crown is full from every side. The others lie flat, as twigs do.
    face=unit(d[q]+r.normal(size=3)*.45) if r.random()<(.66 if name!='spruce' else .4) else unit(np.array([0,0,1.])+r.normal(size=3)*.3)
    if name=='spruce': own*=float(np.clip((1.05-N[n][2])/.35,.3,1.15))
    side=np.cross(up,face); side=unit(side) if np.linalg.norm(side)>.05 else unit(np.cross(up,[.3,.9,.2])); start=N[n]-up*own*.5
    rows[i]=np.frombuffer(b16(view(start))+b8(view(side)*own*4)+b8(view(up)*own*4),np.uint8)

# The branches that can be seen, as tubes with few sides.
limit=p['trunk']*(.17 if not needles else .3)
def tubes(limit):
    P=[];F=[]; kept=rad>=limit; children=[[] for _ in N]
    for k in range(1,len(N)):
        if kept[k] and kept[par[k]]: children[par[k]].append(k)
    starts=[(0,None)]
    while starts:
        first,second=starts.pop(); chain=[first]+([second] if second is not None else []); q=chain[-1]
        while children[q]:
            order=sorted(children[q],key=lambda c:-rad[c]); chain.append(order[0]); starts+=[(q,c) for c in order[1:]] if len(chain)>1 or q==0 else []; q=order[0]
        if len(chain)<3 and second is not None: continue
        main=second is None; sides=8 if main else 4 if rad[chain[1]]<p['trunk']*.4 else 5; step=2 if main else 4
        some=chain[:3 if main else 1]+chain[(3 if main else 1)::step]; some=some if some[-1]==chain[-1] else some+[chain[-1]]
        h=np.array([1.,0,0]); before=None
        for i,q in enumerate(some):
            way=unit(N[some[min(i+1,len(some)-1)]]-N[some[max(i-1,0)]]); h=unit(h-way*(h@way)) if abs(h@way)<.95 else unit(np.cross(way,[0,1.,0])); w=np.cross(way,h); wide=rad[q] if i or main else min(rad[q],rad[some[1]]*1.3); wide*=.35 if i==len(some)-1 else 1; o=len(P)
            for j in range(sides):
                a=2*math.pi*j/sides; m=math.cos(a)*h+math.sin(a)*w; P.append((N[q]+m*wide,m))
            if before is not None: F+=[t for j in range(sides) for t in ((before+j,before+(j+1)%sides,o+(j+1)%sides),(before+j,o+(j+1)%sides,o+j))]
            before=o
    return P,F
P,F=tubes(limit)
while len(F)>640: limit*=1.12; P,F=tubes(limit)
wood=b''.join(b16(view(q))+b8(view(m)) for q,m in P)+np.array(F,'<u2').tobytes()
# How open the crown is, on a grid of 16 x 16 x 16 spots. Every leaf reads its light from there, so cards that cross each other look like one crown.
L=16; c=(np.arange(L)+.5)/L*box; y,z,x=np.meshgrid(c,c-box/2,c-box/2,indexing='ij'); q=np.stack([x.ravel(),-z.ravel(),y.ravel()],1); el,dl=open_at(q,k)
# What people see of the cards has to be as bright as in the far pictures, or a tree would change when it comes closer.
card=rows.copy(); foot3=card[:,:6].copy().view('<i2')/25000; s3,u3=(card[:,o:o+3].copy().view(np.int8)/508 for o in (6,9)); a,b=r.random((2,len(card),20,1)); Q=(foot3[:,None]+s3[:,None]*(a-.5)+u3[:,None]*b).reshape(-1,3)
own=ndimage.map_coordinates(np.sqrt(np.clip(el,0,1)).reshape(L,L,L),np.stack([Q[:,1]/box*L-.5,(Q[:,2]/box+.5)*L-.5,(Q[:,0]/box+.5)*L-.5]),order=1,mode='nearest'); seen=[]
for way in ways[(ways[:,2]>0)][::4]:
    d3=view(way); right=unit(np.cross([0,1.,0],d3)); high=np.cross(d3,right); cell=((Q@right+.7)*110).astype(int)*1000+((Q@high+.7)*110).astype(int); order=np.lexsort((-(Q@d3),cell)); seen.append(own[order[np.unique(cell[order],return_index=True)[1]]].mean())
m=far[:,:,3]>.5; dim=.97*float(np.sqrt(np.clip(far[:,:,7][m]/far[:,:,3][m],0,1)).mean()/np.mean(seen)); el=el*dim*dim
grid=np.stack([dl[:,0]*.5+.5,dl[:,2]*.5+.5,-dl[:,1]*.5+.5,np.sqrt(np.clip(el,0,1))],1)
open(f'{grow.WORK}/{name}.bin','wb').write(rows.tobytes()+wood+np.round(np.clip(grid,0,1)*255).astype(np.uint8).tobytes())
shown=np.where((far[:,:,3]>.3).reshape(8*192,8,192).any((0,1)))[0]
json.dump(dict(name=name,cards=len(keep),corners=len(P),index=len(F)*3,bark=[round(q**(1/2.2),3) for q in p['bark']],wide=round(min(.56,max(96-shown.min(),shown.max()-95)/192*1.12+.02),3)),open(f'{grow.WORK}/{name}.json','w'))
print(name,'light',round(goal,3),'thick',round(k,3),'dimmed',round(dim,2),len(keep)*2,'triangles of leaves,',len(F),'of wood',flush=True)
