"""Short, jogging, débardeur et tee-shirt : patrons tirés du corps, tombé simulé dans Blender."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from base import *
from morpho import REF, m
import bpy, bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else sys.argv[-1]
V = shape(REF); J = dict(zip(BONES, joints(V)))
B = lambda p: Vector((p[0], -p[2], p[1]))          # vers Blender, z en haut
hip, knee, ankle, neck, head = J['thigh_l'][1], J['calf_l'][1], J['foot_l'][1], J['neck_01'][1], J['head'][1]
armw = W[:, [i for i, b in enumerate(BONES) if b.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky')]].sum(1)
TRI = [[f[0][0], f[i][0], f[i + 1][0]] for f in BODY for i in range(1, len(f) - 1)]
BVH = BVHTree.FromPolygons([B(p) for p in V], TRI)

def bary(p, a, b, c):
    v0, v1, v2 = b - a, c - a, p - a; d00, d01, d11, d20, d21 = v0 @ v0, v0 @ v1, v1 @ v1, v2 @ v0, v2 @ v1; k = d00 * d11 - d01 * d01 or 1e-12
    v, w = (d11 * d20 - d01 * d21) / k, (d00 * d21 - d01 * d20) / k; return np.clip([1 - v - w, v, w], 0, 1)

def patron(nom, keep, planes, loose, pin, frames=45, subdiv=1, mass=.3, bend=.6):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    body = bpy.data.meshes.new('b'); body.from_pydata([B(p) for p in V], [], [[a for a, _ in f] for f in BODY]); bo = bpy.data.objects.new('b', body); sc.collection.objects.link(bo)
    bo.modifiers.new('c', 'COLLISION'); bo.collision.thickness_outer = .004; bo.collision.cloth_friction = 12
    src = GROUPS['helper-tights']; me = bpy.data.meshes.new(nom); me.from_pydata([B(p) for p in V], [], [[a for a, _ in f] for f in src])
    bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    for co, no in planes:
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=B(co), plane_no=B(no), clear_outer=False)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context='FACES')
    if subdiv: bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=subdiv, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.normal_update()
    nrm = {v: v.normal.copy() for v in bm.verts}
    for v in bm.verts: v.co += loose(v.co, nrm[v])
    bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(nom, me); sc.collection.objects.link(ob)
    g = ob.vertex_groups.new(name='pin')
    for v in me.vertices:
        w = pin(v.co)
        if w > 0: g.add([v.index], min(w, 1), 'REPLACE')
    c = ob.modifiers.new('cloth', 'CLOTH'); s = c.settings; s.quality = 8; s.mass = mass; s.tension_stiffness = 18; s.compression_stiffness = 14; s.shear_stiffness = 6; s.bending_stiffness = bend; s.vertex_group_mass = 'pin'; s.air_damping = 2
    k = c.collision_settings; k.collision_quality = 4; k.distance_min = .004; k.use_self_collision = True; k.self_distance_min = .004
    c.point_cache.frame_end = frames; sc.frame_end = frames
    for f in range(1, frames + 1): sc.frame_set(f)
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()); r = bpy.data.meshes.new_from_object(ev)
    bm = bmesh.new(); bm.from_mesh(r)
    for _ in range(2): bmesh.ops.smooth_vert(bm, verts=[v for v in bm.verts if not v.is_boundary], factor=.35, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.verts.ensure_lookup_table()
    # la peau ne dépasse jamais : on repousse ce qui est trop près
    for v in bm.verts:
        co, n, i, d = BVH.find_nearest(v.co)
        if (v.co - co).dot(n) < .005: v.co = co + n * .005
    P = np.array([[v.co.x, v.co.z, -v.co.y] for v in bm.verts]); F = np.array([[v.index for v in f.verts] for f in bm.faces])
    ids, w, off = [], [], []
    for p in P:
        co, n, i, d = BVH.find_nearest(B(p)); t = TRI[i]; q = np.array([co.x, co.z, -co.y]); b = bary(q, *V[t]); ids.append(t); w.append(b); off.append(p - (V[t] * b[:, None]).sum(0))
    ids, w, off = np.array(ids), np.array(w), np.array(off)
    # poids lissés : le tissu plie large, pas à angle vif
    sw = (W[ids] * w[:, :, None]).sum(1); nb = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]; bm.free()
    for _ in range(10): sw = np.array([sw[i] * .4 + sw[k].mean(0) * .6 if k else sw[i] for i, k in enumerate(nb)])
    print(nom, len(P), 'sommets', len(F), 'faces', P.min(0).round(3), P.max(0).round(3))
    return dict(pos=P, tri=F, ids=ids, w=w, off=off, sw=sw)

def run():
    waist = hip + .115; out = {}
    leg = lambda c: Vector((J['thigh_l'][0] * (1 if c.x > 0 else -1), -J['thigh_l'][2], 0))
    def low(hem, wide, ank=False):
        def loose(c, n):
            k = min(1, max(0, (waist - .035 - c.z) / (waist - .035 - hem))); k = k ** .8
            if ank: k = np.sin(np.pi * min(1, k * .97)) ** .6 if k < .985 else .05
            inn = max(0, -n.x * (1 if c.x > 0 else -1)); return n * (.006 + wide * k * (1 - .62 * inn))
        return loose
    out['short'] = patron('short', lambda c: knee + .035 < c.z < waist and abs(c.x) < .30 and True, [((0, waist, 0), (0, 1, 0)), ((0, knee + .035, 0), (0, 1, 0))], low(knee + .035, .034), lambda c: 1 if c.z > waist - .045 else 0)
    out['jogging'] = patron('jogging', lambda c: ankle + .045 < c.z < waist and abs(c.x) < .34, [((0, waist, 0), (0, 1, 0)), ((0, ankle + .045, 0), (0, 1, 0))], low(ankle + .045, .030, True), lambda c: 1 if c.z > waist - .045 or c.z < ankle + .085 else 0)
    U, L = J['upperarm_l'], J['lowerarm_l']; d = (L - U) / np.linalg.norm(L - U)
    def arm(c): return (abs(c.x) - U[0]) * d[0] + (c.z - U[1]) * d[1] + (-c.y - U[2]) * d[2]
    hemT = hip - .01
    tight = lambda a, b: (lambda c, n: n * (a + b * min(1, max(0, (neck - .12 - c.z) / .3))))
    cut = .155
    pl = [((0, hemT, 0), (0, 1, 0)), ((0, neck - .012, 0), (0, 1, .55)), (U + d * cut, d), ((U + d * cut) * [-1, 1, 1], d * [-1, 1, 1])]
    def keepT(c):
        if c.z < hemT or (c.z - (neck - .012)) + (-c.y) * .55 > 0: return False
        return arm(c) < cut and not (abs(c.x) > .30 and c.z < U[1] - .22)
    out['tee'] = patron('tee', keepT, pl, tight(.007, .016), lambda c: 1 if c.z > U[1] + .02 and abs(c.x) < U[0] else (.0), frames=35, bend=.4)
    # débardeur : grandes emmanchures, col profond
    def keepD(c):
        if c.z < hemT: return False
        y, x = c.z, abs(c.x); front = -c.y > .03
        if y > U[1] - .13:                       # au-dessus de l'aisselle : seulement la bretelle
            t = (y - (U[1] - .13)) / .2; lo = .02 + .075 * t if y > neck - (.16 if front else .07) else 0; hi = .165 - .05 * t
            return lo < x < hi and y < neck + .03
        return arm(c) < .02 or x < .2
    out['debardeur'] = patron('debardeur', keepD, [((0, hemT, 0), (0, 1, 0))], tight(.006, .012), lambda c: 1 if c.z > U[1] - .05 else 0, frames=35, bend=.4, subdiv=2)
    np.savez_compressed(OUT, **{f'{k}.{a}': v for k, d in out.items() for a, v in d.items()})
run()
