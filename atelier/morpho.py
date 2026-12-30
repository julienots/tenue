"""Morphologies et visages des athlètes. Personnages inventés : aucun visage réel n'a servi de modèle."""

def m(*ds):
    o = {}
    for d in ds:
        for k, w in d.items():
            for q in ([k.replace('*', s) for s in 'lr'] if '*' in k else [k]): o[q] = o.get(q, 0) + w
    return o
U = 'macrodetails/universal-male-young-'
def corps(sec, masse, moyen=0.0, gras=0.0):
    """part de chaque gabarit : très sec, massif, sportif ordinaire"""
    return {U + 'maxmuscle-minweight': sec, U + 'maxmuscle-averageweight': masse, U + 'averagemuscle-averageweight': moyen, U + 'maxmuscle-maxweight': gras}
def peau(cau=0.0, afr=0.0, asi=0.0): return {f'macrodetails/{k}-male-young': w for k, w in (('caucasian', cau), ('african', afr), ('asian', asi)) if w}
# un pratiquant de statiques : épaules et dorsaux larges, avant-bras forts, taille fine, jambes légères
CALI = {'torso/torso-muscle-dorsi-incr': .7, 'torso/torso-muscle-pectoral-incr': .4, 'torso/torso-vshape-incr': .4, 'stomach/stomach-tone-incr': .9, 'buttocks/buttocks-volume-decr': .3,
        'armslegs/*-upperarm-shoulder-muscle-incr': .65, 'armslegs/*-upperarm-muscle-incr': .5, 'armslegs/*-lowerarm-muscle-incr': .5, 'armslegs/*-upperleg-muscle-decr': .3}
REF = m(peau(1), corps(.45, .55), {'torso/torso-muscle-dorsi-incr': .75, 'torso/torso-muscle-pectoral-incr': .45, 'torso/torso-vshape-incr': .45, 'stomach/stomach-tone-incr': .9, 'buttocks/buttocks-volume-decr': .35,
        'armslegs/*-upperarm-shoulder-muscle-incr': .7, 'armslegs/*-upperarm-muscle-incr': .55, 'armslegs/*-lowerarm-muscle-incr': .45, 'armslegs/*-upperleg-muscle-decr': .25})
A = 'armslegs/*-'
# nom : (échelle, morphologie)
CORPS = {
  'moi': (1.0, m(peau(.75, .1, .15), corps(.5, .5), CALI, {'chin/chin-width-incr': .25, 'nose/nose-width2-decr': .3, 'head/head-oval': .3, 'mouth/mouth-scale-horiz-incr': .2, 'eyebrows/eyebrows-trans-down': .25})),
  # seize ans et demi, long et fin
  'noa': (.985, m(peau(1), corps(.55, .0, .45), {'torso/torso-vshape-incr': .25, 'stomach/stomach-tone-incr': .5, 'torso/torso-scale-horiz-decr': .35, 'neck/neck-scale-horiz-decr': .5, A + 'upperarm-shoulder-muscle-incr': .1,
        'head/head-age-decr': .7, 'nose/nose-point-up': .6, 'nose/nose-scale-vert-decr': .4, 'chin/chin-width-decr': .5, 'cheek/*-cheek-volume-incr': .4, 'ears/*-ear-wing-incr': .6, 'eyes/*-eye-scale-incr': .4, 'mouth/mouth-scale-horiz-decr': .3})),
  # gros tirage : dos énorme, jambes fines
  'idris': (1.02, m(peau(0, 1), corps(.3, .7), CALI, {'torso/torso-muscle-dorsi-incr': .5, 'neck/neck-scale-horiz-incr': .5, A + 'upperleg-muscle-decr': .3, 'head/head-square': .4, 'chin/chin-bones-incr': .5, 'mouth/mouth-lowerlip-volume-incr': .3, 'forehead/forehead-scale-vert-incr': .3})),
  'milo': (.99, m(peau(.9, .1), corps(.7, .3), CALI, {'head/head-triangular': .5, 'cheek/*-cheek-bones-incr': .5, 'nose/nose-curve-concave': .4, 'chin/chin-prominent-incr': .4, 'mouth/mouth-angles-up': .5, 'eyes/*-eye-corner2-up': .4, 'forehead/forehead-scale-vert-decr': .3})),
  # petit et compact
  'tarek': (.955, m(peau(.7, .3), corps(.1, .8, 0, .1), CALI, {'torso/torso-muscle-pectoral-incr': .4, 'neck/neck-scale-horiz-incr': .6, 'neck/neck-scale-vert-decr': .4, 'nose/nose-hump-incr': .9, 'nose/nose-scale-vert-incr': .4, 'nose/nose-width2-incr': .4, 'chin/chin-width-incr': .6, 'eyebrows/eyebrows-trans-down': .5, 'head/head-rectangular': .3})),
  # équilibriste, très sec
  'luca': (.975, m(peau(1), corps(.9, .1), CALI, {'torso/torso-scale-horiz-decr': .2, A + 'upperarm-muscle-incr': -.2, 'head/head-diamond': .5, 'cheek/*-cheek-inner-decr': .6, 'nose/nose-scale-depth-incr': .5, 'nose/nose-hump-incr': .4, 'chin/chin-height-incr': .4, 'mouth/mouth-lowerlip-volume-incr': .3})),
  # planche : épaules et pectoraux d'abord
  'yanis': (1.005, m(peau(.6, .4), corps(.35, .65), CALI, {A + 'upperarm-shoulder-muscle-incr': .5, 'torso/torso-muscle-pectoral-incr': .4, 'head/head-invertedtriangular': .4, 'cheek/*-cheek-bones-incr': .7, 'eyebrows/eyebrows-angle-down': .5, 'eyes/*-eye-height2-decr': .4, 'nose/nose-width3-incr': .3, 'chin/chin-jaw-drop-incr': .2, 'chin/chin-prominent-incr': .3})),
  # grand blond, lignes longues
  'sven': (1.055, m(peau(1), corps(.6, .4), CALI, {'armslegs/lowerlegs-height-incr': .15, 'head/head-rectangular': .7, 'chin/chin-height-incr': .5, 'chin/chin-cleft-incr': .7, 'nose/nose-scale-vert-incr': .3, 'nose/nose-width1-decr': .4, 'forehead/forehead-nubian-decr': .3, 'eyes/*-eye-trans-in': .2, 'cheek/*-cheek-inner-decr': .4})),
  'kofi': (1.035, m(peau(0, 1), corps(.75, .25), CALI, {A + 'lowerarm-muscle-incr': .4, 'head/head-oval': .7, 'head/head-back-scale-depth-incr': .4, 'nose/nose-width3-decr': .4, 'cheek/*-cheek-bones-incr': .4, 'chin/chin-triangle': .3, 'eyes/*-eye-corner2-up': .3, 'mouth/mouth-scale-vert-incr': .2})),
  'dario': (.98, m(peau(.85, .15), corps(.45, .55), CALI, {'head/head-square': .3, 'nose/nose-point-down': .4, 'nose/nose-curve-convex': .5, 'nose/nose-volume-incr': .3, 'mouth/mouth-laugh-lines-in': .6, 'eyes/*-eye-bag-incr': .4, 'eyebrows/eyebrows-angle-up': .3, 'head/head-age-incr': .35})),
  # gymnaste : bras épais, buste court
  'jun': (.945, m(peau(0, 0, 1), corps(.3, .7), CALI, {A + 'upperarm-muscle-incr': .5, A + 'upperarm-shoulder-muscle-incr': .4, 'torso/torso-vshape-incr': .3, 'head/head-round': .3, 'cheek/*-cheek-bones-incr': .5, 'nose/nose-flaring-decr': .3, 'chin/chin-width-incr': .2, 'mouth/mouth-scale-horiz-decr': .2})),
  # champion, trente-trois ans, le plus massif
  'titan': (1.03, m(peau(.95, 0, .05), corps(.0, .8, 0, .2), CALI, {'torso/torso-muscle-dorsi-incr': .4, A + 'upperarm-shoulder-muscle-incr': .5, A + 'upperarm-muscle-incr': .4, 'neck/neck-scale-horiz-incr': .9, 'head/head-age-incr': .8, 'head/head-square': .8, 'chin/chin-bones-incr': .7, 'eyebrows/eyebrows-trans-down': .7, 'nose/nose-width1-incr': .6, 'nose/nose-compression-compress': .3, 'mouth/mouth-scale-vert-decr': .5})),
  # gabarits et visages au choix pour le joueur
  'fin': (1.03, m(peau(.4, 0, .6), corps(.85, .0, .15), CALI, {'head/head-oval': .5, 'chin/chin-width-decr': .2, 'nose/nose-greek-incr': .3, 'eyes/*-eye-scale-incr': .2})),
  'massif': (.99, m(peau(.5, .5), corps(.0, .85, 0, .15), CALI, {'neck/neck-scale-horiz-incr': .6, 'head/head-round': .4, 'nose/nose-width3-incr': .4, 'chin/chin-width-incr': .5, 'mouth/mouth-lowerlip-volume-incr': .3})),
  'metis': (1.01, m(peau(.35, .65), corps(.6, .4), CALI, {'head/head-diamond': .3, 'cheek/*-cheek-bones-incr': .5, 'chin/chin-triangle': .3, 'nose/nose-width2-decr': .2, 'mouth/mouth-angles-up': .3})),
}
X = 'expression/units/caucasian/'
# déformations jouées en direct : visage, souffle, muscles contractés
FORMES = {
  'effort': {X + 'eyebrows-*-down': .8, X + 'eye-*-slit': .55, X + 'nose-compression': .5, X + 'mouth-retraction': .55, X + 'mouth-part-later': .35, X + 'neck-platysma': .8, X + 'nose-*-elevation': .4},
  'cligne': {X + 'eye-*-closure': 1},
  'souffle': {X + 'mouth-open': .22, X + 'mouth-protusion': .5, X + 'mouth-pursing': .25},
  'joie': {X + 'mouth-corner-puller': .9, X + 'mouth-open': .30, X + 'mouth-elevation': .3, X + 'eye-*-slit': .25, X + 'eyebrows-*-up': .3},
  'inspire': {'torso/torso-scale-depth-incr': .22, 'torso/torso-scale-horiz-incr': .05},
  'contracte': {A + 'upperarm-shoulder-muscle-incr': .45, A + 'upperarm-muscle-incr': .55, A + 'lowerarm-muscle-incr': .45, 'torso/torso-muscle-dorsi-incr': .5, 'torso/torso-muscle-pectoral-incr': .35, 'stomach/stomach-tone-incr': .5},
}
