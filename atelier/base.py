"""Corps MakeHuman (CC0) : lecture de la base, morphologies, vêtements ajustés sur la peau."""
import json, os
import numpy as np

ICI = os.path.dirname(os.path.abspath(__file__)); DEPOT = os.path.dirname(ICI)
MH = DEPOT + '/assets/makehuman/'
SRC = os.environ.get('SOURCES', '')  # dossier des paquets CC0 téléchargés, voir recuperer.sh
RIG = json.load(open(MH + 'rigs/standard/rig.game_engine.json')); RIG = RIG.get('bones', RIG)
WEIGHTS = json.load(open(MH + 'rigs/standard/weights.game_engine.json'))['weights']
BONES = []
def _walk(p):
    for n, b in RIG.items():
        if (b.get('parent') or None) == p: BONES.append(n); _walk(n)
_walk(None)

def obj(path):
    """sommets, uv, faces par groupe : liste de (sommet, uv)"""
    v, t, g, cur = [], [], {}, 'x'
    for line in open(path):
        p = line.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': t.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': cur = p[1]
        elif p[0] == 'f':
            f = []
            for x in p[1:]:
                a = x.split('/'); f.append((int(a[0]) - 1, int(a[1]) - 1 if len(a) > 1 and a[1] else 0))
            g.setdefault(cur, []).append(f)
    return np.array(v), np.array(t if t else [[0, 0]]), g

BASE, UV, GROUPS = obj(MH + '3dobjs/base.obj')
GV = {k: sorted({a for f in fs for a, _ in f}) for k, fs in GROUPS.items()}
BODY = GROUPS['body']
_T = np.load(SRC + '/targets.npz', allow_pickle=False) if SRC else None

def delta(targets):
    d = np.zeros_like(BASE)
    for name, w in targets.items():
        d[_T[f'targets/{name}.index']] += _T[f'targets/{name}.vector'] / 1000 * w
    return d

def shape(targets, scale=1.0):
    """position des sommets, en mètres, pieds au sol, y vers le haut et regard vers +z"""
    v = (BASE + delta(targets)) * .1 * scale
    v[:, 1] -= v[GV['body'], 1].min()
    return v

def joint(v, spec):
    if spec['strategy'] == 'CUBE': return v[GV[spec['cube_name']]].mean(0)
    return v[spec.get('vertex_indices') or [spec['vertex_index']]].mean(0)
def joints(v): return np.array([joint(v, RIG[b]['head']) for b in BONES])
def tails(v): return np.array([joint(v, RIG[b]['tail']) for b in BONES])

W = np.zeros((len(BASE), len(BONES)))
for _n, _pairs in WEIGHTS.items():
    for _i, _w in _pairs:
        if _i < len(BASE): W[_i, BONES.index(_n)] = _w

class Piece:
    """pièce accrochée à la peau : chaque sommet suit trois sommets du corps"""
    def __init__(self, nom, faces, uv, ids, w, off, scale=None):
        self.nom, self.faces, self.uv, self.ids, self.w, self.off, self.scale = nom, faces, np.array(uv), np.array(ids), np.array(w), np.array(off), scale
    def fit(self, v):
        o = self.off * .1
        if self.scale:
            o = o * np.array([abs(v[a][k] - v[b][k]) / d for k, (a, b, d) in enumerate(self.scale)])
        return (v[self.ids] * self.w[:, :, None]).sum(1) + o
    def weights(self): 
        return (W[self.ids] * np.abs(self.w)[:, :, None]).sum(1)

def mhclo(path, nom=None):
    d = os.path.dirname(path); ids, w, off, sc, cut, mode = [], [], [], {}, set(), None; objf = None
    for line in open(path):
        p = line.split()
        if not p or p[0].startswith('#'): continue
        if p[0] == 'obj_file': objf = p[1]
        elif p[0] in ('x_scale', 'y_scale', 'z_scale'): sc[p[0][0]] = (int(p[1]), int(p[2]), float(p[3]) * .1)
        elif p[0] == 'verts': mode = 'v'
        elif p[0] == 'delete_verts': mode = 'd'
        elif mode == 'v' and (p[0].lstrip('-').isdigit()):
            if len(p) == 1: ids.append([int(p[0])] * 3); w.append([1, 0, 0]); off.append([0, 0, 0])
            else: ids.append([int(x) for x in p[:3]]); w.append([float(x) for x in p[3:6]]); off.append([float(x) for x in p[6:9]] if len(p) > 6 else [0, 0, 0])
        elif mode == 'd':
            q = [x for x in p]; i = 0
            while i < len(q):
                if i + 2 < len(q) and q[i + 1] == '-': cut.update(range(int(q[i]), int(q[i + 2]) + 1)); i += 3
                else:
                    if q[i].isdigit(): cut.add(int(q[i]))
                    i += 1
        elif mode == 'd': mode = None
    v, t, g = obj(os.path.join(d, objf)); faces = [f for fs in g.values() for f in fs]
    P = Piece(nom or os.path.basename(path)[:-6], faces, t, ids[:len(v)], w[:len(v)], off[:len(v)], [sc[k] for k in 'xyz'] if len(sc) == 3 else None)
    P.cut = cut
    return P
