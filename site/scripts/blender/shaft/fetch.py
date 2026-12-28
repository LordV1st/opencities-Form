"""Downloads scans of Poly Haven, all free for any use (CC0), into the current folder.

    python3 fetch.py excavated_soil_wall quarry_wall_02 cliff_side dark_rock_02 rock_face_03 green_metal_rust metal_plate_02 oak_wood_planks
"""
import json,urllib.request,sys,concurrent.futures as f,os
UA={'User-Agent':'opencities'}
def get(u): return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90).read()
def one(a):
    n,m,res=a; k={'diff':'Diffuse','nor':'nor_gl','arm':'arm','disp':'Displacement'}[m]; o=f'{n}_{m}.jpg'
    if os.path.exists(o): return
    d=json.loads(get(f'https://api.polyhaven.com/files/{n}'))
    if k not in d: k={'Diffuse':'diffuse','Displacement':'displacement'}.get(k,k)
    if k not in d: return print('missing',n,m,list(d))
    x=d[k][res]; x=x.get('jpg') or x['png']
    open(o,'wb').write(get(x['url'])); return o
jobs=[(n,m,'2k') for n in sys.argv[1:] for m in ('diff','nor','arm','disp')]
with f.ThreadPoolExecutor(6) as p: print(len([x for x in p.map(one,jobs) if x]))
