"""Lays the finished trees on sheets. write.mjs then packs those for the viewer.
   python pack.py [family]"""
import sys, os, glob, numpy as np
from PIL import Image
from scipy import ndimage
WORK=os.environ.get('TREES','/tmp/trees-made')
KINDS={'broadleaf':['oak','lime','maple','young'],'conifers':['spruce','pine'],'woods':['beech','birch','alder','poplar','pine','spruce']}; VIEWS=8; FULL=192
# Leaves outdoors are calmer than under a scanner: how strongly their colors stay, and what they are multiplied with.
LEAVES=(.68,(.84,.78,.84)); NEEDLES=(.9,(1.,1.,1.)); CALM=lambda name: NEEDLES if name in ('spruce','pine') else LEAVES
# How many pixels wide a picture is on a phone. The six trees of the woods come on top of the other sheet, so they are a little smaller.
SMALL={'woods':144}

def spread(v,a):
    """What lies under a gap takes the color of the leaves around it, so no dark edge appears when pictures shrink."""
    num=np.zeros_like(v); den=np.zeros_like(a)
    for r in (1,3,8,24): num+=np.dstack([ndimage.uniform_filter(v[:,:,k]*a,2*r+1) for k in range(v.shape[2])])/r**2; den+=ndimage.uniform_filter(a,2*r+1)/r**2
    mean=(v*a[:,:,None]).sum((0,1))/a.sum(); near=np.where(den[:,:,None]>1e-5,num/np.maximum(den,1e-6)[:,:,None],mean); m=np.clip(a*8,0,1)[:,:,None]
    return v*m+near*(1-m)

def shrink(o,size):
    """Every picture keeps to its own square."""
    n=o.shape[0]//FULL
    if size==FULL: return o
    return np.dstack([np.asarray(Image.fromarray(o[:,:,k]).resize((n*size,n*size),Image.LANCZOS)) for k in range(o.shape[2])])

def painted(color,name):
    calm,tint=CALM(name); c=np.clip(color,0,1)**(1/2.2); gray=(c@np.array([.3,.59,.11],np.float32))[:,:,None]; return (gray+(c-gray)*calm)*np.array(tint,np.float32)

def save(name,pixels): Image.fromarray(np.clip(np.round(pixels*255),0,255).astype(np.uint8)[::-1]).save(f'{WORK}/{name}.png',compress_level=1)

for family,names in KINDS.items():
    if not all(os.path.exists(f'{WORK}/{n}.json') and os.path.exists(f'{WORK}/{n}.npy') for n in names): print(family,'is not complete yet'); continue
    if len(sys.argv)>1 and sys.argv[1]!=family: continue
    far=[np.load(f'{WORK}/{n}.npy').astype(np.float32) for n in names]
    means=[]
    for size,label in ((192,'large'),(SMALL.get(family,160),'small')):
        N=VIEWS*size; across=2; down=(len(names)+1)//2; color=np.zeros((down*N,across*N,4),np.float32); light=np.zeros((down*N//2,across*N//2,3),np.float32)
        for k,(n,o) in enumerate(zip(names,far)):
            r,c=k//2,k%2; q=shrink(o,size); a=np.clip(q[:,:,3],0,1); m=np.maximum(q[:,:,3:4],1e-4); e=np.clip(q[:,:,7]/m[:,:,0],0,1)
            # Small gaps between leaves are dark. That goes into the color, because the light is kept half as fine.
            e_=ndimage.gaussian_filter(e*a,.45)/np.maximum(ndimage.gaussian_filter(a,.45),1e-3); soft=ndimage.gaussian_filter(e*a,2.2)/np.maximum(ndimage.gaussian_filter(a,2.2),1e-3); fine=np.clip((e_+.06)/(soft+.06),.35,1.7)**.55
            if label=='small': means.append((painted(q[:,:,:3]/m,n)*fine[:,:,None]*a[:,:,None]).sum((0,1))/a.sum())
            color[r*N:(r+1)*N,c*N:(c+1)*N]=np.dstack([np.clip(spread(painted(q[:,:,:3]/m,n)*fine[:,:,None],a),0,1),a])
            h=q.reshape(N//2,2,N//2,2,8).mean((1,3)); ah=np.clip(h[:,:,3],0,1); w=np.maximum(ndimage.gaussian_filter(h[:,:,3],.6),1e-3); b=np.dstack([ndimage.gaussian_filter(h[:,:,i],.6)/w for i in (4,5,6)]); eh=np.clip(ndimage.gaussian_filter(h[:,:,7],.6)/w,0,1)
            b/=np.maximum(np.abs(b).sum(2,keepdims=True),1e-6); x,y,z=b[:,:,0],b[:,:,1],b[:,:,2]; low=y<0
            u=np.where(low,(1-abs(z))*np.where(x>=0,1,-1),x); v=np.where(low,(1-abs(x))*np.where(z>=0,1,-1),z)
            light[r*N//2:(r+1)*N//2,c*N//2:(c+1)*N//2]=spread(np.dstack([u*.5+.5,np.sqrt(eh),v*.5+.5]).astype(np.float32),ah)
        save(f'{family}-{label}-color',color); save(f'{family}-{label}-light',light)
    boughs=np.zeros((512,256*len(names),4),np.float32)
    for k,n in enumerate(names):
        for v,q in enumerate(np.load(f'{WORK}/{n}-boughs.npy')):
            a=np.clip(q[:,:,3],0,1); m=np.maximum(q[:,:,3:4],1e-4); e=q[:,:,4]/m[:,:,0]; e=np.clip(e/(q[:,:,4].sum()/q[:,:,3].sum()),.12,1.8)**.7
            # The tips of needles catch so much light that every bough would get a pale rim.
            if CALM(n) is NEEDLES: e=1+(e-1)*.3
            # A bough takes the color its tree has in the far pictures. Leaves in a card hide their own shade, so it is a fifth darker, as measured on the map.
            own=painted(q[:,:,:3]/m,n)*e[:,:,None]; own*=.79*means[k]/((own*a[:,:,None]).sum((0,1))/a.sum())
            boughs[v*256:(v+1)*256,k*256:(k+1)*256]=np.dstack([np.clip(spread(own,a),0,1),a])[::-1]
    save(f'{family}-boughs',boughs); print(family,flush=True)
bark=np.asarray(Image.open(glob.glob(f'{WORK}/leaves/Bark001/*_Color.jpg')[0]).convert('L').resize((256,256),Image.LANCZOS),np.float32); save('bark',bark/bark.mean()*.5)
