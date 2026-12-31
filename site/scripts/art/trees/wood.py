"""Writes all branches of the trees that lose their leaves, for the bare trees of engine/bare.ts. It needs no Blender, only numpy and scipy, and nothing else that these scripts made.
   python wood.py > ../../../../packages/opencities/src/engine/trees/wood.ts"""
import base64, os, sys; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np, grow

# The same order as KINDS in pack.py. A larch is a spruce in another color, and pines stay green.
KINDS={'broadleaf':['oak','lime','maple','young'],'woods':['beech','birch','alder','poplar',None,'spruce']}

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

data=b''; counts=[]
for family,names in KINDS.items():
    row=[]
    for n in names:
        if not n: row.append(0); continue
        N,par,rad,load,kids,_=grow.skeleton(grow.ART[n]); keep,up=thinned(N,par,rad,kids); K=np.where(keep)[0]; V=np.stack([N[K,0],N[K,2],-N[K,1]],1)
        data+=np.clip(np.round(V*25000),-32767,32767).astype('<i2').tobytes()+up.astype('<u2').tobytes()+np.round(np.sqrt(np.clip(rad[K]/.06,0,1))*255).astype(np.uint8).tobytes(); row.append(len(K)); print(n,len(N),'->',len(K),file=sys.stderr)
    counts.append((family,row))
print('// Made by site/scripts/art/trees/wood.py. Never edit it by hand.')
print('/** How many spots the branches of each tree have, in the order of its sheet, or 0 for a tree that stays green. Of every spot, `WOOD` says where it is, 25,000 for the height of a tree, then of all of them from which one each grows, and then how thick each is: the root of its share of 0.06, times 255. */')
print('export const SPOTS = {'+', '.join(f'{f}: {r}' for f,r in counts)+'} as const;'); print(f'export const WOOD: string = "{base64.b64encode(data).decode()}";')
