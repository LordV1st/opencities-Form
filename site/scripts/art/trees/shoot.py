"""Takes the pictures of one tree from the 64 sides that the viewer shows (engine/tree-shaders.ts): its color, how much of the
sky it sees at each spot, and where that part of the sky lies.
   python shoot.py oak [pixels of a picture] [samples] [first,last]"""
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy, math, time, numpy as np, OpenEXR, grow
from mathutils import Matrix, Vector
name,SIDE,SPP=sys.argv[1],int(sys.argv[2] if len(sys.argv)>2 else 192),int(sys.argv[3] if len(sys.argv)>3 else 4); VIEWS=8; HALF=.56; BIG=2
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
grow.tree(name)
# A sky whose color says where it is: Blender then adds up from where light arrives. A second, white sky says how much.
W=bpy.data.worlds.new('w'); s.world=W; W.use_nodes=True; t=W.node_tree; bg=t.nodes['Background']
tc=t.nodes.new('ShaderNodeTexCoord'); ma=t.nodes.new('ShaderNodeVectorMath'); ma.operation='MULTIPLY_ADD'; ma.inputs[1].default_value=(.5,.5,.5); ma.inputs[2].default_value=(.5,.5,.5)
no=t.nodes.new('ShaderNodeVectorMath'); no.operation='NORMALIZE'; t.links.new(tc.outputs['Generated'],no.inputs[0]); t.links.new(no.outputs[0],ma.inputs[0])
s.render.engine='CYCLES'; c=s.cycles; c.use_denoising=False; c.use_adaptive_sampling=False; c.max_bounces=0; c.diffuse_bounces=0; c.transparent_max_bounces=20; c.samples=SPP; c.pixel_filter_type='BOX'; c.filter_width=1.0
W.cycles.sampling_method='MANUAL'; W.cycles.sample_map_resolution=64
s.render.use_persistent_data=True; s.render.film_transparent=True; s.render.resolution_x=s.render.resolution_y=SIDE*BIG; s.render.resolution_percentage=100
v=s.view_layers[0]; v.use_pass_diffuse_color=True; v.use_pass_diffuse_direct=True
im=s.render.image_settings
im.media_type='MULTI_LAYER_IMAGE'
im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; im.exr_codec='ZIP'
cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=2*HALF; cam.clip_end=10; co=bpy.data.objects.new('c',cam); s.collection.objects.link(co); s.camera=co
bl=lambda q: Vector((q[0],-q[2],q[1]))
def side(i,j):
    gx,gy=i/(VIEWS-1),j/(VIEWS-1); d=[gx-gy,0,gx+gy-1]; d[1]=1-abs(d[0])-abs(d[2]); d=np.array(d); return d/np.linalg.norm(d)
def shoot(path):
    s.render.filepath=path; bpy.ops.render.render(write_still=True)
    ch={(p.name() or '')+'|'+k:c for p in OpenEXR.File(path).parts for k,c in p.channels.items()}
    return lambda n: next(np.asarray(ch[k].pixels,dtype=np.float32) for k in ch if n in k.replace(' ',''))
out=np.zeros((VIEWS*SIDE,VIEWS*SIDE,8),np.float32); t0=time.time()
lo,hi=(map(int,sys.argv[4].split(',')) if len(sys.argv)>4 else (0,64))
for k in range(lo,hi):
    i,j=k%VIEWS,k//VIEWS; d=side(i,j); u=np.array([-1.,0,0]) if d[1]>.999 else np.array([0,1.,0]); right=np.cross(u,d); right/=np.linalg.norm(right); up=np.cross(d,right)
    M=Matrix.Identity(4)
    for q,ax in enumerate((bl(right),bl(up),bl(d))):
        for w in range(3): M[w][q]=ax[w]
    p=Vector((0,0,.5))+bl(d)*4
    for w in range(3): M[w][3]=p[w]
    co.matrix_world=M
    if not bg.inputs[0].is_linked: t.links.new(ma.outputs[0],bg.inputs[0])
    f=f'{grow.WORK}/{name}-{lo}.exr'
    get=shoot(f)
    A=get('Combined'); D=get('DiffuseColor'); L=get('DiffuseDirect')
    for l in list(bg.inputs[0].links): t.links.remove(l)
    bg.inputs[0].default_value=(1,1,1,1)
    get=shoot(f); E=get('DiffuseDirect')
    a=A[:,:,3]; e=E[:,:,0]; b=2*L[:,:,:3]-e[:,:,None]   # premultiplied by how much of the pixel is covered
    full=np.dstack([D[:,:,:3],a,b[:,:,0],b[:,:,2],-b[:,:,1],e]).reshape(SIDE,BIG,SIDE,BIG,8).mean((1,3))
    out[j*SIDE:(j+1)*SIDE,i*SIDE:(i+1)*SIDE]=full[::-1]   # upwards, like the viewer's sheet
os.remove(f); np.save(f'{grow.WORK}/{name}.npy',out); print(name,'took',round(time.time()-t0),'seconds',flush=True)
