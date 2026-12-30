import sys; sys.path.insert(0, sys.argv[1])
from base import *
v = shape({'macrodetails/caucasian-male-young': 1, 'macrodetails/universal-male-young-maxmuscle-averageweight': 1})
print(v[GV['body']].max(0), len(BODY), len(BONES)); J = dict(zip(BONES, joints(v))); print({k: J[k].round(3).tolist() for k in ('pelvis','upperarm_l','hand_l','foot_l','ball_l','calf_l','head')})
A = SRC + '/packs/makehuman_system_assets/'
for f in ('clothes/shoes05/shoes05', 'clothes/shoes06/shoes06', 'hair/short01/short01', 'hair/short04/short04', 'eyes/low-poly/low-poly', 'teeth/teeth_base/teeth_base'):
    P = mhclo(A + f + '.mhclo'); q = P.fit(v); print(P.nom, len(q), len(P.faces), q.min(0).round(3), q.max(0).round(3), len(P.cut), P.scale)
