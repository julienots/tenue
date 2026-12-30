"""Construit l'athlète et le public (base MakeHuman, CC0) et les exporte en GLB."""
import os
import bpy, bmesh, gzip, json, math, random
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

ICI = os.path.dirname(os.path.abspath(__file__))
D = ICI + '/assets/makehuman/'
OUT = os.environ.get('SORTIE', ICI + '/site') + '/'
RIG = json.load(open(D + 'rigs/standard/rig.game_engine.json'))
RIG = RIG.get('bones', RIG)
WEIGHTS = json.load(open(D + 'rigs/standard/weights.game_engine.json'))['weights']
BASE, FACES, GROUPS, EYE = [], [], {}, {'l': [], 'r': []}
cur = None
for line in open(D + '3dobjs/base.obj'):
    p = line.split()
    if not p:
        continue
    if p[0] == 'v':
        BASE.append([float(x) for x in p[1:4]])
    elif p[0] == 'g':
        cur = p[1]
    elif p[0] == 'f':
        f = [int(x.split('/')[0]) - 1 for x in p[1:]]
        GROUPS.setdefault(cur, set()).update(f)
        if cur == 'body':
            FACES.append(f)
        elif cur in ('helper-l-eye', 'helper-r-eye'):
            EYE[cur[7]].append(f)

ATHLETE = {
    'macrodetails/caucasian-male-young': 1.0,
    'macrodetails/universal-male-young-maxmuscle-minweight': 0.45,
    'macrodetails/universal-male-young-maxmuscle-averageweight': 0.55,
    'torso/torso-muscle-dorsi-incr': 0.75, 'torso/torso-muscle-pectoral-incr': 0.45,
    'torso/torso-vshape-incr': 0.45, 'stomach/stomach-tone-incr': 0.9, 'buttocks/buttocks-volume-decr': 0.35,
    **{f'arms/{s}-upperarm-shoulder-muscle-incr': 0.7 for s in 'lr'},
    **{f'arms/{s}-upperarm-muscle-incr': 0.55 for s in 'lr'},
    **{f'arms/{s}-lowerarm-muscle-incr': 0.45 for s in 'lr'},
    **{f'legs/{s}-upperleg-muscle-decr': 0.25 for s in 'lr'},
}
CIVIL = {
    'macrodetails/caucasian-male-young': 1.0,
    'macrodetails/universal-male-young-averagemuscle-averageweight': 1.0,
}

class Body:
    def __init__(self, targets):
        v = [list(x) for x in BASE]
        for name, w in targets.items():
            for line in gzip.open(D + 'targets/' + name + '.target.gz', 'rt'):
                p = line.split()
                if len(p) == 4 and not line.startswith('#'):
                    for k in range(3):
                        v[int(p[0])][k] += float(p[k + 1]) * w
        co = [Vector((x[0], -x[2], x[1])) * 0.1 for x in v]
        floor = min(co[i].z for f in FACES for i in f)
        self.co = [c - Vector((0, 0, floor)) for c in co]

    def mean(self, ids):
        ids = list(ids)
        return sum((self.co[i] for i in ids), Vector()) / len(ids)

    def joint(self, spec):
        if spec['strategy'] == 'CUBE':
            return self.mean(GROUPS[spec['cube_name']])
        return self.mean(spec.get('vertex_indices') or [spec['vertex_index']])

    def J(self, bone):
        return self.joint(RIG[bone]['head'])

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def build(body):
    used = sorted({i for f in FACES for i in f})
    idx = {v: n for n, v in enumerate(used)}
    me = bpy.data.meshes.new('corps')
    me.from_pydata([body.co[i] for i in used], [], [[idx[i] for i in f] for f in FACES])
    me.update()
    ob = bpy.data.objects.new('corps', me)
    bpy.context.collection.objects.link(ob)
    arm = bpy.data.armatures.new('rig')
    ao = bpy.data.objects.new('rig', arm)
    bpy.context.collection.objects.link(ao)
    bpy.context.view_layer.objects.active = ao
    bpy.ops.object.mode_set(mode='EDIT')
    for name, b in RIG.items():
        e = arm.edit_bones.new(name)
        e.head, e.tail, e.roll = body.joint(b['head']), body.joint(b['tail']), b.get('roll', 0)
    for name, b in RIG.items():
        if b.get('parent'):
            arm.edit_bones[name].parent = arm.edit_bones[b['parent']]
    bpy.ops.object.mode_set(mode='OBJECT')
    for name, pairs in WEIGHTS.items():
        g = ob.vertex_groups.new(name=name)
        for v, w in pairs:
            if v in idx:
                g.add([idx[v]], w, 'REPLACE')
    ob.parent = ao
    ob.modifiers.new('arm', 'ARMATURE').object = ao
    return ob, me, ao

def edit(me, fn):
    bm = bmesh.new()
    bm.from_mesh(me)
    fn(bm)
    bm.to_mesh(me)
    bm.free()
    me.update()

def mat(me, name, rgb, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n = m.node_tree.nodes['Principled BSDF']
    n.inputs['Base Color'].default_value = (*rgb, 1)
    n.inputs['Roughness'].default_value = rough
    me.materials.append(m)
    return len(me.materials) - 1

def use_colors(m, layer='Color'):
    a = m.node_tree.nodes.new('ShaderNodeVertexColor')
    a.layer_name = layer
    m.node_tree.links.new(a.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])

ARMS = {n for n in RIG if n.split('_')[0] in ('lowerarm', 'hand', 'upperarm', 'thumb', 'index', 'middle', 'ring', 'pinky')}
HANDS = {n for n in RIG if n.split('_')[0] in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')}

def weight_of(ob, me, names):
    ids = {g.index for g in ob.vertex_groups if g.name in names}
    return [sum(g.weight for g in v.groups if g.group in ids) for v in me.vertices]

def neighbours(me):
    nb = [[] for _ in me.vertices]
    for e in me.edges:
        a, b = e.vertices
        nb[a].append(b)
        nb[b].append(a)
    return nb

def smooth(vals, nb, n):
    for _ in range(n):
        vals = [(vals[i] + sum((vals[j] for j in k), vals[i] * 0) / len(k)) * 0.5 if k else vals[i] for i, k in enumerate(nb)]
    return vals

def hair_mask(me, head, top, face_y):
    hw = []
    for v in me.vertices:
        c, on = v.co, 0.0
        if c.z > head.z - 0.02:
            rel, back = (c.z - head.z) / (top - head.z), (c.y - face_y) / 0.2
            ear = abs(c.x) > 0.066 and 0.1 < rel < 0.62
            if not ear and (rel > 0.80 or (back > 0.42 and rel > 0.45) or (back > 0.62 and rel > 0.22)):
                on = 1.0
        hw.append(on)
    return hw

def shoes(body, me, ao, z_cut, m_shoe, m_sole):
    """Enveloppe convexe de chaque pied, avec une vraie semelle en débord."""
    clouds = {'l': [], 'r': []}
    def cut(bm):
        faces = [f for f in bm.faces if all(v.co.z < z_cut + 0.001 for v in f.verts)]
        for f in faces:
            for v in f.verts:
                clouds['l' if v.co.x > 0 else 'r'].append(v.co.copy())
        bmesh.ops.delete(bm, geom=faces, context='FACES')
    edit(me, cut)
    out = []
    for side, cloud in clouds.items():
        cx, cy = sum(p.x for p in cloud) / len(cloud), sum(p.y for p in cloud) / len(cloud)
        h = bmesh.new()
        for p in cloud:
            h.verts.new((cx + (p.x - cx) * 1.10, cy + (p.y - cy) * 1.05, max(p.z * 1.05, 0)))
        r = bmesh.ops.convex_hull(h, input=h.verts[:])
        bmesh.ops.delete(h, geom=[g for g in r['geom_interior'] if isinstance(g, bmesh.types.BMVert)], context='VERTS')
        bmesh.ops.triangulate(h, faces=h.faces[:])
        for _ in range(3):
            bmesh.ops.subdivide_edges(h, edges=[e for e in h.edges if e.calc_length() > 0.014], cuts=1)
            bmesh.ops.triangulate(h, faces=h.faces[:])
        for _ in range(4):
            bmesh.ops.smooth_vert(h, verts=h.verts[:], factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
        for z in (0.020, 0.024):
            bmesh.ops.bisect_plane(h, geom=h.verts[:] + h.edges[:] + h.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
        h.normal_update()
        for v in h.verts:
            if v.co.z < 0.0205:
                n = Vector((v.co.x - cx, v.co.y - cy, 0))
                v.co += n.normalized() * 0.006
        bmesh.ops.recalc_face_normals(h, faces=h.faces[:])
        sm = bpy.data.meshes.new('chaussure_' + side)
        sm.materials.append(m_shoe)
        sm.materials.append(m_sole)
        for f in h.faces:
            f.smooth = True
            f.material_index = int(f.calc_center_median().z < 0.0235)
        h.to_mesh(sm)
        h.free()
        so = bpy.data.objects.new('chaussure_' + side, sm)
        bpy.context.collection.objects.link(so)
        so.vertex_groups.new(name='foot_' + side).add(list(range(len(sm.vertices))), 1.0, 'REPLACE')
        so.parent = ao
        so.modifiers.new('arm', 'ARMATURE').object = ao
        out.append(so)
    return out

def athlete():
    reset()
    body = Body(ATHLETE)
    ob, me, ao = build(body)
    hip, knee, ankle, head = body.J('thigh_l').z, body.J('calf_l').z, body.J('foot_l').z, body.J('head')

    # relief musculaire : on accentue l'écart entre la surface et sa version lissée
    nb = neighbours(me)
    pos = [v.co.copy() for v in me.vertices]
    soft = smooth(pos, nb, 26)
    keep = weight_of(ob, me, HANDS | {'head', 'neck_01', 'foot_l', 'foot_r', 'ball_l', 'ball_r'})
    normals = [v.normal.copy() for v in me.vertices]
    for i, v in enumerate(me.vertices):
        d = (pos[i] - soft[i]).dot(normals[i])
        v.co += normals[i] * max(-0.006, min(0.006, d * 0.55)) * (1 - min(keep[i], 1))
    me.update()

    hem, w0, w1, z_shoe = knee + 0.045, hip + 0.105, hip + 0.135, ankle + 0.02
    cuffs = []
    for s in 'lr':
        a, b = body.J('lowerarm_' + s), body.J('hand_' + s)
        d = (b - a).normalized()
        cuffs += [(b - d * 0.012, d, a.x > 0), (b - d * 0.072, d, a.x > 0)]
    def cuts(bm):
        for z in (z_shoe, hem, w0, w1):
            bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1))
        for co, d, left in cuffs:
            fs = [f for f in bm.faces if (f.calc_center_median() - co).length < 0.09]
            bmesh.ops.bisect_plane(bm, geom=list({v for f in fs for v in f.verts}) + list({e for f in fs for e in f.edges}) + fs,
                                   plane_co=co, plane_no=d)
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if all(v.co.z > head.z - 0.02 for v in e.verts)],
                                  cuts=2, use_grid_fill=True, smooth=0.6)
    edit(me, cuts)

    skin = mat(me, 'peau', (1, 1, 1), 0.5)
    short = mat(me, 'short', (0.03, 0.03, 0.035), 0.85)
    band = mat(me, 'ceinture', (0.75, 0.16, 0.02), 0.6)
    wrap = mat(me, 'poignet', (0.03, 0.03, 0.035), 0.9)
    shoe = mat(me, 'chaussure', (0.62, 0.60, 0.55), 0.55)
    sole = mat(me, 'semelle', (0.05, 0.05, 0.05), 0.8)

    aw = weight_of(ob, me, ARMS)
    region = {}
    for p in me.polygons:
        c = p.center
        arms = sum(aw[i] for i in p.vertices) / len(p.vertices)
        m = skin
        if arms < 0.3 and abs(c.x) < 0.24 and hem < c.z < w1:
            m = band if c.z > w0 else short
        elif arms > 0.5:
            for k in (0, 2):
                co, d, left = cuffs[k]
                t = (c - co).dot(d)
                if (c.x > 0) == left and -0.060 < t < 0 and (c - co - d * t).length < 0.06:
                    m = wrap
        p.material_index = m
        p.use_smooth = True
        region.setdefault(m, set()).update(p.vertices)
    normals = [v.normal.copy() for v in me.vertices]
    for i in region[short] | region[band]:
        z = me.vertices[i].co.z
        k = max(0, min(1, (w0 - z) / (w0 - hem)))
        me.vertices[i].co += normals[i] * (0.006 + 0.011 * k)
    for i in region[wrap]:
        me.vertices[i].co += normals[i] * 0.0035
    me.update()

    # masques par sommet : R = cheveux, V = relief et ombre, B = sourcils et lèvres
    nb = neighbours(me)
    top = max(v.co.z for v in me.vertices)
    face_y = min(v.co.y for v in me.vertices if v.co.z > head.z)
    hw = smooth(hair_mask(me, head, top, face_y), nb, 3)
    ns = [v.normal.copy() for v in me.vertices]
    curv = []
    for i, k in enumerate(nb):
        p = me.vertices[i].co
        curv.append(sum(ns[i].dot((me.vertices[j].co - p).normalized()) for j in k) / len(k) if k else 0)
    curv = smooth(curv, nb, 2)
    tree = BVHTree.FromPolygons([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    random.seed(3)
    dirs = []
    for i in range(28):
        z = 1 - (i + 0.5) / 28
        a = i * 2.39996
        r = math.sqrt(1 - z * z)
        dirs.append(Vector((math.cos(a) * r, math.sin(a) * r, z)))
    ao_ = []
    for i, v in enumerate(me.vertices):
        q = Vector((0, 0, 1)).rotation_difference(ns[i])
        o = v.co + ns[i] * 0.003
        hit = sum(1 for d in dirs if tree.ray_cast(o, q @ d, 0.10)[0] is not None)
        ao_.append(1 - hit / len(dirs))
    ao_ = smooth(ao_, nb, 2)
    eyes = [body.mean(GROUPS['joint-l-eye']), body.mean(GROUPS['joint-r-eye'])]
    col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for v in me.vertices:
        i = v.index
        relief = max(0, min(1, 0.62 - curv[i] * 1.5)) * (0.45 + 0.55 * ao_[i])
        dark = 0
        for e in eyes:
            dx, dz = v.co.x - e.x, v.co.z - e.z
            if v.co.y < e.y + 0.012:
                dark = max(dark, min(1, 1.6 * max(0, 1 - (dx / 0.026) ** 4 - ((dz - 0.020 + 4 * dx * dx) / 0.0055) ** 2)))
        col.data[i].color = (min(hw[i] * 1.5, 1), relief, dark, 1)
        if hw[i] > 0.02:
            v.co += ns[i] * 0.008 * hw[i]
    use_colors(me.materials[skin])

    # yeux
    for s in 'lr':
        ids = sorted({i for f in EYE[s] for i in f})
        ix = {v: n for n, v in enumerate(ids)}
        em = bpy.data.meshes.new('oeil_' + s)
        em.from_pydata([body.co[i] for i in ids], [], [[ix[i] for i in f] for f in EYE[s]])
        em.update()
        for p in em.polygons:
            p.use_smooth = True
        k = mat(em, 'oeil', (1, 1, 1), 0.12)
        c = sum((v.co for v in em.vertices), Vector()) / len(em.vertices)
        ec = em.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        for v in em.vertices:
            a = (v.co - c).normalized().dot(Vector((0, -1, 0)))
            ec.data[v.index].color = (0.01, 0.008, 0.006, 1) if a > 0.965 else (0.10, 0.05, 0.02, 1) if a > 0.86 else (0.62, 0.58, 0.55, 1)
        use_colors(em.materials[k])
        eo = bpy.data.objects.new('oeil_' + s, em)
        bpy.context.collection.objects.link(eo)
        eo.vertex_groups.new(name='head').add(list(range(len(ids))), 1.0, 'REPLACE')
        eo.parent = ao
        eo.modifiers.new('arm', 'ARMATURE').object = ao

    shoes(body, me, ao, z_shoe, me.materials[shoe], me.materials[sole])
    bpy.ops.export_scene.gltf(filepath=OUT + 'athlete.glb', export_format='GLB', export_animations=False,
                              export_yup=True, export_apply=False)
    print('ATHLETE sommets', len(me.vertices), 'taille', round(top, 3))

FEMME = {'macrodetails/caucasian-female-young': 1.0, 'macrodetails/universal-female-young-averagemuscle-averageweight': 1.0}
SPORT = {'macrodetails/caucasian-male-young': 1.0, 'macrodetails/universal-male-young-maxmuscle-averageweight': 0.7, 'macrodetails/universal-male-young-averagemuscle-averageweight': 0.3}

def crowd():
    """Spectateurs, participants, juges et speaker, répétés par centaines dans le jeu."""
    reset()
    H, F, A = Body(CIVIL), Body(FEMME), Body(SPORT)
    down = {'upperarm_l': (0, 44), 'upperarm_r': (0, -44), 'lowerarm_l': (-14, 0), 'lowerarm_r': (-14, 0)}
    up = {'upperarm_l': (0, -92), 'upperarm_r': (0, 92), 'lowerarm_l': (-25, -18), 'lowerarm_r': (-25, 18)}
    clap = {'upperarm_l': (-32, 38), 'upperarm_r': (-32, -38), 'lowerarm_l': (-85, -25), 'lowerarm_r': (-85, 25)}
    film = {'upperarm_l': (0, 44), 'upperarm_r': (-62, -30), 'lowerarm_l': (-14, 0), 'lowerarm_r': (-62, 8)}
    sit = {'thigh_l': (-118, 0), 'thigh_r': (-112, 0), 'calf_l': (112, 0), 'calf_r': (118, 0), 'upperarm_l': (-48, 34), 'upperarm_r': (-48, -34), 'lowerarm_l': (-40, -18), 'lowerarm_r': (-40, 18)}
    mic = {'upperarm_l': (-20, 22), 'upperarm_r': (-34, -36), 'lowerarm_l': (-38, 6), 'lowerarm_r': (-112, 34)}
    # nom : corps, pose, densité, torse nu, accessoire
    poses = {
        'p_down': (H, down, .058, 0, None), 'p_up': (H, up, .058, 0, None), 'p_clap': (H, clap, .058, 0, None),
        'p_film': (H, film, .06, 0, 'tel'), 'p_sit': (H, sit, .06, 0, None),
        'f_down': (F, down, .06, 0, None), 'f_up': (F, up, .06, 0, None), 'f_clap': (F, clap, .06, 0, None), 'f_film': (F, film, .06, 0, 'tel'),
        'a_down': (A, down, .11, 1, None), 'a_clap': (A, clap, .11, 1, None), 'a_sit': (A, sit, .11, 1, None),
        'mc': (H, mic, .16, 0, 'mic'),
    }
    final = []
    for name, (body, pose, ratio, bare, prop) in poses.items():
        ob, me, ao = build(body)
        fem = body is F
        head, hip = body.J('head'), body.J('thigh_l').z
        neck, ankle, knee = body.J('neck_01').z, body.J('foot_l').z, body.J('calf_l').z
        top = max(v.co.z for v in me.vertices)
        face_y = min(v.co.y for v in me.vertices if v.co.z > head.z)
        hw = hair_mask(me, head, top, face_y)
        fore = weight_of(ob, me, {n for n in ARMS if not n.startswith('upperarm')})
        arm = weight_of(ob, me, ARMS)
        col = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        ns = [v.normal.copy() for v in me.vertices]
        waist = hip + (.06 if bare else -.02)
        # visage : orbites et bouche rebouchées (peintes dans le shader), repère en unités d'yeux
        eye = body.mean(GROUPS['joint-l-eye'])
        ex = abs(eye.x)
        lip = min(v.co.y for v in me.vertices if abs(v.co.x) < .01 and abs(v.co.z - eye.z + 2.1 * ex) < .012)
        uv = me.attributes.new('visage', 'FLOAT2', 'POINT')
        for v in me.vertices:
            u, w = v.co.x / ex, (v.co.z - eye.z) / ex
            uv.data[v.index].vector = (u, w)
            if v.co.y < head.y and hw[v.index] < .5:
                if (abs(abs(u) - 1) / .85) ** 2 + (w / .55) ** 2 < 1:
                    v.co.y = eye.y - .0125 + .012 * (abs(u) - 1) * (abs(u) > 1) + .004 * abs(w)
                elif abs(u) < 1.05 and abs(w + 2.1) < .5:
                    v.co.y = lip + .013 * u * u
        for v in me.vertices:
            i, z = v.index, v.co.z
            if fem and arm[i] < .3 and z > neck - .10 and v.co.y > head.y + .015 + .05 * (z < neck + .03) and abs(v.co.x) < .10:
                hw[i] = 1.0  # cheveux longs
            shirt = 0. if bare else float((waist < z < neck + 0.005 or arm[i] > 0.5) and fore[i] < 0.35 and hw[i] < 0.5)
            legs = float(z <= waist and arm[i] < 0.5 and (not bare or z > knee - .02))
            col.data[i].color = (shirt, legs, max(hw[i], float(z < ankle)), 1)
            v.co += ns[i] * (0.022 * shirt + 0.018 * legs + (0.022 if fem else 0.014) * hw[i])
        for p in me.polygons:
            p.use_smooth = True
        use_colors(me.materials[mat(me, 'public', (1, 1, 1), 0.85)])
        bpy.context.view_layer.update()
        for bone in [b for b in ('thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r') if b in pose]:
            rx, ry = pose[bone]
            pb = ao.pose.bones[bone]
            m = pb.matrix.copy()
            rot = Matrix.Rotation(math.radians(ry), 4, 'Y') @ Matrix.Rotation(math.radians(rx), 4, 'X')
            pb.matrix = Matrix.Translation(m.translation) @ rot @ Matrix.Translation(-m.translation) @ m
            bpy.context.view_layer.update()
        hand = ao.pose.bones['middle_01_r'].matrix.translation.copy()
        fdir = (hand - ao.pose.bones['lowerarm_r'].matrix.translation).normalized()
        dec = ob.modifiers.new('dec', 'DECIMATE')
        dec.ratio = ratio
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        nm = bpy.data.meshes.new_from_object(ev)
        layer = nm.uv_layers.new(name='UVMap')
        for lp in nm.loops:
            layer.data[lp.index].uv = nm.attributes['visage'].data[lp.vertex_index].vector
        bm = bmesh.new()
        bm.from_mesh(nm)
        cl = bm.verts.layers.float_color.get('Color')
        def prop_part(ret, c):
            for v in ret['verts']:
                v[cl] = c
        if prop == 'tel':
            M = Matrix.Translation(hand + Vector((0, -.03, .05))) @ Matrix.Diagonal((.075, .010, .15, 1))
            prop_part(bmesh.ops.create_cube(bm, size=1, matrix=M), (0, 0, 1, 1))
        if prop == 'mic':
            q = Vector((0, 0, 1)).rotation_difference(Vector((-.25, .35, 1)).normalized())
            M = Matrix.Translation(hand + Vector((0, 0, .03))) @ q.to_matrix().to_4x4()
            prop_part(bmesh.ops.create_cone(bm, segments=12, radius1=.013, radius2=.019, depth=.17, cap_ends=True, matrix=M), (0, 0, 1, 1))
            prop_part(bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=.031, matrix=M @ Matrix.Translation((0, 0, .10))), (0, 0, 1, 1))
        low = min(v.co.z for v in bm.verts)
        for v in bm.verts:
            v.co.z -= low
        for f in bm.faces:
            f.smooth = True
        bm.to_mesh(nm)
        bm.free()
        no = bpy.data.objects.new(name, nm)
        final.append((no, name))
        bpy.data.objects.remove(ob)
        bpy.data.objects.remove(ao)
    for no, name in final:
        bpy.context.collection.objects.link(no)
        no.name = name
        print(name, len(no.data.polygons), 'faces')
    bpy.ops.export_scene.gltf(filepath=OUT + 'public.glb', export_format='GLB', export_animations=False, export_yup=True)

import sys
if 'public' not in sys.argv:
    athlete()
if 'athlete' not in sys.argv:
    crowd()
