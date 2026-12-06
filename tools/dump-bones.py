# glb のボーン位置（バインド姿勢のワールド座標）を JSON に書き出す（テスト用）
import json, struct, sys
import numpy as np
d = open(sys.argv[1], 'rb').read()
l = struct.unpack('<I', d[12:16])[0]
j = json.loads(d[20:20 + l])
binoff = 20 + l + 8
skin = j['skins'][0]
acc = j['accessors'][skin['inverseBindMatrices']]
bv = j['bufferViews'][acc['bufferView']]
start = binoff + bv.get('byteOffset', 0) + acc.get('byteOffset', 0)
ibm = np.frombuffer(d[start:start + 64 * acc['count']], dtype='<f4').reshape(-1, 4, 4)
parent = {}
for i, n in enumerate(j['nodes']):
    for c in n.get('children', []): parent[c] = i
def depth(i):
    k = 0
    while i in parent: i = parent[i]; k += 1
    return k
bones = []
for bi, ni in enumerate(skin['joints']):
    m = np.linalg.inv(ibm[bi].T)  # glTF は列優先
    p = m[:3, 3]
    par = parent.get(ni)
    bones.append({'name': j['nodes'][ni].get('name', f'n{ni}'), 'parent': j['nodes'][par].get('name') if par is not None and par in skin['joints'] else None,
                  'worldPos': {'x': round(float(p[0]), 4), 'y': round(float(p[1]), 4), 'z': round(float(p[2]), 4)}, 'depth': depth(ni)})
mesh_acc = j['accessors'][j['meshes'][0]['primitives'][0]['attributes']['POSITION']]
bbox = {'min': mesh_acc['min'], 'max': mesh_acc['max']}
json.dump({'bones': bones, 'bbox': bbox}, open(sys.argv[2], 'w'), indent=1)
