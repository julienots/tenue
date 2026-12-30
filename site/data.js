// Familles, adversaires (fictifs), compétitions, histoire.
export const FAMILIES = [
  { id: 'fl', nom: 'Front lever', app: 'bar', figs: ['fl_tuck', 'fl_adv', 'fl_one', 'fl_adv_pull', 'fl_strad', 'fl_half', 'fl', 'fl_raise', 'fl_strad_pull', 'fl_wide', 'fl_pull', 'fl_touch', 'fl_oa_tuck', 'fl_oa_strad', 'sat_strad', 'sat', 'fl_oa', 'sat_pull'] },
  { id: 'bl', nom: 'Back lever', app: 'bar', figs: ['l_hang', 'german', 'bl_tuck', 'bl_adv', 'bl_one', 'bl_half', 'bl_strad', 'bl', 'bl_wide', 'bl_raise', 'hefesto', 'bl_oa_strad', 'bl_oa', 'sat_bl'] },
  { id: 'bo', nom: 'Au-dessus de la barre', app: 'bar', figs: ['b_hs', 'b_hs_push', 'b_pl_strad', 'b_pl', 'b_pl_push', 'b_pl_sup', 'b_malt_strad', 'b_malt', 'b_malt_sup', 'b_malt_press'] },
  { id: 'dy', nom: 'Élans, lâchers et sorties', app: 'bar', figs: ['d_salto', 'd_front', 'd_giant_av', 'd_360', 'd_giant', 'd_shrimp', 'd_geinger', 'd_giant2', 'd_alley', 'd_540', 'd_vrille', 'd_double', 'd_frisbee', 'd_720', 'd_jaeger', 'd_900'] },
  { id: 'pl', nom: 'Planche', app: 'para', figs: ['el', 'pl_tuck', 'pl_adv', 'pl_adv_push', 'pl_one', 'pl_strad', 'pl_pike_h', 'pl_bent', 'pl_half', 'pl_strad_push', 'pl', 'pl_open', 'pl_push', 'pl_pike', 'pl_press', 'pl_oa'] },
  { id: 'ls', nom: 'Équerres et reverse planche', app: 'para', figs: ['l_sit', 'l_strad', 'v_sit', 'manna', 'rev_pl'] },
  { id: 'hs', nom: 'Équilibres', app: 'para', figs: ['hs', 'hs_strad', 'hs_push', 'hs_hollow', 'hs_oa', 'push_90'] },
  { id: 'sp', nom: 'Planche au sol', app: 'sol', figs: ['s_frog', 's_el', 's_pl_tuck', 's_pl_adv', 's_pl_one', 's_bent', 's_pl_strad', 's_pl_half', 's_pl_strad_push', 's_pl', 's_pl_push', 's_pl_sup', 's_2f_strad', 's_th_strad', 's_2f', 's_th'] },
  { id: 'sm', nom: 'Maltese et équilibres au sol', app: 'sol', figs: ['s_hs', 's_hs_push', 's_japan', 's_hs_oa', 's_push_90', 's_malt_strad', 's_malt', 's_malt_sup', 's_malt_press'] },
  { id: 'se', nom: 'Équerres au sol', app: 'sol', figs: ['s_l', 's_v', 's_manna'] },
  { id: 'rl', nom: 'Leviers aux anneaux', app: 'rings', figs: ['r_bl_tuck', 'r_fl_tuck', 'r_bl', 'r_fl_strad', 'r_fl'] },
  { id: 'rp', nom: 'Planche aux anneaux', app: 'rings', figs: ['r_hs', 'r_pl_tuck', 'r_pl_adv', 'r_pl_strad', 'r_pl', 'r_pl_push', 'r_malt', 'r_malt_sup', 'r_malt_press'] },
  { id: 'rc', nom: 'Croix', app: 'rings', figs: ['r_l', 'r_v', 'r_cross', 'r_cross_l', 'r_vic', 'r_inv'] },
];
export const START = ['fl_tuck', 'fl_adv', 'fl_adv_pull', 'l_hang', 'german', 'bl_tuck', 'b_hs', 'el', 'pl_tuck', 'pl_adv', 'pl_adv_push', 'l_sit', 'l_strad', 'hs', 'hs_strad', 'hs_push', 'r_l', 'r_hs', 'r_bl_tuck', 'r_fl_tuck', 's_frog', 's_el', 's_pl_tuck', 's_pl_adv', 's_hs', 's_l', 'd_salto'];
// travail propre à cumuler sur une figure pour ouvrir la suivante : secondes tenues, répétitions, élans rattrapés
export const need = (f) => (f.kind === 'dyn' ? 3 : f.kind === 'rep' ? 5 + f.niv : 4 + f.niv * 2);
export const unit = (f) => (f.kind === 'dyn' ? 'réussis' : f.kind === 'rep' ? 'répétitions propres' : 'secondes propres');

const L = (skin, hair, short, band, shoe, wrap) => ({ skin, hair, short, band, shoe, wrap, cut: 1, beard: 0, ink: 0, long: 0 });
export const SKINS = ['#e0b192', '#c79270', '#a97350', '#7d4f35', '#553524', '#38221a'];
export const HAIRS = ['#120c09', '#3a2114', '#7a4e26', '#c79a55', '#8d8a86', '#a33b22'];
export const CLOTH = ['#17181d', '#27375e', '#5b1f2a', '#2e4a3a', '#d9d5cc', '#ff7a3d', '#6d4bb0', '#c79a2e'];
export const ME = L('#b9825f', '#1a100b', '#17181d', '#ff7a3d', '#d8d4cc', '#18181b');

// niv = difficulté maximale maîtrisée, tech = propreté, fav = familles préférées,
// faille = là où il se trompe plus souvent (famille ou type), combos = enchaînements signés, dans la logique des vrais passages
export const RIVALS = {
  noa: { nom: 'Noa Ferrer', style: 'Débute, mais n’abandonne jamais', niv: 3, tech: .42, fav: ['hs', 'ls'], faille: { dyn: 1.6 }, combos: [['fl_tuck', 'l_hang', 'german'], ['l_sit', 'l_strad', 'hs']],
    look: { ...L('#e0b192', '#7a4e26', '#2e4a3a', '#d9d5cc'), cut: 0, beard: 0, ink: 0, long: 0 } },
  idris: { nom: 'Idris Kane', style: 'Gros tirage, planche fragile', niv: 4, tech: .5, fav: ['fl', 'bl'], faille: { pl: 2.4, hs: 1.8 }, combos: [['d_360', 'fl_one', 'bl'], ['fl_adv', 'bl_strad', 'd_salto'], ['pl_tuck', 'l_sit', 'hs']],
    look: { ...L('#38221a', '#0d0908', '#5b1f2a', '#e9e4da'), cut: 2, beard: 1, ink: 0, long: 0 } },
  milo: { nom: 'Milo Garnier', style: 'La star du quartier', niv: 5, tech: .58, fav: ['fl', 'pl'], faille: { rep: 2 }, combos: [['b_hs', 'd_giant', 'd_360', 'fl_strad'], ['fl_half', 'bl', 'd_front'], ['l_sit', 'v_sit', 'hs', 'pl_adv']],
    look: { ...L('#c79270', '#c79a55', '#17181d', '#6d4bb0'), cut: 1, beard: 0, ink: 2, long: 0 } },
  tarek: { nom: 'Tarek Sellami', style: 'Endurant, très peu d’erreurs', niv: 5, tech: .7, fav: ['bl', 'hs'], faille: { dyn: 1.8 }, combos: [['bl', 'bl_half', 'fl_strad', 'b_hs'], ['d_giant', 'bl_raise'], ['s_l', 's_hs', 's_pl_adv'], ['s_pl_one', 's_hs_push']],
    look: { ...L('#a97350', '#120c09', '#27375e', '#c79a2e'), cut: 1, beard: 2, ink: 0, long: 1 } },
  luca: { nom: 'Luca Moretti', style: 'Équilibriste', niv: 6, tech: .68, fav: ['hs', 'bo', 'sm'], faille: { fl: 2 }, combos: [['b_hs', 'd_giant', 'fl'], ['d_geinger', 'bl_wide', 'bl'], ['s_hs', 's_japan', 's_hs_push'], ['s_l', 's_v', 's_pl_adv']],
    look: { ...L('#e0b192', '#120c09', '#d9d5cc', '#5b1f2a'), cut: 3, beard: 1, ink: 0, long: 0 } },
  yanis: { nom: 'Yanis Delorme', style: 'Le rival : planche puissante', niv: 7, tech: .72, fav: ['pl', 'bo', 'sp'], faille: { dyn: 2 }, combos: [['b_pl_strad', 'b_hs', 'd_giant', 'd_360', 'fl'], ['d_540', 'fl_wide'], ['s_pl_strad', 's_hs', 's_bent', 's_pl_half'], ['s_pl_one', 's_v']],
    look: { ...L('#a97350', '#3a2114', '#5b1f2a', '#17181d'), cut: 1, beard: 1, ink: 1, long: 0 } },
  sven: { nom: 'Sven Aldahl', style: 'Lignes parfaites', niv: 7, tech: .84, fav: ['fl', 'hs'], faille: { pl: 1.8 }, combos: [['fl', 'fl_pull', 'bl'], ['d_shrimp', 'd_360', 'fl_wide'], ['l_sit', 'hs', 'pl_half'], ['hs_hollow', 'hs', 'pl_strad_push', 'v_sit']],
    look: { ...L('#e0b192', '#c79a55', '#27375e', '#d9d5cc'), cut: 0, beard: 2, ink: 0, long: 1 } },
  kofi: { nom: 'Kofi Mensah', style: 'Front lever à un bras', niv: 9, tech: .76, fav: ['fl', 'bl'], faille: { hs: 2.2, pl: 1.4 }, combos: [['d_540', 'fl_oa_strad', 'fl_oa'], ['d_720', 'sat', 'bl_oa'], ['b_hs', 'd_giant2', 'fl_touch'], ['pl_strad', 'pl', 'pl_pike']],
    look: { ...L('#38221a', '#120c09', '#c79a2e', '#17181d'), cut: 2, beard: 0, ink: 3, long: 0 } },
  dario: { nom: 'Dario Vidal', style: 'Combos longs, sans pause', niv: 8, tech: .82, fav: ['pl', 'fl', 'ls', 'sp'], faille: { dyn: 1.4 }, combos: [['b_pl', 'b_hs', 'd_giant', 'd_360', 'fl'], ['d_540', 'fl_touch', 'bl_wide', 'hefesto'], ['l_sit', 'v_sit', 'hs', 'pl', 'pl_bent'], ['pl_strad_push', 'pl_pike_h', 'pl_open']],
    look: { ...L('#a97350', '#120c09', '#17181d', '#ff7a3d'), cut: 3, beard: 2, ink: 2, long: 0 } },
  jun: { nom: 'Jun Hayashi', style: 'Venu des anneaux', niv: 9, tech: .88, fav: ['rc', 'rp', 'hs'], faille: { dyn: 1.8 }, combos: [['fl', 'bl', 'd_geinger'], ['s_l', 's_manna', 's_hs'], ['s_hs_oa', 's_pl', 's_pl_push'], ['r_cross', 'r_pl_strad', 'r_pl', 'r_hs'], ['r_l', 'r_cross_l', 'r_v']],
    look: { ...L('#c79270', '#120c09', '#d9d5cc', '#a33b22'), cut: 0, beard: 0, ink: 0, long: 1 } },
  yanis2: { nom: 'Yanis Delorme', style: 'Le rival, au sommet de sa forme', niv: 9, tech: .87, fav: ['pl', 'bo', 'rp', 'sm'], faille: { rings: 1.5, bl: 1.6 }, combos: [['b_pl', 'b_pl_push', 'b_hs', 'd_giant2', 'd_540', 'fl_touch'], ['d_720', 'b_malt_strad'], ['s_malt_strad', 's_pl', 's_push_90'], ['s_pl_sup', 's_2f_strad'], ['r_pl', 'r_pl_adv', 'r_cross']],
    look: { ...L('#a97350', '#3a2114', '#17181d', '#c79a2e'), cut: 1, beard: 2, ink: 2, long: 0 } },
  titan: { nom: 'Aurel Brandt', style: 'Champion en titre : maltese, un bras, tout', niv: 10, tech: .92, fav: ['pl', 'bo', 'fl', 'rp', 'sm', 'sp'], faille: {}, combos: [['b_malt', 'b_hs', 'd_giant', 'd_900', 'fl_oa'], ['d_jaeger', 'sat_bl', 'hefesto'], ['s_malt', 's_malt_press', 's_th'], ['s_pl_push', 's_2f'], ['r_malt', 'r_inv', 'r_pl'], ['r_vic', 'r_cross']],
    look: { ...L('#c79270', '#8d8a86', '#17181d', '#d9d5cc'), cut: 2, beard: 2, ink: 3, long: 1 } },
};

// cinq juges qui notent, chacun regarde un peu plus sa spécialité ; un juge principal valide sans noter
export const JURY = [['Inès Kaddour', 'stat'], ['Bruno Salvi', 'dyn'], ['Marta Lindqvist', 'force'], ['Omar Teixeira', 'combo'], ['Chloé Renard', 'crea']];
export const CUPS = [
  { id: 'c1', nom: 'Contest du quartier', lieu: 'parc', apps: ['bar', 'para'], rivals: ['noa', 'idris', 'milo'], base: 3, jours: 4,
    intro: ['Naïma, ta coach', 'Six mois sans toucher une barre à cause de ton épaule. Aujourd’hui on ne cherche pas la planche complète, on cherche du propre. Deux secondes tenues valent mieux qu’une figure ratée.'],
    outro: ['Naïma', 'Ton épaule a tenu, et tes lignes aussi. Il y a un open au bord de la mer dans trois semaines. Yanis sera là.'] },
  { id: 'c2', nom: 'Open du littoral', lieu: 'plage', apps: ['bar', 'sol'], rivals: ['tarek', 'luca', 'yanis'], base: 4.6, jours: 5,
    intro: ['Yanis', 'Tu reviens ? La dernière fois, tu n’es pas monté sur la barre. Cette fois, va jusqu’au bout, que je sache lequel de nous deux est le plus fort.'],
    outro: ['Naïma', 'Il t’a serré la main en premier. Ça veut dire beaucoup. Les nationaux se passent de nuit, sur un toit. Les juges y sont durs sur la forme.'] },
  { id: 'c3', nom: 'Finales nationales', lieu: 'toit', apps: ['bar', 'para'], rivals: ['sven', 'kofi', 'dario'], base: 6.4, jours: 6,
    intro: ['Naïma', 'Ici, tout le monde a les figures. Ce qui départage, c’est de les enchaîner sans te reposer. Construis ton passage, garde de l’énergie pour la fin.'],
    outro: ['Yanis', 'Champion national. Je me suis entraîné tous les jours depuis la plage. On se retrouve à l’Arena, et je ne te ferai pas de cadeau.'] },
  { id: 'c4', nom: 'Championnat du monde', lieu: 'arene', apps: ['bar', 'sol', 'rings'], rivals: ['jun', 'yanis2', 'titan'], base: 8, jours: 7,
    intro: ['Naïma', 'Barre, sol, anneaux, tout dans le même passage. Il y a un an tu n’arrivais plus à lever le bras. Respire, monte, et fais-nous voir.'],
    outro: ['Naïma', 'Champion du monde. Demain, repos. Après-demain, on retourne au parc, là où tout a commencé.'] },
];
export const PHASE = ['Qualifications', 'Quart de finale', 'Demi-finale', 'Finale'];

// les seize engagés d'une compétition : trois adversaires écrits, douze autres tirés une fois pour toutes
const PRE = 'Adam,Élio,Sacha,Rayan,Hugo,Malik,Enzo,Ilyès,Nils,Diego,Samir,Theo,Kenji,Oskar,Bilal,Marco,Joris,Amine,Leo,Tomas,Ravi,Ivan,Cyril,Moussa'.split(',');
const NOM = 'Lenoir,Brahimi,Castel,Okafor,Vasseur,Rossi,Haddad,Lind,Navarro,Petit,Diallo,Kovac,Moreau,Santos,Berger,Aziz,Colin,Ferreira,Tanaka,Novak,Marchal,Benali,Costa,Roux'.split(',');
export function field(c) {
  let s = c * 977 + 13;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), C = CUPS[c], out = C.rivals.map((k) => ({ ...RIVALS[k], key: k }));
  const used = new Set();
  while (out.length < 15) {
    const n = PRE[(rnd() * 24) | 0], m = NOM[(rnd() * 24) | 0];
    if (used.has(n) || used.has(m)) continue;
    used.add(n).add(m);
    out.push({ nom: `${n} ${m}`, niv: Math.max(2, Math.min(10, Math.round(C.base - 1.6 + rnd() * 2.6))), tech: Math.min(.92, .36 + C.base * .045 + rnd() * .18) });
  }
  return out;
}

// ---------- niveau, rangs, objets à gagner ----------
export const RANGS = ['Nouveau au parc', 'Habitué du spot', 'Athlète', 'Compétiteur', 'Élite nationale', 'Classe mondiale', 'Légende'];
export const xpFor = (l) => Math.round(70 * Math.pow(l - 1, 1.55)); // total pour atteindre le niveau l
export const levelOf = (xp) => { let l = 1; while (l < 40 && xp >= xpFor(l + 1)) l++; return l; };
export const rang = (l) => RANGS[Math.min(RANGS.length - 1, Math.floor((l - 1) / 5))];
export const STYLE = [
  { k: 'cut', nom: 'Coupe', opts: [[0, 'Court', 1], [1, 'Dégradé', 1], [2, 'Rasé', 2], [3, 'Bonnet', 4]] },
  { k: 'beard', nom: 'Barbe', opts: [[0, 'Sans', 1], [1, 'Trois jours', 1], [2, 'Pleine', 3]] },
  { k: 'ink', nom: 'Tatouages', opts: [[0, 'Sans', 1], [1, 'Un bras', 5], [2, 'Deux bras', 8], [3, 'Torse et épaules', 12]] },
  { k: 'long', nom: 'Bas', opts: [[0, 'Short', 1], [1, 'Legging', 6]] },
];
export const gifts = (l) => STYLE.flatMap((s) => s.opts.filter((o) => o[2] === l && l > 1).map((o) => `${s.nom} : ${o[1].toLowerCase()}`));

// séances d'entraînement entre les compétitions
export const SEANCES = {
  force: { nom: 'Force', stat: 'force', sec: 60, txt: 'Un maximum de répétitions propres en 60 secondes.', cost: 24 },
  endu: { nom: 'Endurance', stat: 'endu', sec: 0, txt: 'Un circuit sans jamais souffler. Tiens le plus longtemps possible.', cost: 28 },
  equi: { nom: 'Technique', stat: 'equi', sec: 60, txt: '60 secondes pour tenir dans le vert. Seules les secondes propres comptent.', cost: 18 },
};
export const TROPHEES = [
  ['t_combo', 'Sans descendre', 'Un combo de 6 éléments', (s) => s.c.combo >= 6],
  ['t_combo2', 'Infatigable', 'Un combo de 10 éléments', (s) => s.c.combo >= 10],
  ['t_fl', 'Ligne parfaite', 'Tenir un front lever 5 secondes', (s) => (s.rec.fl || 0) >= 5],
  ['t_pl', 'Au-dessus du vide', 'Tenir une full planche 5 secondes', (s) => Math.max(s.rec.pl || 0, s.rec.s_pl || 0) >= 5],
  ['t_push', 'Machine', '100 répétitions au total', (s) => s.c.reps >= 100],
  ['t_sec', 'Dix minutes en l’air', '600 secondes de tenue au total', (s) => s.c.sec >= 600],
  ['t_dyn', 'Tête la première', 'Réussir 10 élans ou lâchers', (s) => s.c.dyn >= 10],
  ['t_jae', 'Mains libres', 'Rattraper un salto', (s) => ['d_jaeger', 'd_geinger', 'd_frisbee', 'd_shrimp'].some((k) => (s.hold[k] || 0) >= 1)],
  ['t_540', 'Un tour et demi', 'Rattraper un 540', (s) => (s.hold.d_540 || 0) >= 1],
  ['t_malt', 'Bras ouverts', 'Valider une maltese', (s) => ['b_malt', 's_malt', 'r_malt'].some((k) => (s.rec[k] || 0) >= 2)],
  ['t_cross', 'La croix', 'Valider une croix de fer', (s) => (s.rec.r_cross || 0) >= 2],
  ['t_win', 'Compétiteur', 'Gagner 10 battles', (s) => s.wins >= 10],
  ['t_clean', 'Zéro chute', 'Gagner un battle sans tomber', (s) => s.c.clean >= 1],
  ['t_nat', 'Champion national', 'Gagner les finales nationales', (s) => s.cup > 2 || s.champion],
  ['t_world', 'Champion du monde', 'Aller au bout', (s) => s.champion],
];

// état de la version 2 : sert une seule fois, pour relire une ancienne sauvegarde sans rien perdre
export const V2_FAMILIES = ['fl_tuck fl_adv fl_one fl_adv_pull fl_strad fl_half fl fl_raise fl_strad_pull fl_wide fl_pull fl_oa_tuck fl_oa_strad sat_strad sat sat_pull fl_oa','l_hang german bl_tuck bl_adv bl_one bl_half bl_strad bl bl_wide bl_raise bl_oa_strad bl_oa','b_hs b_hs_push b_pl_strad b_pl b_pl_push b_pl_sup b_malt_strad b_malt b_malt_sup b_malt_press','d_salto d_360 d_giant d_giant2 d_720 d_jaeger d_double','el pl_tuck pl_adv pl_adv_push pl_one pl_strad pl_pike_h pl_bent pl_half pl_strad_push pl pl_open pl_push pl_pike pl_press pl_oa','l_sit l_strad v_sit manna','hs hs_strad hs_push hs_hollow hs_oa push_90','s_frog s_el s_pl_tuck s_pl_adv s_pl_one s_bent s_pl_strad s_pl_half s_pl_strad_push s_pl s_pl_push s_pl_sup s_2f_strad s_th_strad s_2f s_th','s_hs s_hs_push s_hs_oa s_push_90 s_malt_strad s_malt s_malt_sup s_malt_press','s_l s_v s_manna','r_bl_tuck r_fl_tuck r_bl r_fl_strad r_fl','r_hs r_pl_tuck r_pl_adv r_pl_strad r_pl r_pl_push r_malt r_malt_sup r_malt_press','r_l r_v r_cross r_cross_l r_vic r_inv'].map((x) => x.split(' '));
export const V2_NEED = 'fl_tuck:8 fl_adv:10 fl_one:12 fl_adv_pull:10 fl_strad:14 fl_half:14 fl:16 fl_raise:11 fl_strad_pull:11 fl_wide:18 fl_pull:12 fl_oa_tuck:18 fl_oa_strad:22 sat_strad:22 sat:24 sat_pull:15 fl_oa:24 l_hang:6 german:6 bl_tuck:6 bl_adv:8 bl_one:10 bl_half:10 bl_strad:10 bl:12 bl_wide:14 bl_raise:10 bl_oa_strad:20 bl_oa:22 b_hs:14 b_hs_push:12 b_pl_strad:18 b_pl:20 b_pl_push:14 b_pl_sup:22 b_malt_strad:22 b_malt:24 b_malt_sup:24 b_malt_press:15 d_salto:3 d_360:3 d_giant:3 d_giant2:3 d_720:3 d_jaeger:3 d_double:3 el:8 pl_tuck:8 pl_adv:12 pl_adv_push:10 pl_one:14 pl_strad:16 pl_pike_h:16 pl_bent:16 pl_half:18 pl_strad_push:12 pl:20 pl_open:13 pl_push:14 pl_pike:14 pl_press:14 pl_oa:24 l_sit:6 l_strad:8 v_sit:14 manna:22 hs:8 hs_strad:10 hs_push:10 hs_hollow:14 hs_oa:20 push_90:14 s_frog:6 s_el:10 s_pl_tuck:10 s_pl_adv:12 s_pl_one:14 s_bent:16 s_pl_strad:18 s_pl_half:18 s_pl_strad_push:13 s_pl:20 s_pl_push:14 s_pl_sup:22 s_2f_strad:22 s_th_strad:22 s_2f:24 s_th:24 s_hs:8 s_hs_push:10 s_hs_oa:20 s_push_90:14 s_malt_strad:22 s_malt:24 s_malt_sup:24 s_malt_press:15 s_l:10 s_v:16 s_manna:24 r_bl_tuck:8 r_fl_tuck:10 r_bl:12 r_fl_strad:14 r_fl:16 r_hs:16 r_pl_tuck:14 r_pl_adv:16 r_pl_strad:20 r_pl:22 r_pl_push:15 r_malt:24 r_malt_sup:24 r_malt_press:15 r_l:10 r_v:16 r_cross:20 r_cross_l:22 r_vic:24 r_inv:24';
