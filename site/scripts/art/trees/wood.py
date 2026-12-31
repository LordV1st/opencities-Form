"""Writes all branches of the trees that lose their leaves, for the bare trees of engine/bare.ts. It needs no Blender, only numpy and scipy, and nothing else that these scripts made.
   python wood.py > ../../../../packages/opencities/src/engine/trees/wood.ts"""
import base64, os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, grow

# What engine/trees.ts calls each tree that loses its leaves, and what grow.py calls it. A larch is a spruce in another color.
TREES={n:n for n in ('oak','lime','maple','young','beech','birch','alder','poplar')}|{'larch':'spruce'}
FAR=25000; THICK=.06
# Branches thinner than this one are thinner still than grow.py says, because it knows only how much they carry and not how fine the twigs at their ends are.
FINE=.006

def thinned(N,par,rad,kids):
    """Leaves out what lies on a nearly straight way between two others. Forks and ends stay."""
    keep=np.zeros(len(N),bool); keep[0]=True; tips=[k for k in range(1,len(N)) if kids[k]!=1]
    for tip in tips:
        way=[tip]
        while True:
            way.append(par[way[-1]])
            if way[-1]<=0 or kids[way[-1]]!=1: break
        way=way[::-1]; parts=[(0,len(way)-1)]; keep[way[-1]]=keep[way[0]]=True
        while parts:
            a,b=parts.pop()
            if b-a<2: continue
            d=N[way[b]]-N[way[a]]; d/=max(np.linalg.norm(d),1e-9); q=N[way[a+1:b]]-N[way[a]]; off=np.linalg.norm(q-(q@d)[:,None]*d,axis=1); i=int(np.argmax(off))
            if off[i]>.0045: m=a+1+i; keep[way[m]]=True; parts+=[(a,m),(m,b)]
    new=np.cumsum(keep)-1; up=np.zeros(len(N),int)
    for k in range(1,len(N)): up[k]=par[k] if keep[par[k]] else up[par[k]]
    return keep,np.array([new[up[k]] for k in np.where(keep)[0]])

print('// Made by site/scripts/art/trees/wood.py. Never edit it by hand.')
print(f"/** What the numbers in `WOOD` are multiplied with: so many for the height of a tree, and how thick its thickest branch can be. */\nexport const TALL = {FAR}, THICKEST = {THICK};")
print('/** The branches of each tree, nine bytes for every spot. First come all spots, two bytes for each number, then for each of them the one that it grows from, and then how thick each is: the root of its share of `THICKEST`, times 255. */\nexport const WOOD = {')
for name,of in TREES.items():
    N,par,rad,load,kids,_=grow.skeleton(grow.ART[of]); keep,up=thinned(N,par,rad,kids); K=np.where(keep)[0]; V=np.stack([N[K,0],N[K,2],-N[K,1]],1); thick=rad[K]*np.minimum(1,rad[K]/FINE)**.45
    data=np.clip(np.round(V*FAR),-32767,32767).astype('<i2').tobytes()+up.astype('<u2').tobytes()+np.round(np.sqrt(np.clip(thick/THICK,0,1))*255).astype(np.uint8).tobytes()
    print(f'  {name}: "{base64.b64encode(data).decode()}",'); print(name,len(N),'->',len(K),file=sys.stderr)
print('} as const;')
