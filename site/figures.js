// Catalogue des figures et chemins possibles entre elles.
import { S, Track, KEYS } from './rig.js';

export const APPS = {
  bar: { type: 'bar', y: 2.45, pos: [0, 0, 0], nom: 'Barre haute', court: 'Barre' },
  para: { type: 'para', y: .36, pos: [0, 0, 2.9], nom: 'Parallettes', court: 'Parallettes' },
  rings: { type: 'rings', y: 2.55, pos: [0, 0, -3.2], nom: 'Anneaux', court: 'Anneaux' },
  sol: { type: 'floor', y: 0, pos: [0, 0, 5.1], nom: 'Sol', court: 'Sol' },
};

// ---------- positions de base ----------
const FL = { th: -48, tp: -90, sp: 8, hd: 14, sh: -12, pr: 4, w: .25 };
const BL = { th: 45, tp: -270, sp: -6, hd: -12, sh: 4, pr: -4, w: .25 };
const PL = { tp: 90, sp: 10, hd: -34, sh: -8, pr: 20, fl: 14 };
const HS = { th: -180, tp: 180, sp: 2, hd: -22, sh: 24, pr: 4, fl: 10 };
const SUP = { th: -180, tp: 0, sp: 8, sh: -14, pr: 6, fl: 10 };
const LEGS = {
  tuck: { h: 122, k: 132, a: 3 }, adv: { h: 88, k: 98, a: 4 }, one: { hL: 0, kL: 0, hR: 112, kR: 128 },
  half: { h: 0, k: 88, a: 3 }, strad: { a: 40 }, full: {},
};

// [id, nom, support, zone, difficulté /10, position, critère du juge, options]
const T = [
  // --- barre, face au ciel
  ['fl_tuck', 'Front lever groupé', 'bar', 'F', 2, { ...FL, ...LEGS.tuck, sp: 14 }, 'Dos à l’horizontale, bras tendus.'],
  ['fl_adv', 'Front lever groupé avancé', 'bar', 'F', 3, { ...FL, ...LEGS.adv }, 'Cuisses à la verticale, dos plat.'],
  ['fl_one', 'Front lever une jambe', 'bar', 'F', 4, { ...FL, ...LEGS.one }, 'La jambe tendue reste dans l’axe.'],
  ['fl_half', 'Front lever half lay', 'bar', 'F', 5, { ...FL, ...LEGS.half }, 'Hanches ouvertes, seuls les genoux plient.'],
  ['fl_strad', 'Front lever straddle', 'bar', 'F', 5, { ...FL, ...LEGS.strad }, 'Jambes tendues, bassin sans cassure.'],
  ['fl', 'Front lever', 'bar', 'F', 6, { ...FL }, 'Une seule ligne, de la tête aux pointes.'],
  ['fl_wide', 'Front lever large', 'bar', 'F', 7, { ...FL, w: .46 }, 'Prise large, bras verrouillés.'],
  ['fl_oa_strad', 'Front lever un bras straddle', 'bar', 'F', 9, { ...FL, ...LEGS.strad, gL: 0, ro: 14, ax: .12, ay: -.98, az: .02, sx: -.2 }, 'Une main, épaules sans rotation.'],
  ['fl_oa_tuck', 'Front lever un bras groupé', 'bar', 'F', 7, { ...FL, ...LEGS.tuck, sp: 14, gL: 0, ro: 14, ax: .12, ay: -.98, az: .02, sx: -.2 }, 'Une main, dos à l’horizontale.'],
  ['fl_oa', 'Front lever un bras', 'bar', 'F', 10, { ...FL, gL: 0, ro: 14, ax: .12, ay: -.98, az: .02, sx: -.2 }, 'Une main, corps à l’horizontale.'],
  ['sat_strad', 'SAT straddle', 'bar', 'F', 9, { ...FL, ...LEGS.strad, touch: 1, w: .5 }, 'Corps collé à la barre, bras tendus et ouverts.'],
  ['sat', 'SAT', 'bar', 'F', 10, { ...FL, touch: 1, w: .46 }, 'Corps collé à la barre, bras tendus et ouverts.'],
  ['l_hang', 'Équerre suspendue', 'bar', 'F', 1, { th: -4, tp: -6, h: 88, sh: -4, sp: 8 }, 'Jambes tendues à l’horizontale.'],
  // --- barre, face au sol
  ['bl_tuck', 'Back lever groupé', 'bar', 'B', 1, { ...BL, ...LEGS.tuck, sp: 16 }, 'Dos à l’horizontale.'],
  ['bl_adv', 'Back lever groupé avancé', 'bar', 'B', 2, { ...BL, ...LEGS.adv, sp: 4 }, 'Hanches ouvertes.'],
  ['bl_one', 'Back lever une jambe', 'bar', 'B', 3, { ...BL, ...LEGS.one }, 'La jambe tendue reste dans l’axe.'],
  ['bl_half', 'Back lever half lay', 'bar', 'B', 3, { ...BL, ...LEGS.half }, 'Hanches ouvertes, seuls les genoux plient.'],
  ['bl_oa_strad', 'Back lever un bras straddle', 'bar', 'B', 8, { ...BL, ...LEGS.strad, gL: 0, ro: -12, ax: .12, ay: -.98, az: .02, sx: -.2 }, 'Une main, épaules contrôlées.'],
  ['bl_oa', 'Back lever un bras', 'bar', 'B', 9, { ...BL, gL: 0, ro: -12, ax: .12, ay: -.98, az: .02, sx: -.2 }, 'Une main, corps plat face au sol.'],
  ['bl_strad', 'Back lever straddle', 'bar', 'B', 3, { ...BL, ...LEGS.strad }, 'Jambes tendues, bras verrouillés.'],
  ['bl', 'Back lever', 'bar', 'B', 4, { ...BL }, 'Corps plat face au sol.'],
  ['bl_wide', 'Back lever large', 'bar', 'B', 5, { ...BL, w: .46 }, 'Prise large, corps plat.'],
  ['german', 'German hang', 'bar', 'B', 1, { th: 12, tp: -322, sp: 10, h: 38, sh: 10, pr: -8, hd: 14 }, 'Épaules relâchées, contrôle.'],
  // --- barre, au-dessus
  ['b_pl_strad', 'Planche straddle sur barre', 'bar', 'O', 7, { ...PL, ...LEGS.strad, th: -210 }, 'Équilibre sur la barre, bras tendus.'],
  ['b_pl', 'Full planche sur barre', 'bar', 'O', 8, { ...PL, th: -215 }, 'Corps plat, épaules en avant.'],
  ['b_malt_strad', 'Maltese straddle sur barre', 'bar', 'O', 9, { ...PL, ...LEGS.strad, th: -220, w: .56, pr: 12 }, 'Mains larges, à hauteur de hanches.'],
  ['b_malt', 'Maltese sur barre', 'bar', 'O', 10, { ...PL, th: -225, w: .56, pr: 12 }, 'Corps juste au-dessus de la barre.'],
  ['b_pl_sup', 'Planche supination sur barre', 'bar', 'O', 9, { ...PL, th: -215, su: 1 }, 'Paumes retournées, bras verrouillés.'],
  ['b_malt_sup', 'Maltese supination sur barre', 'bar', 'O', 10, { ...PL, th: -225, w: .56, pr: 12, su: 1 }, 'Paumes retournées, corps au ras de la barre.'],
  ['b_hs', 'Handstand sur barre', 'bar', 'O', 5, { ...HS }, 'Ligne droite, sans correction.'],
  // --- parallettes, devant
  ['l_sit', 'L-sit', 'para', 'L', 1, { ...SUP, h: 90 }, 'Jambes à l’horizontale, épaules basses.'],
  ['l_strad', 'L-sit straddle', 'para', 'L', 2, { ...SUP, h: 94, a: 38 }, 'Jambes écartées, tendues.'],
  ['v_sit', 'V-sit', 'para', 'L', 5, { ...SUP, tp: -24, h: 122, sp: 16, pr: -4 }, 'Jambes proches de la verticale.'],
  ['manna', 'Manna', 'para', 'L', 9, { ...SUP, th: -168, tp: -68, h: 118, sp: 14, sh: -10, pr: -16, hd: 24 }, 'Bassin poussé devant, jambes hautes.'],
  // --- parallettes, planche
  ['pl_tuck', 'Planche groupée', 'para', 'P', 2, { ...PL, ...LEGS.tuck, tp: 84, th: -196, sp: 24 }, 'Bras tendus, genoux à la poitrine.'],
  ['pl_adv', 'Planche groupée avancée', 'para', 'P', 4, { ...PL, ...LEGS.adv, th: -200 }, 'Dos plat, hanches ouvertes à 90°.'],
  ['pl_one', 'Planche une jambe', 'para', 'P', 5, { ...PL, ...LEGS.one, th: -205 }, 'La jambe tendue reste dans l’axe.'],
  ['pl_strad', 'Planche straddle', 'para', 'P', 6, { ...PL, ...LEGS.strad, th: -208 }, 'Hanches et épaules à la même hauteur.'],
  ['pl_half', 'Planche half lay', 'para', 'P', 7, { ...PL, ...LEGS.half, th: -208 }, 'Cuisses dans l’axe du dos.'],
  ['pl', 'Full planche', 'para', 'P', 8, { ...PL, th: -215 }, 'Protraction, bras verrouillés.'],
  ['pl_pike_h', 'Planche carpée', 'para', 'P', 6, { ...PL, tp: 138, h: 92, th: -205, sp: 16 }, 'Bras et jambes tendus, bassin haut.'],
  ['pl_bent', 'Tenue à 90°', 'para', 'P', 6, { ...PL, pr: 6, th: -215, r: .66, fl: 12 }, 'Coudes à 90°, corps plat.'],
  ['el', 'Elbow lever', 'para', 'P', 2, { ...PL, tp: 90, sp: 0, pr: 2, sh: -2, th: -200, r: .74, fl: 4 }, 'Bassin posé sur les coudes, corps plat.'],
  ['pl_oa', 'Planche un bras straddle', 'para', 'P', 10, { ...PL, a: 46, gL: 0, th: -208, ax: .95, ay: .1, az: .15, ro: -6, sx: -.2 }, 'Une main, bras libre à l’horizontale.'],
  ['hs', 'Handstand', 'para', 'P', 2, { ...HS }, 'Ligne droite, épaules ouvertes.'],
  ['hs_strad', 'Handstand straddle', 'para', 'P', 3, { ...HS, a: 48 }, 'Écart symétrique.'],
  ['hs_hollow', 'Handstand cambré', 'para', 'P', 5, { ...HS, tp: 192, sp: -44, h: -16, hd: -30, k: 6 }, 'Cambrure contrôlée.'],
  ['hs_oa', 'Handstand un bras', 'para', 'P', 8, { ...HS, a: 32, gL: 0, ro: -10, ax: .85, ay: .3, az: .05, sx: -.2 }, 'Une main, hanches stables.'],
  // --- sol
  ['s_pl_tuck', 'Planche groupée au sol', 'sol', 'P', 3, { ...PL, ...LEGS.tuck, tp: 84, th: -196, sp: 24 }, 'Pieds décollés, bras tendus.'],
  ['s_pl_adv', 'Planche groupée avancée au sol', 'sol', 'P', 4, { ...PL, ...LEGS.adv, th: -200 }, 'Dos plat, hanches ouvertes à 90°.'],
  ['s_frog', 'Frog stand', 'sol', 'P', 1, { ...PL, ...LEGS.tuck, tp: 72, th: -196, sp: 30, h: 116, k: 138, a: 30, r: .86, fl: 34 }, 'Genoux posés sur les coudes, pieds décollés.'],
  ['s_el', 'Elbow lever au sol', 'sol', 'P', 3, { ...PL, tp: 90, sp: 0, pr: 2, sh: -2, th: -232, r: .78, fl: 4 }, 'Bassin posé sur les coudes, corps plat.'],
  ['s_pl_one', 'Planche une jambe au sol', 'sol', 'P', 5, { ...PL, ...LEGS.one, th: -205 }, 'La jambe tendue reste dans l’axe.'],
  ['s_pl_half', 'Planche half lay au sol', 'sol', 'P', 7, { ...PL, ...LEGS.half, th: -208 }, 'Cuisses dans l’axe du dos.'],
  ['s_l', 'L-sit au sol', 'sol', 'L', 3, { ...SUP, h: 92 }, 'Talons décollés, jambes tendues.'],
  ['s_v', 'V-sit au sol', 'sol', 'L', 6, { ...SUP, tp: -24, h: 122, sp: 16, pr: -4 }, 'Jambes proches de la verticale.'],
  ['s_manna', 'Manna au sol', 'sol', 'L', 10, { ...SUP, th: -168, tp: -68, h: 118, sp: 14, sh: -10, pr: -16, hd: 24 }, 'Bassin poussé devant, jambes hautes.'],
  ['s_pl_strad', 'Planche straddle au sol', 'sol', 'P', 7, { ...PL, ...LEGS.strad, th: -208 }, 'Hanches et épaules à la même hauteur.'],
  ['s_pl', 'Full planche au sol', 'sol', 'P', 8, { ...PL, th: -215 }, 'Mains à plat, corps plat.'],
  ['s_pl_sup', 'Planche supination au sol', 'sol', 'P', 9, { ...PL, th: -215, su: 1 }, 'Doigts vers les pieds, bras verrouillés.'],
  ['s_2f_strad', 'Planche deux doigts straddle', 'sol', 'P', 9, { ...PL, ...LEGS.strad, th: -208, f2: 1 }, 'Deux doigts par main, paumes décollées.'],
  ['s_2f', 'Planche deux doigts', 'sol', 'P', 10, { ...PL, th: -215, f2: 1 }, 'Deux doigts par main, corps plat.'],
  ['s_th_strad', 'Planche pouces straddle', 'sol', 'P', 9, { ...PL, ...LEGS.strad, th: -208, fp: 1 }, 'Seuls les pouces touchent le sol.'],
  ['s_th', 'Planche pouces', 'sol', 'P', 10, { ...PL, th: -215, fp: 1 }, 'Seuls les pouces touchent, corps plat.'],
  ['s_malt_strad', 'Maltese straddle au sol', 'sol', 'P', 9, { ...PL, ...LEGS.strad, th: -220, w: .52, pr: 12 }, 'Mains larges, corps au ras du sol.'],
  ['s_malt', 'Maltese au sol', 'sol', 'P', 10, { ...PL, th: -225, w: .52, pr: 12 }, 'Mains larges, corps plat.'],
  ['s_malt_sup', 'Maltese supination au sol', 'sol', 'P', 10, { ...PL, th: -225, w: .52, pr: 12, su: 1 }, 'Doigts vers les pieds, corps plat.'],
  ['s_bent', 'Tenue à 90° au sol', 'sol', 'P', 6, { ...PL, pr: 6, th: -215, r: .66, fl: 12 }, 'Coudes à 90°, corps plat.'],
  ['s_hs', 'Handstand au sol', 'sol', 'P', 2, { ...HS }, 'Ligne droite, épaules ouvertes.'],
  ['s_hs_oa', 'Handstand un bras au sol', 'sol', 'P', 8, { ...HS, a: 32, gL: 0, ro: -10, ax: .85, ay: .3, az: .05, sx: -.2 }, 'Une main, hanches stables.'],
  // --- anneaux
  ['r_l', 'L-sit aux anneaux', 'rings', 'S', 3, { ...SUP, h: 90, w: .28 }, 'Anneaux tournés vers l’extérieur.'],
  ['r_v', 'V-sit aux anneaux', 'rings', 'S', 6, { ...SUP, tp: -24, h: 122, sp: 16, pr: -4, w: .28 }, 'Jambes proches de la verticale.'],
  ['r_fl_tuck', 'Front lever groupé aux anneaux', 'rings', 'H', 3, { ...FL, ...LEGS.tuck, sp: 14 }, 'Dos à l’horizontale, bras tendus.'],
  ['r_fl_strad', 'Front lever straddle aux anneaux', 'rings', 'H', 5, { ...FL, ...LEGS.strad }, 'Jambes tendues, bassin sans cassure.'],
  ['r_fl', 'Front lever aux anneaux', 'rings', 'H', 6, { ...FL }, 'Une seule ligne, anneaux stables.'],
  ['r_bl_tuck', 'Back lever groupé aux anneaux', 'rings', 'K', 2, { ...BL, ...LEGS.tuck, sp: 16 }, 'Dos à l’horizontale.'],
  ['r_bl', 'Back lever aux anneaux', 'rings', 'K', 4, { ...BL }, 'Corps plat face au sol.'],
  ['r_pl_tuck', 'Planche groupée aux anneaux', 'rings', 'P', 5, { ...PL, ...LEGS.tuck, tp: 84, th: -196, sp: 24, w: .28 }, 'Bras tendus, anneaux tournés.'],
  ['r_pl_adv', 'Planche groupée avancée aux anneaux', 'rings', 'P', 6, { ...PL, ...LEGS.adv, th: -200, w: .28 }, 'Dos plat, anneaux stables.'],
  ['r_cross', 'Croix de fer', 'rings', 'S', 8, { th: -180, tp: 0, sp: 2, sh: -4, w: .77 }, 'Bras à l’horizontale, corps droit.'],
  ['r_cross_l', 'Croix de fer en équerre', 'rings', 'S', 9, { th: -180, tp: -15, sp: 12, sh: -4, w: .77, h: 80 }, 'Croix tenue avec les jambes devant.'],
  ['r_pl_strad', 'Planche straddle aux anneaux', 'rings', 'P', 8, { ...PL, ...LEGS.strad, th: -208, w: .28 }, 'Anneaux stables.'],
  ['r_pl', 'Full planche aux anneaux', 'rings', 'P', 9, { ...PL, th: -215, w: .28 }, 'Anneaux stables, corps plat.'],
  ['r_malt', 'Maltese aux anneaux', 'rings', 'P', 10, { ...PL, th: -225, w: .56, pr: 10 }, 'Corps à hauteur des anneaux.'],
  ['r_malt_sup', 'Maltese supination aux anneaux', 'rings', 'P', 10, { ...PL, th: -225, w: .56, pr: 10, su: 1 }, 'Paumes devant, corps à hauteur des anneaux.'],
  ['r_vic', 'Victorian', 'rings', 'V', 10, { th: -115, tp: -90, sp: 4, hd: 10, sh: -10, pr: -8, w: .5 }, 'Face au ciel, corps à hauteur des mains.'],
  ['r_hs', 'Handstand aux anneaux', 'rings', 'P', 6, { ...HS, w: .28 }, 'Bras loin des sangles.'],
  ['r_inv', 'Croix renversée', 'rings', 'P', 10, { th: -180, tp: 180, sp: 0, hd: -14, sh: 6, w: .77 }, 'Croix, tête en bas.'],
];

// répétitions : [id, nom, support, zone, difficulté, position A, position B, critère]
const REPS = [
  ['fl_pull', 'Front lever pull-up', 'bar', 'F', 7, 'fl', { ...FL, r: .56, fl: 42, sh: -16, pr: -12 }, 'Corps à l’horizontale pendant toute la traction.'],
  ['fl_raise', 'Front lever raise', 'bar', 'F', 6, 'fl', { th: -2, tp: -4, sh: 10, sp: 6 }, 'Bras tendus du départ à l’arrivée.'],
  ['b_pl_push', 'Planche push-up sur barre', 'bar', 'O', 9, 'b_pl', { ...PL, th: -222, r: .66, pr: 4, fl: 16 }, 'Corps plat, coudes à 90° puis verrouillés.'],
  ['pl_push', 'Planche push-up', 'para', 'P', 9, 'pl', { ...PL, th: -222, r: .62, pr: 4, fl: 14 }, 'Corps plat, coudes à 90° puis verrouillés.'],
  ['pl_press', 'Planche press', 'para', 'P', 9, 'pl', { ...HS }, 'Montée bras tendus jusqu’à l’équilibre.'],
  ['hs_push', 'Handstand push-up', 'para', 'P', 5, 'hs', { ...HS, tp: 172, r: .5, sh: 4, hd: -30 }, 'Descente contrôlée, retour verrouillé.'],
  ['push_90', '90° push-up', 'para', 'P', 9, 'hs', { ...PL, th: -215, r: .64, pr: 4, fl: 12 }, 'De l’équilibre au 90°, sans élan.'],
  ['fl_adv_pull', 'Front lever pull-up groupé avancé', 'bar', 'F', 5, 'fl_adv', { ...FL, ...LEGS.adv, r: .56, fl: 42, sh: -16, pr: -12 }, 'Dos à l’horizontale pendant toute la traction.'],
  ['fl_strad_pull', 'Front lever pull-up straddle', 'bar', 'F', 6, 'fl_strad', { ...FL, ...LEGS.strad, r: .56, fl: 42, sh: -16, pr: -12 }, 'Bassin aligné pendant toute la traction.'],
  ['sat_pull', 'SAT raise', 'bar', 'F', 10, 'sat', { ...FL, th: -34, tp: -52, w: .66 }, 'Du bas jusqu’à la barre, bras tendus.'],
  ['b_malt_press', 'Maltese press sur barre', 'bar', 'O', 10, 'b_malt', { ...PL, th: -190, tp: 128, h: 16, w: .56, sh: 6 }, 'Le corps monte bras tendus, sans élan.'],
  ['pl_adv_push', 'Planche push-up groupé avancé', 'para', 'P', 5, 'pl_adv', { ...PL, ...LEGS.adv, th: -215, r: .66, pr: 4, fl: 14 }, 'Dos plat, coudes à 90° puis verrouillés.'],
  ['pl_strad_push', 'Planche push-up straddle', 'para', 'P', 7, 'pl_strad', { ...PL, ...LEGS.strad, th: -215, r: .64, pr: 4, fl: 14 }, 'Corps plat, coudes à 90° puis verrouillés.'],
  ['pl_open', 'Groupé vers full planche', 'para', 'P', 8, 'pl', { ...PL, ...LEGS.tuck, tp: 84, th: -196, sp: 24 }, 'Le corps se ferme puis s’étend d’un coup.'],
  ['pl_pike', 'Planche carpée vers full', 'para', 'P', 9, 'pl', { ...PL, tp: 138, h: 92, th: -205, sp: 16 }, 'Descente en pike, puis extension jambes tendues.'],
  ['s_pl_push', 'Planche push-up au sol', 'sol', 'P', 9, 's_pl', { ...PL, th: -222, r: .62, pr: 4, fl: 14 }, 'Corps plat, coudes à 90° puis verrouillés.'],
  ['s_push_90', '90° push-up au sol', 'sol', 'P', 9, 's_hs', { ...PL, th: -215, r: .64, pr: 4, fl: 12 }, 'De l’équilibre au 90°, sans élan.'],
  ['s_malt_press', 'Maltese press au sol', 'sol', 'P', 10, 's_malt', { ...HS, w: .52, sh: 14 }, 'De la maltese à l’équilibre, bras tendus.'],
  ['bl_raise', 'Back lever raise', 'bar', 'B', 5, 'bl', { th: 12, tp: -322, sp: 10, h: 38, sh: 10, pr: -8, hd: 14 }, 'Du German hang au back lever, bras tendus.'],
  ['b_hs_push', 'Handstand push-up sur barre', 'bar', 'O', 7, 'b_hs', { ...HS, tp: 172, r: .52, sh: 4, hd: -30 }, 'Descente contrôlée au-dessus de la barre.'],
  ['s_hs_push', 'Handstand push-up au sol', 'sol', 'P', 5, 's_hs', { ...HS, tp: 172, r: .74, sh: 4, hd: -30 }, 'Descente contrôlée, retour verrouillé.'],
  ['s_pl_strad_push', 'Planche push-up straddle au sol', 'sol', 'P', 8, 's_pl_strad', { ...PL, ...LEGS.strad, th: -215, r: .64, pr: 4, fl: 14 }, 'Corps plat, coudes à 90° puis verrouillés.'],
  ['r_pl_push', 'Planche push-up aux anneaux', 'rings', 'P', 10, 'r_pl', { ...PL, th: -222, r: .64, pr: 4, fl: 14, w: .28 }, 'Anneaux stables pendant toute la descente.'],
  ['r_malt_press', 'Maltese press', 'rings', 'P', 10, 'r_malt', { ...PL, th: -212, w: .28 }, 'De la maltese à la planche, bras tendus.'],
];

// au doigt : vers le haut ou vers le bas, où va le corps depuis chaque tenue
export const DRIVE = {
  pl_tuck: { up: 'pl' }, pl_adv: { up: 'pl' }, pl_half: { up: 'pl' }, pl_strad: { up: 'hs_strad' }, pl: { up: 'hs', down: 'pl_bent' }, pl_bent: { up: 'pl' }, pl_pike_h: { up: 'hs', down: 'pl' },
  hs: { down: 'pl' }, hs_strad: { down: 'pl_strad' }, l_sit: { up: 'v_sit' }, v_sit: { up: 'hs', down: 'l_sit' }, l_strad: { up: 'hs_strad' }, manna: { down: 'v_sit' },
  l_hang: { up: 'fl' }, fl: { down: 'l_hang' }, fl_adv: { up: 'fl' }, fl_tuck: { up: 'fl_adv', down: 'l_hang' }, german: { up: 'bl' }, bl: { down: 'german' }, bl_tuck: { up: 'bl', down: 'german' },
  b_pl: { up: 'b_hs' }, b_hs: { down: 'b_pl' }, b_pl_strad: { up: 'b_hs' },
  s_pl_tuck: { up: 's_pl' }, s_pl_adv: { up: 's_pl' }, s_pl: { up: 's_hs', down: 's_bent' }, s_bent: { up: 's_pl' }, s_hs: { down: 's_pl' }, s_pl_strad: { up: 's_hs' },
  s_frog: { up: 's_pl_tuck' }, s_l: { up: 's_v' }, s_v: { down: 's_l' }, s_pl_half: { up: 's_pl' }, r_pl_tuck: { up: 'r_pl' }, r_pl_adv: { up: 'r_pl' }, r_fl_tuck: { up: 'r_fl' }, r_bl_tuck: { up: 'r_bl' }, bl_half: { up: 'bl' },
  r_pl: { up: 'r_hs', down: 'r_malt' }, r_malt: { up: 'r_pl' }, r_hs: { down: 'r_pl' }, r_l: { down: 'r_cross' }, r_cross: { up: 'r_l' }, r_inv: { down: 'r_malt' },
};
// répétitions où le doigt monte pour aller à la position B
export const RISE = new Set(['fl_pull', 'fl_adv_pull', 'fl_strad_pull', 'pl_press', 'b_malt_press', 's_malt_press', 'r_malt_press']);

export const RESTS = {
  bar: { pose: { th: 0, tp: 0, sh: 22, sp: 2, h: 3, w: .25 }, zone: 'F', nom: 'Suspension' },
  para: { pose: { th: -186, tp: 26, sp: 26, h: 88, k: 116, a: 6, pt: .05, sh: -4 }, zone: 'L', nom: 'Appui au sol' },
  sol: { pose: { th: -188, tp: 62, sp: 34, h: 118, k: 130, a: 8, pt: 0, sh: -2, pr: 8 }, zone: 'L', nom: 'Accroupi' },
  rings: { pose: { ...SUP, w: .27, tp: 2 }, zone: 'S', nom: 'Appui' },
};

export const FIGS = {};
export const LIST = [];
let R = null;

// accroupi, pieds posés au sol, quelle que soit la prise
function crouch(s) {
  s = { ...s };
  for (let i = 0; i < 60; i++) {
    const f = R.solve(s, APPS.sol).J, y = Math.min(f.ball_l.y - .03, f.foot_l.y - .085);
    s.hL = s.hR = s.hL - y * 40; s.kL = s.kR = Math.min(142, s.hL + 14);
  }
  return s;
}

// SAT : on ouvre la prise jusqu'à ce que le bassin vienne toucher la barre, le poids restant à l'aplomb
function touching(rig, s) {
  delete s.touch;
  let best = s, cost = 9;
  for (let w = .4; w <= .68; w += .02) for (let th = -89; th <= -58; th += 1.5) {
    const p = { ...s, wL: w, wR: w, th }, J = rig.solve(p, APPS.bar).J;
    const c = Math.abs(rig.clearance(J, APPS.bar).bar - .008) * 2 + Math.abs(rig.com(J).z);
    if (c < cost) { cost = c; best = p; }
  }
  return best;
}

// Équilibre toutes les positions pour ce corps précis
export function initFigures(rig) {
  R = rig;
  for (const [app, r] of Object.entries(RESTS)) {
    r.id = 'rest_' + app; r.app = app; r.niv = 0; r.rest = true;
    r.s = S(r.pose);
    if (app === 'sol') {
      r.s = crouch(r.s);
    }
    if (app === 'bar') r.s = rig.balance(r.s, APPS.bar, 20);
    FIGS[r.id] = r;
  }
  for (const [id, nom, app, zone, niv, pose, juge] of T) {
    const s = pose.touch ? touching(rig, S(pose)) : rig.balance(S(pose), APPS[app]);
    LIST.push((FIGS[id] = { id, nom, app, zone, niv, juge, s, kind: 'hold' }));
  }
  for (const [id, nom, app, zone, niv, a, b, juge] of REPS) {
    const s = FIGS[a].s, s2 = id === 'sat_pull' ? S({ ...b, w: s.wL }) : rig.balance(S(b), APPS[app]);
    const f = (FIGS[id] = { id, nom, app, zone, niv, juge, s, s2, base: a, kind: 'rep' });
    f.down = segment(s, s2, app, 1.05);
    f.up = segment(s2, s, app, .8);
    LIST.push(f);
  }
  for (const [id, nom, app, niv, make, juge, o] of DYN) {
    const f = (FIGS[id] = { id, nom, app, zone: 'F', niv, juge, kind: 'dyn', s: RESTS[app].s, ...o });
    Object.assign(f, make(RESTS[app].s, APPS[app]));
    LIST.push(f);
  }
  LIST.sort((x, y) => x.niv - y.niv);
}

// ---------- élans, lâchers, sorties ----------
// Tout est échantillonné sur de la vraie mécanique : balancier autour de la barre, puis chute libre une fois lâché.
const G = 9.81;
const curve = (pts) => { const t = new Track(pts.map(([t, v]) => ({ t, s: { ...S(), th: v } }))); return (x) => t.at('th', x); };
const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
// corps aligné avec les bras, tournant autour de la prise ; phi > 0 vers l'arrière
const swing = (rest, app, phi, o = {}) => {
  const s = S({ ...rest, gi: 1, th: -phi + (o.dth || 0), tp: phi + (o.dtp || 0), sp: 0, sh: 16, pr: 0, hd: 0, h: 2, k: 3, w: .25, ...o.p });
  const J = R.solve(s, app).J;
  return { ...s, fx: 0, fy: J.pelvis.y, fz: J.pelvis.z };
};
const kip = (phi) => ({ h: 3 + 30 * smooth(12, 62, -phi) - 12 * smooth(20, 60, phi) * (1 - smooth(100, 150, phi)), k: 3 + 10 * smooth(20, 60, -phi), sp: 8 * smooth(15, 60, -phi) - 12 * smooth(15, 55, phi) * (1 - smooth(90, 140, phi)) });
const bake = (end, fn, step = .035) => { const k = [], n = Math.ceil(end / step); for (let i = 0; i <= n; i++) { const t = end * i / n; k.push({ t, s: fn(t) }); } return k; };
const settle = (rest) => (s, u) => (u <= 0 ? s : { ...mix(s, rest, u), gi: s.gi * (1 - u) });

function giant(turns) {
  return (rest, app) => {
    const P = [[0, 0], [.62, -52], [1.02, 0], [1.26, 70], [1.5, 128], [1.86, 180]];
    let t = 1.86, a = 180;
    for (let i = 1; i < turns; i++) { P.push([t + .36, a + 52], [t + .6, a + 118], [t + .78, a + 180], [t + .98, a + 240], [t + 1.2, a + 298], [t + 1.58, a + 360]); t += 1.58; a += 360; }
    P.push([t + .36, a + 52], [t + .6, a + 118], [t + .8, a + 182], [t + 1.12, a + 222], [t + 1.62, a + 168], [t + 2.1, a + 180]);
    const end = t + 2.1, phi = curve(P), full = turns * 360, done = settle(rest);
    const track = new Track(bake(end, (x) => { const p = phi(x), q = p > full - 90 ? p - full : p > 180 ? 0 : p; const s = swing(rest, app, p, { p: kip(q) }); const u = smooth(end - .5, end, x) , z = { ...rest, th: rest.th - full, tp: rest.tp + full }; return x < .12 ? { ...mix(rest, s, x / .12), gi: 0 } : u ? { ...mix(s, z, u), gi: 1 } : s; }));
    return { track, hits: [1.26, ...(turns > 1 ? [t - .55] : []), t + .68], free: false };
  };
}
// 360 : traction explosive, on lâche, un tour complet, on rattrape
function spin(turns) {
  return (rest, app) => {
    const air = turns > 1 ? .74 : .58, t0 = 1.32, t1 = t0 + air, end = t1 + 1.2;
    const phi = curve([[0, 0], [.5, -26], [.95, 16], [1.1, 20], [t0, 24]]), r = curve([[0, 1], [1.0, 1], [1.14, .84], [t0, .55], [t0 + .12, .3]]);
    const at = (x) => swing(rest, app, phi(x), { p: { h: 4 + 26 * smooth(.75, 1.02, x) * (1 - smooth(1.05, t0, x)), k: 6 + 20 * smooth(.75, 1.02, x) * (1 - smooth(1.05, t0, x)), r: r(x), fl: 34 }, dtp: -phi(x) * .55 * smooth(.9, 1.2, x) });
    const off = at(t0), land = swing(rest, app, 26, { p: { r: .74, fl: 30, h: 12, k: 10 }, dtp: -14 }), vy = (land.fy - off.fy + .5 * G * air * air) / air;
    const back = curve([[0, 26], [.34, -20], [.8, 4], [1.2, 0]]);
    const track = new Track(bake(end, (x) => {
      if (x < .12) return { ...mix(rest, at(.12), x / .12), gi: 0 };
      if (x <= t0) return at(x);
      if (x < t1) {
        const u = (x - t0) / air, y = x - t0, open = smooth(0, .16, u) * (1 - smooth(.78, .98, u));
        const s = mix(off, land, u), arm = { ax: .10, ay: -.35 - .1 * open, az: .62 }, up = { ax: .12, ay: .92, az: .4 }, c = smooth(.66, .95, u), d = smooth(0, .2, u) * (1 - c);
        const A = (k) => up[k] + (arm[k] - up[k]) * d;
        return { ...s, f: 1, gi: 1, gL: u < .06 ? 1 - u / .06 : u > .9 ? (u - .9) / .1 : 0, gR: u < .06 ? 1 - u / .06 : u > .9 ? (u - .9) / .1 : 0, fx: 0, fy: off.fy + vy * y - .5 * G * y * y, fz: off.fz + (land.fz - off.fz) * u - .13 * Math.sin(Math.PI * u), ya: 360 * turns * smooth(0, 1, u) * .35 + 360 * turns * u * .65, h: 8, hL: 6 + 8 * open, hR: 14 * open + 6, kL: 10 + 16 * open, kR: 8 + 30 * open, tp: s.tp * (1 - open), ax: A('ax'), ay: A('ay'), az: A('az'), bx: A('ax'), by: A('ay'), bz: A('az') };
      }
      const y = x - t1, p = back(y), s = swing(rest, app, p, { p: { ...kip(p), r: .74 + .26 * Math.min(1, y / .2) * (2 - Math.min(1, y / .2)), fl: 30 }, dtp: -14 * (1 - smooth(0, .3, y)) }), u = smooth(end - .45, end, x);
      return { ...mix(s, rest, u), gi: 1 - u, ya: 360 * turns };
    }));
    return { track, hits: [t0, t1], free: true, catchAt: t1 };
  };
}
// lâcher derrière la barre, salto avant groupé, on rattrape en suspension
function jaeger(rest, app) {
  const t0 = 1.5, air = .82, t1 = t0 + air, end = t1 + 1.75;
  const phi = curve([[0, 0], [.68, -60], [1.1, 0], [1.32, 58], [t0, 100]]);
  const at = (x) => swing(rest, app, phi(x), { p: kip(phi(x)) });
  const off = at(t0), land = swing(rest, app, 62, { p: { h: 34, k: 24, sp: 6, r: .97 }, dtp: -22 }), vy = (land.fy - off.fy + .5 * G * air * air) / air;
  const sw = curve([[0, 84], [.1, 62], [.2, 38], [.38, 0], [.82, -40], [1.35, 11], [1.85, 0]]), back = (x) => sw(x + .1);
  const track = new Track(bake(end, (x) => {
    if (x < .12) return { ...mix(rest, at(.12), x / .12), gi: 0 };
    if (x <= t0) return at(x);
    if (x < t1) {
      const u = (x - t0) / air, y = x - t0, tk = smooth(.04, .3, u) * (1 - smooth(.62, .92, u)), reach = smooth(.6, .92, u);
      const s = mix(off, land, u), g = u < .05 ? 1 - u / .05 : u > .92 ? (u - .92) / .08 : 0;
      const A = { ax: .14 + .1 * tk, ay: .95 - 1.25 * tk, az: .1 + .75 * tk + .25 * reach * (1 - tk) };
      return { ...s, f: 1, gi: 1, gL: g, gR: g, fx: 0, fy: off.fy + vy * y - .5 * G * y * y, fz: off.fz + (land.fz - off.fz) * u - .1 * Math.sin(Math.PI * u), tp: off.tp + (land.tp + 360 - off.tp) * (u * .55 + .45 * smooth(.05, .9, u)), hL: s.hL + 112 * tk, hR: s.hR + 112 * tk, kL: s.kL + 118 * tk, kR: s.kR + 118 * tk, aL: 2 + 8 * tk, aR: 2 + 8 * tk, sp: s.sp + 34 * tk, hd: 16 * tk, ...A, bx: A.ax, by: A.ay, bz: A.az };
    }
    const y = x - t1, p = back(y), k = 1 - smooth(0, .4, y), s = swing(rest, app, p, { p: { ...kip(p), hL: 34 * k + 3, hR: 34 * k + 3, kL: 24 * k + 3, kR: 24 * k + 3, r: .97 + .03 * smooth(0, .15, y) }, dtp: -22 * k }), u = smooth(end - .45, end, x);
    return { ...mix(s, rest, u), gi: 1 - u, tp: (s.tp + (rest.tp - s.tp) * u) + 360 };
  }));
  return { track, hits: [t0, t1], free: true, catchAt: t1 };
}
// sortie en salto arrière, réception pieds au sol
function salto(turns) {
  return (rest, app) => {
    const t0 = 1.62, phi = curve([[0, 0], [.5, -30], [1.0, 46], [1.36, -14], [t0, -74]]);
    const at = (x) => swing(rest, app, phi(x), { p: kip(phi(x)) });
    const off = at(t0), stand0 = standing(R, {}), land = standing(R, { tp: 34, h: 86, k: 92, sp: 14, ax: .5, ay: -.35, az: .6, bx: .5, by: -.35, bz: .6 });
    const vy = turns > 1 ? 3.7 : 2.5, H = off.fy - land.fy - .1, air = (vy + Math.sqrt(vy * vy + 2 * G * H)) / G, t1 = t0 + air, end = t1 + 1.1, z1 = off.fz + .62;
    const track = new Track(bake(end, (x) => {
      if (x < .12) return { ...mix(rest, at(.12), x / .12), gi: 0 };
      if (x <= t0) return at(x);
      if (x < t1) {
        const u = (x - t0) / air, y = x - t0, tk = smooth(.05, .28, u) * (1 - smooth(turns > 1 ? .72 : .6, .9, u)), g = u < .05 ? 1 - u / .05 : 0, s = off, e = smooth(.75, 1, u);
        const A = { ax: .2 + .25 * e, ay: .9 - 1.3 * smooth(.02, .3, u), az: .15 + .7 * tk + .4 * e }, touch = { hL: 34, kL: 34 };
        return { ...s, f: 1, gi: 1, gL: g, gR: g, fx: 0, fy: off.fy + vy * y - .5 * G * y * y, fz: off.fz + (z1 - off.fz) * u, tp: off.tp + (16 - 360 * turns - off.tp) * (u * .5 + .5 * smooth(.04, .94, u)), hL: s.hL * (1 - u) + 112 * tk + touch.hL * e, hR: s.hR * (1 - u) + 112 * tk + touch.hL * e, kL: 3 + 122 * tk + touch.kL * e, kR: 3 + 122 * tk + touch.kL * e, aL: 3 + 8 * tk, aR: 3 + 8 * tk, sp: 8 + 30 * tk, hd: -14 * (1 - tk), sh: 4, pt: 1 - .9 * e, ...A, bx: A.ax, by: A.ay, bz: A.az };
      }
      const y = x - t1, u = smooth(0, .2, y), v = smooth(.42, 1.1, y), a = { ...land, fz: z1, tp: land.tp - 360 * turns }, b = { ...stand0, fz: z1, tp: stand0.tp - 360 * turns };
      const c = { ...a, tp: 16 - 360 * turns, hL: 34, hR: 34, kL: 34, kR: 34, fy: land.fy + .1, sp: 8, ay: -.4, by: -.4 };
      return mix(mix(c, a, u), b, v);
    }));
    return { track, hits: [t0, t1], free: true, exit: true };
  };
}
const DYN = [
  ['d_salto', 'Sortie salto arrière', 'bar', 5, salto(1), 'Rotation groupée, réception stable sur deux pieds.'],
  ['d_360', '360', 'bar', 6, spin(1), 'Un tour complet au-dessus du vide, rattrapé bras contrôlés.'],
  ['d_giant', 'Grand tour', 'bar', 7, giant(1), 'Bras tendus, corps aligné au passage de l’équilibre.'],
  ['d_giant2', 'Double grand tour', 'bar', 8, giant(2), 'Deux tours complets sans plier les bras.'],
  ['d_720', '720', 'bar', 9, spin(2), 'Deux tours en l’air avant de rattraper la barre.'],
  ['d_jaeger', 'Salto avant rattrapé', 'bar', 9, jaeger, 'Lâcher derrière la barre, salto groupé, rattrapé bras tendus.'],
  ['d_double', 'Sortie double salto', 'bar', 10, salto(2), 'Deux rotations groupées, réception sans pas.'],
];


// ---------- passages obligés ----------
const over = { th: -192, tp: 24, h: -8, sp: 4, sh: -12, pr: 4, w: .25 };
export const VIA = {
  // le corps passe sous la barre, groupé entre les bras
  'F>B': [[{ th: -16, tp: -92, h: 138, k: 148, sp: 44, sh: 4 }, .75], [{ th: -14, tp: -140, h: 142, k: 150, sp: 56, sh: 14 }, .45], [{ th: -2, tp: -190, h: 142, k: 150, sp: 60, sh: 20 }, .45], [{ th: 20, tp: -240, h: 134, k: 140, sp: 40, sh: 12 }, .45]],
  // muscle-up : balancier, traction, bascule du poignet, poussée
  'F>O': [[{ th: 9, tp: 10, h: -14, sp: -8, sh: 20 }, .42], [{ th: -17, tp: -20, h: 34, sp: 10, sh: 8 }, .4], [{ th: -40, tp: -20, h: 42, k: 24, r: .66, fl: 30, sp: 12 }, .24], [{ th: -92, tp: 14, h: 40, k: 20, r: .46, fl: 26, sp: 16 }, .2], [{ th: -158, tp: 38, h: 26, r: .5, fl: 18, sp: 14 }, .26], [over, .42]],
  'L>P': [[{ th: -186, tp: 38, h: 134, k: 142, sp: 44, sh: -14, pr: 16, pt: 1 }, .55]],
  'S>P': [[{ th: -186, tp: 40, h: 128, k: 136, sp: 40, sh: -14, pr: 16, w: .28 }, .6]],
  'S>V': [[{ th: -168, tp: -34, h: 62, sp: 8, sh: -14, w: .3 }, .8]],
};
const back = (v) => v.map((x, i) => [x[0], v[i + 1] ? v[i + 1][1] : v[0][1]]).reverse();
VIA['B>F'] = back(VIA['F>B']);
// anneaux : l'appui sert de carrefour, on descend et on remonte par un muscle-up
VIA['H>S'] = VIA['F>O'].map(([p, d]) => [{ ...p, w: .26 }, d]);
VIA['H>K'] = VIA['F>B'];
VIA['K>H'] = VIA['B>F'];
VIA['O>F'] = [[over, .5], [{ th: -158, tp: 38, h: 26, r: .5, fl: 18, sp: 14 }, .5], [{ th: -92, tp: 14, h: 40, k: 20, r: .46, fl: 26, sp: 16 }, .32], [{ th: -40, tp: -16, h: 36, k: 16, r: .7, fl: 28, sp: 10 }, .32]];
VIA['P>L'] = back(VIA['L>P']);
VIA['S>H'] = VIA['O>F'].map(([p, d]) => [{ ...p, w: .26 }, d]);
VIA['S>K'] = [...VIA['S>H'], ...VIA['H>K']];
VIA['K>S'] = [...VIA['K>H'], [{ th: -14, tp: -20, h: 20, sh: 14 }, .5], ...VIA['H>S']];
VIA['P>S'] = back(VIA['S>P']);
VIA['V>S'] = back(VIA['S>V']);
VIA['V>P'] = [...VIA['V>S'], ...VIA['S>P']];
VIA['P>V'] = [...VIA['P>S'], ...VIA['S>V']];
for (const a of 'PV') for (const b of 'HK') { VIA[a + '>' + b] = [...VIA[a + '>S'], ...VIA['S>' + b]]; VIA[b + '>' + a] = [...VIA[b + '>S'], ...VIA['S>' + a]]; }
VIA['B>O'] = [...VIA['B>F'], [{ th: -14, tp: -20, h: 20, sh: 14 }, .5], ...VIA['F>O']];
VIA['O>B'] = [...VIA['O>F'], ...VIA['F>B']];

export const MOVES = {
  'pl_tuck>pl': ['Explosion groupé-full', 8], 'pl_adv>pl': ['Extension en full', 7], 's_pl_tuck>s_pl': ['Explosion groupé-full', 8], 's_pl_adv>s_pl': ['Extension en full', 7],
  'pl_bent>pl': ['Du 90° à la planche', 8], 's_bent>s_pl': ['Du 90° à la planche', 8], 'hs>pl_bent': ['Descente en 90°', 6], 's_hs>s_bent': ['Descente en 90°', 6],
  'pl_bent>hs': ['Remontée du 90°', 8], 's_bent>s_hs': ['Remontée du 90°', 8], 'hs>pl': ['Descente en planche', 7], 's_hs>s_pl': ['Descente en planche', 7], 'b_hs>b_pl': ['Descente en planche', 8],
  'pl>hs': ['Planche press', 8], 's_pl>s_hs': ['Planche press', 8], 'b_pl>b_hs': ['Planche press', 9], 'pl_strad>hs': ['Press straddle', 6], 's_pl_strad>s_hs': ['Press straddle', 6],
  'pl_pike_h>pl': ['Du pike à la full', 8], 'pl>pl_pike_h': ['Fermeture en pike', 7], 'l_sit>pl': ['L-sit à planche', 8], 'l_sit>hs': ['L-sit press', 6], 'v_sit>hs': ['V-sit press', 7], 'manna>hs': ['Manna press', 9],
  'r_cross>r_malt': ['Croix à maltese', 9], 'r_pl>r_malt': ['Descente maltese', 9], 'r_malt>r_inv': ['Maltese à croix renversée', 10], 'r_vic>r_cross': ['Victorian à croix', 9],
  
};
const LINK = { 'H>K': 'Skin the cat', 'K>H': 'Skin the cat', 'H>S': 'Muscle-up', 'H>P': 'Muscle-up', 'K>S': 'Muscle-up', 'K>P': 'Muscle-up', 'F>B': 'Skin the cat', 'B>F': 'Skin the cat', 'F>O': 'Muscle-up', 'B>O': 'Muscle-up' };
// transition reconnue par les juges : [nom, difficulté]
export function linkMove(a, b) {
  if (a.kind === 'dyn' || b.kind === 'dyn') return null;
  if (a.rest) return a.zone === 'F' && b.zone === 'O' ? ['Muscle-up', 4] : null;
  // une série part et finit sur sa position de base
  const m = MOVES[(a.kind === 'rep' ? a.base : a.id) + '>' + (b.kind === 'rep' ? b.base : b.id)];
  if (m) return m;
  const z = LINK[a.zone + '>' + b.zone];
  return z ? [z, z === 'Muscle-up' ? 4 : 3] : null;
}

const span = (a, b) => Math.max(
  Math.abs(a.tp - b.tp) / 82, Math.abs(a.th - b.th) / 78, Math.abs(a.hL - b.hL) / 130, Math.abs(a.hR - b.hR) / 130,
  Math.abs(a.kL - b.kL) / 160, Math.abs(a.aL - b.aL) / 58, Math.abs(a.r - b.r) / .7, Math.abs(a.sx - b.sx) / .22, Math.abs(a.wL - b.wL) / .3);
const mix = (a, b, t) => Object.fromEntries(KEYS.map((k) => [k, a[k] + (b[k] - a[k]) * t]));

// Portion lente : on recalcule l'équilibre en chemin, comme un athlète qui avance les épaules pour monter
function balanced(a, b, app, dur, t0, slow) {
  const out = [];
  if (!slow) return out;
  for (const u of [.25, .5, .75]) {
    const m = R.balance(mix(a, b, u), APPS[app], 26);
    out.push({ t: t0 + dur * (.5 - Math.cos(Math.PI * u) / 2) * .9 + dur * u * .1, s: m });
  }
  return out;
}
function segment(a, b, app, dur) {
  return new Track([{ t: 0, s: a }, ...balanced(a, b, app, dur, 0, true), { t: dur, s: b }]);
}

// ce qui touche la prise : largeur, supination, doigts, pouces
const GRIP = ['wL', 'wR', 'suL', 'suR', 'f2', 'fp'];
const gripOf = (s) => Object.fromEntries(GRIP.map((k) => [k, s[k]]));
const gripFar = (a, b) => Math.abs(a.wL - b.wL) > .08 || Math.abs(a.suL - b.suL) > .5 || Math.abs(a.f2 - b.f2) > .5 || Math.abs(a.fp - b.fp) > .5;
const NARROW = { wL: .25, wR: .25, suL: 0, suR: 0, f2: 0, fp: 0 };
// jambes entre groupé et tendu, au ras du sol : les talons restent hauts
const halfOpen = (wide) => S({ ...PL, tp: wide ? 112 : 98, th: wide ? -200 : -202, h: 46, k: 118, a: 6, sp: 14 });
const tucked = (wide) => S({ ...PL, tp: wide ? 104 : 88, th: wide ? -192 : -197, h: wide ? 136 : 124, k: 142, a: 4, sp: 28 });

export function route(from, fromState, to) {
  const app = to.app, type = APPS[app].type, keys = [{ t: 0, s: fromState }], T = to.s;
  let t = 0, prev = fromState, moved = false;
  const push = (s, d) => { t += d; keys.push({ t, s }); prev = s; };
  const pass = (p, min, k = .62) => { push(p, Math.max(min, span(prev, p) * k)); moved = true; };
  // personne ne déplace ses deux mains en pleine figure : on revient à un appui sûr et on replace une main après l'autre
  const swap = (pose, g) => {
    const a = gripOf(prev), sol = type === 'floor', lean = sol ? 0 : .035, half = (k) => (a[k] + g[k]) / 2;
    const p0 = sol ? crouch({ ...pose, ...a }) : pose, p1 = sol ? crouch({ ...pose, ...g }) : pose, pm = p0.hL > p1.hL ? p0 : p1;
    pass({ ...p0, ...a }, .42, .68);
    push({ ...pm, ...a, wL: half('wL'), suL: half('suL'), f2: half('f2'), fp: half('fp'), yL: .07, sx: -lean }, .22);
    const m = { ...a, wL: g.wL, suL: g.suL, f2: g.f2, fp: g.fp };
    push({ ...pm, ...m }, .18);
    push({ ...pm, ...m, wR: half('wR'), suR: half('suR'), yR: .07, sx: lean }, .22);
    push({ ...p1, ...g }, .18);
  };
  const via = (list) => { const g = type === 'rings' ? {} : gripOf(prev); for (const [p, d] of list) pass({ ...S(p), ...g }, d); };
  const target = gripOf(T);

  if (type === 'floor') {
    const bent = (s) => s.hL > 70, wideOf = (g) => g.wL > .35;
    const up = (s) => s.tp > 135;
    const change = gripFar(prev, target), seat = (f) => f.zone === 'L' && !f.rest, viaRest = change || from.rest || to.rest || seat(from) !== seat(to);
    const lowS = (f) => f.id === 's_bent' || f.id === 's_el';
    if (lowS(from) && !lowS(to) && (viaRest || Math.max(T.hL, T.hR) > 70)) pass(FIGS.s_pl.s, .6);
    const seated = S({ ...SUP, h: 132, k: 58, sp: 24, tp: 0, sh: -18 });
    if (seat(from) && viaRest) pass(seated, .4);
    if (viaRest) {
      const g = gripOf(prev);
      if (!from.rest && !seat(from)) {
        if (!bent(prev)) pass({ ...halfOpen(wideOf(g)), ...g }, .45);
        pass({ ...tucked(wideOf(g)), ...g }, .35);
      }
      if (change) swap(FIGS.rest_sol.s, target);
      else if (!from.rest && !to.rest) pass(FIGS.rest_sol.s, .5);
      if (seat(to)) pass(seated, .55);
      if (!to.rest && !seat(to)) {
        pass({ ...tucked(wideOf(target)), ...target }, .5);
        if (!bent(T)) pass({ ...halfOpen(wideOf(target)), ...target }, .35);
      }
    } else if (!seat(to) && bent(prev) !== bent(T) && !(up(prev) && up(T))) pass({ ...halfOpen(wideOf(target)), ...target }, .35);
    // grenouille et planche groupée avancée : on repasse par le groupé, genoux serrés, sinon les pieds raclent
    if (!viaRest && bent(from.s) && bent(T) && (from.id === 's_frog' || to.id === 's_frog') && !/tuck/.test(from.id + to.id)) pass(FIGS.s_pl_tuck.s, .5);
    if (lowS(to) && !lowS(from) && (moved || Math.max(prev.hL, prev.hR) > 70)) pass(FIGS.s_pl.s, .5);
  } else {
    if (/^(pl_bent|el)$/.test(from.id) && to.zone !== 'P') pass(FIGS.pl_adv.s, .8);
    const bar = type === 'bar', z = from.zone, y = to.zone;
    const spot = (zone, w) => (zone === 'B' ? FIGS.bl_tuck.s : zone === 'O' ? S(w > .4 ? { ...over, tp: 44, th: -202, h: -4 } : over) : S(w > .55 ? { th: -50, tp: -58, h: 6, k: 88, sp: 6 } : { th: -22, tp: -46, h: 118, k: 118, sp: 22, sh: 2 }));
    if (bar && z !== y && gripFar(prev, NARROW)) swap(spot(z, prev.wL), NARROW);
    if (z !== y) via(VIA[z + '>' + y] || []);
    if (bar && gripFar(prev, target)) swap(spot(y, Math.max(prev.wL, target.wL)), target);
    if (/^(pl_bent|el)$/.test(to.id) && z !== 'P') pass(FIGS.pl_adv.s, .8);
  }

  const single = prev.gL !== T.gL;
  if (single) {
    // on place d'abord le poids sur la main porteuse, ensuite seulement l'autre lâche
    if (T.gL < .5) push({ ...mix(prev, T, .7), gL: 1, sx: T.sx * .75 }, .9);
    else push({ ...mix(prev, T, .3), gL: 1, sx: prev.sx * .7 }, .6);
  }
  const dur = Math.min(Math.max(span(prev, T), .5), 2.4);
  for (const k of balanced(prev, T, app, dur, t, !moved && !single && dur > .6)) keys.push(k);
  t += dur;
  keys.push({ t, s: T });
  return type === 'floor' ? grounded(new Track(keys), APPS[app]) : new Track(keys);
}
// au sol : là où un pied passerait dessous, on remonte les genoux juste ce qu'il faut
function grounded(track, app) {
  const low = (s) => { const J = R.solve(s, app).J; return Math.min(J.foot_l.y - .085, J.ball_l.y - .03, J.foot_r.y - .085, J.ball_r.y - .03); };
  for (let pass = 0; pass < 4; pass++) {
    const n = Math.ceil(track.end / .07), add = [];
    let worst = null;
    for (let i = 1; i <= n; i++) {
      const t = track.end * i / n, s = track.sample(t), y = i < n ? low(s) : 0;
      if (y < -.004) { if (!worst || y < worst.y) worst = { t, s, y }; }
      else if (worst) { add.push(worst); worst = null; }
    }
    if (!add.length) break;
    for (const w of add) {
      const s = { ...w.s };
      for (let i = 0, y = w.y; i < 40 && y < .006; i++) { const d = Math.min(4, (.01 - y) * 60 + .3); s.hL = Math.min(150, s.hL + d); s.hR = Math.min(150, s.hR + d); y = low(s); }
      const near = track.k.findIndex((k, i) => i && i < track.k.length - 1 && Math.abs(k.t - w.t) < .05);
      if (near > 0) track.k[near] = { t: track.k[near].t, s }; else track.k.push({ t: w.t, s });
    }
    track = new Track(track.k.sort((x, y) => x.t - y.t));
  }
  return track;
}

// ---------- entrée et sortie ----------
export const STAND = S({ f: 1, gL: 0, gR: 0, pt: 0, a: 4, sp: 2, ax: .2, ay: -.96, az: .08, bx: .2, by: -.96, bz: .08 });
export function standing(rig, o = {}) { return rig.stand(S(o, STAND), APPS.bar); }

export function mount(rig, app) {
  const rest = RESTS[app].s;
  const z = app === 'para' || app === 'sol' ? -.32 : -.04;
  const st = standing(rig, { fz: z, w: rest.wL });
  const low = standing(rig, { fz: z - .1, tp: 24, h: 62, k: 78, sp: 12, ax: .2, ay: -.7, az: -.6, bx: .2, by: -.7, bz: -.6, w: rest.wL });
  if (app === 'para' || app === 'sol') {
    const bend = standing(rig, { fz: z - .1, tp: 62, h: 118, k: 104, sp: 24, ax: .1, ay: .1, az: .98, bx: .1, by: .1, bz: .98 });
    return new Track([{ t: 0, s: st }, { t: .7, s: bend }, { t: 1.35, s: rest }]);
  }
  const J = rig.solve(rest, APPS[app]).J;
  const hands = app === 'bar' ? { ax: .06, ay: .97, az: .12, bx: .06, by: .97, bz: .12 } : { ax: .1, ay: -.5, az: .4, bx: .1, by: -.5, bz: .4 };
  const swing = { ...st, fy: st.fy + .02, tp: 8, h: 18, k: 22, pt: .4, ax: .15, ay: .15, az: .9, bx: .15, by: .15, bz: .9 };
  const up = { ...rest, ...hands, f: 1, fx: 0, fy: J.pelvis.y - .02, fz: J.pelvis.z, gL: .75, gR: .75, pt: .9 };
  const reach = { ...st, ...hands, fy: st.fy + (up.fy - st.fy) * .55, fz: (z + J.pelvis.z) / 2, pt: .9, th: rest.th };
  return new Track([{ t: 0, s: st }, { t: .5, s: low }, { t: .7, s: swing }, { t: .86, s: reach }, { t: 1.04, s: up }, { t: 1.16, s: { ...rest, ...hands, th: rest.th + (app === 'bar' ? 4 : 0) } }, { t: 1.8, s: { ...rest, ...hands } }]);
}
export function dismount(rig, app, from) {
  const z = app === 'para' || app === 'sol' ? -.42 : -.1;
  const st = standing(rig, { fz: z });
  const land = standing(rig, { fz: z, tp: 30, h: 78, k: 88, sp: 14, ax: .45, ay: -.5, az: .5, bx: .45, by: -.5, bz: .5 });
  if (app === 'para' || app === 'sol') return new Track([{ t: 0, s: from }, { t: .6, s: { ...land, ya: 0 } }, { t: 1.4, s: st }]);
  const J = rig.solve(from, APPS[app]).J;
  const y0 = J.pelvis.y, fall = Math.sqrt(2 * Math.max(y0 - land.fy, .1) / 9.81);
  const off = { ...from, f: 1, fx: 0, fy: y0, fz: J.pelvis.z, gL: 0, gR: 0, ax: .35, ay: .7, az: .4, bx: .35, by: .7, bz: .4 };
  return new Track([{ t: 0, s: from }, { t: .12, s: off }, { t: .12 + fall * .7, s: { ...off, tp: 6, th: 0, h: 22, k: 18, pt: .4, fy: y0 - (y0 - land.fy) * .49, fz: z, ay: .1, by: .1, ax: .7, bx: .7 } }, { t: .12 + fall, s: standing(rig, { fz: z, tp: 10, h: 26, k: 24, pt: .1, ax: .6, ay: -.4, az: .4, bx: .6, by: -.4, bz: .4 }) }, { t: .32 + fall, s: land }, { t: 1.1 + fall, s: st }]);
}

// ---------- marche ----------
// Le pied d'appui recule exactement à la vitesse du corps : aucun glissement. Un cycle couvre STRIDE mètres.
export const STRIDE = 1.26;
export function gait(rig, ph, k = 1) {
  const half = STRIDE * .6 / 2 * k, L = .9, out = { kL: 0, kR: 0, hL: 0, hR: 0 };
  for (const [s, o] of [['L', 0], ['R', .5]]) {
    const p = (ph + o) % 1, st = p < .6, u = st ? p / .6 : (p - .6) / .4, e = st ? 1 - 2 * u : -1 + 2 * (u * u * (3 - 2 * u));
    const knee = st ? 6 + 10 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * k + 26 * Math.max(0, u - .72) / .28 * k : (32 + 34 * Math.sin(Math.PI * Math.min(1, u * 1.15))) * k * (1 - Math.max(0, u - .55) / .45) + 6;
    out['h' + s] = Math.asin(half * e / L) * 180 / Math.PI + knee * .5;
    out['k' + s] = knee;
  }
  const w = Math.sin(ph * Math.PI * 2 + .5) * k, w2 = Math.cos(ph * Math.PI * 2) * k;
  return rig.stand(S({ ...out, tp: 3 * k, ro: w2 * 1.2, sp: 3, hd: 2, pt: .02, aL: 2, aR: 2, ax: .2, ay: -.93, az: .1 - .34 * w, bx: .2, by: -.93, bz: .1 + .34 * w }, STAND), APPS.bar);
}
