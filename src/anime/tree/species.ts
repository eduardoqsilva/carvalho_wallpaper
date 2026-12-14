// Tree species for the anime tree engine (paintTree2). Each is just numbers: crown envelope, trunk, bark, leaf ramp.
// Tree units: canvas 720 x 1280, trunk base at (337, 1066). Keep the crown inside x 10..710 and above y 60.
import {Species, STUDY} from './paintTree2';

export const SPECIES: Record<string, Species> = {
  // the study tree (tree_1): round dome, grey-lavender bark, summer green
  oak: STUDY,
  // tall oval, fresh yellow-green, brown bark
  linden: {id: 'linden', cy: 520, rx: 238, ryT: 345, ryB: 270, taper: 0.16, fork: 870, tw: 0.85, bark: 'brown', leaf: 'lime', ls: 0.95},
  // narrow column (poplar / cypress-like), dark green
  poplar: {id: 'poplar', cy: 500, rx: 132, ryT: 410, ryB: 340, rz: 120, taper: 0.06, rag: 0.7, fork: 930, tw: 0.7, leader: -0.25, limbs: 1, bark: 'grey', leaf: 'deep', ls: 0.85, bunches: 3},
  // wide, low, spreading crown on a short thick trunk
  spread: {id: 'spread', cx: 350, cy: 640, rx: 330, ryT: 178, ryB: 150, rz: 200, taper: 0.6, fork: 862, tw: 1.25, bark: 'grey', leaf: 'green', accent: ['olive', 0.18]},
  // slender white birch, small light leaves, a few yellowing clumps
  birch: {id: 'birch', cy: 480, rx: 200, ryT: 340, ryB: 285, taper: 0.22, rag: 1.3, fork: 880, tw: 0.5, bark: 'birch', leaf: 'lime', accent: ['gold', 0.16], ls: 0.78, bunches: 5},
  // conifer: pointed, drooping tiers of needle sprays, dark red-brown bark
  pine: {id: 'pine', cy: 560, rx: 205, ryT: 460, ryB: 400, rz: 170, shape: 'cone', tiers: 8, rag: 0.8, fork: 985, tw: 0.75, leader: -0.95, limbs: 0, bark: 'dark', leaf: 'pine', needle: true, bunches: 0, open: false},
  // soft cone (young fir / broadleaf cone), no tiers
  fir: {id: 'fir', cy: 545, rx: 232, ryT: 440, ryB: 345, rz: 180, shape: 'cone', rag: 1.1, fork: 935, tw: 0.75, leader: -0.7, limbs: 1, bark: 'brown', leaf: 'deep', bunches: 3, open: false},
  // autumn: orange-brown crown, some clumps still olive
  autumn: {id: 'autumn', cy: 560, rx: 285, ryT: 280, ryB: 250, fork: 860, bark: 'brown', leaf: 'autumn', accent: ['olive', 0.28]},
  // faded, drying tree: dusty brown-olive, thinner crown
  faded: {id: 'faded', cy: 575, rx: 262, ryT: 262, ryB: 238, rag: 1.25, fork: 868, tw: 0.9, bark: 'brown', leaf: 'faded', accent: ['olive', 0.35], dens: 0.72, bunches: 5},
  // green with yellow flowering / sun-bleached clumps
  gold: {id: 'gold', cy: 520, rx: 250, ryT: 330, ryB: 265, taper: 0.2, fork: 870, tw: 0.85, bark: 'grey', leaf: 'green', accent: ['gold', 0.32]},
  // leaning tree with a curved trunk, crown pushed to one side
  lean: {id: 'lean', cy: 470, rx: 245, ryT: 215, ryB: 200, taper: 0.35, rag: 1.2, fork: 820, lean: 72, curve: -32, tw: 0.78, bark: 'grey', leaf: 'green', bunches: 5},
  // dense blue-green round crown
  teal: {id: 'teal', cy: 560, rx: 278, ryT: 285, ryB: 245, fork: 862, bark: 'grey', leaf: 'teal'},
  // small red-orange maple
  rust: {id: 'rust', cy: 600, rx: 245, ryT: 245, ryB: 215, fork: 880, tw: 0.8, bark: 'brown', leaf: 'rust', accent: ['autumn', 0.4], bunches: 6},
  // the ancient hero tree: thick gnarled trunk, wide layered crown set a little left of the trunk (an overhanging
  // surface roots are added by the scene)
  hero: {id: 'hero', cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: 'brown', leaf: 'green', accent: ['olive', 0.22], dens: 1.35, bunches: 13, open: true},
  // shrubs: stems from the ground, no trunk
  shrub: {id: 'shrub', cy: 952, rx: 250, ryT: 125, ryB: 108, rz: 150, rag: 1.4, fork: 1066, tw: 0.4, stems: 5, bark: 'brown', leaf: 'green', accent: ['olive', 0.25], ls: 0.85, bunches: 0, open: false},
  shrubDry: {id: 'shrubDry', cy: 975, rx: 190, ryT: 95, ryB: 86, rz: 120, rag: 1.5, fork: 1066, tw: 0.35, stems: 4, bark: 'brown', leaf: 'olive', accent: ['faded', 0.3], ls: 0.8, bunches: 0, open: false},
  // autumn & winter species
  maple: {id: 'maple', cy: 565, rx: 255, ryT: 260, ryB: 225, fork: 870, tw: 0.82, bark: 'brown', leaf: 'crimson', accent: ['amber', 0.28], bunches: 6},
  amber: {id: 'amber', cy: 505, rx: 215, ryT: 345, ryB: 280, taper: 0.2, rag: 1.25, fork: 875, tw: 0.62, bark: 'birch', leaf: 'amber', accent: ['autumn', 0.24], ls: 0.85, bunches: 5},
  heroAutumn: {id: 'heroAutumn', cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: 'brown', leaf: 'autumn', accent: ['amber', 0.36], dens: 1.3, bunches: 12, open: true},
  heroWinter: {id: 'heroWinter', cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: 'brown', leaf: 'wither', accent: ['faded', 0.35], dens: 1.05, foliage: 0.14, bunches: 2, open: true, snow: 0.85},
  bare: {id: 'bare', cy: 545, rx: 275, ryT: 290, ryB: 245, taper: 0.24, rag: 1.15, fork: 855, tw: 0.92, bark: 'grey', leaf: 'wither', dens: 0.95, foliage: 0, bunches: 0, open: true, snow: 0.76},
  winterOak: {id: 'winterOak', cy: 555, rx: 280, ryT: 280, ryB: 245, taper: 0.28, rag: 1.1, fork: 858, tw: 0.95, bark: 'brown', leaf: 'wither', accent: ['faded', 0.3], dens: 0.95, foliage: 0.2, bunches: 2, open: true, snow: 0.80},
  winterBirch: {id: 'winterBirch', cy: 485, rx: 195, ryT: 340, ryB: 280, taper: 0.22, rag: 1.25, fork: 880, tw: 0.55, bark: 'birch', leaf: 'wither', dens: 0.9, foliage: 0.06, bunches: 0, open: true, snow: 0.70},
  winterLean: {id: 'winterLean', cy: 475, rx: 240, ryT: 215, ryB: 200, taper: 0.35, rag: 1.2, fork: 820, lean: 72, curve: -32, tw: 0.8, bark: 'grey', leaf: 'wither', dens: 0.95, foliage: 0.08, bunches: 0, open: true, snow: 0.76},
  frostPine: {id: 'frostPine', cy: 560, rx: 205, ryT: 460, ryB: 400, rz: 170, shape: 'cone', tiers: 8, rag: 0.8, fork: 985, tw: 0.75, leader: -0.95, limbs: 0, bark: 'dark', leaf: 'pine', accent: ['frost', 0.32], needle: true, bunches: 0, open: false, snow: 0.95},
  shrubAutumn: {id: 'shrubAutumn', cy: 958, rx: 235, ryT: 120, ryB: 105, rz: 150, rag: 1.4, fork: 1066, tw: 0.4, stems: 5, bark: 'brown', leaf: 'rust', accent: ['autumn', 0.45], ls: 0.85, bunches: 0, open: false},
  shrubWinter: {id: 'shrubWinter', cy: 968, rx: 205, ryT: 100, ryB: 90, rz: 130, rag: 1.45, fork: 1066, tw: 0.38, stems: 5, bark: 'brown', leaf: 'frost', accent: ['wither', 0.45], foliage: 0.42, ls: 0.8, bunches: 0, open: false, snow: 0.92},
  shrubWinterDry: {id: 'shrubWinterDry', cy: 975, rx: 195, ryT: 95, ryB: 86, rz: 120, rag: 1.45, fork: 1066, tw: 0.35, stems: 4, bark: 'brown', leaf: 'wither', accent: ['frost', 0.35], foliage: 0.38, ls: 0.8, bunches: 0, open: false, snow: 0.86},
  pineTall: {id: 'pineTall', cy: 550, rx: 175, ryT: 470, ryB: 400, rz: 155, shape: 'cone', tiers: 10, rag: 0.85, fork: 990, tw: 0.72, leader: -0.96, limbs: 0, bark: 'dark', leaf: 'pine', needle: true, bunches: 0, open: false},
  frostPineTall: {id: 'frostPineTall', cy: 550, rx: 175, ryT: 470, ryB: 400, rz: 155, shape: 'cone', tiers: 10, rag: 0.85, fork: 990, tw: 0.72, leader: -0.96, limbs: 0, bark: 'dark', leaf: 'pine', accent: ['frost', 0.28], needle: true, bunches: 0, open: false, snow: 0.95},
  snowFir: {id: 'snowFir', cy: 545, rx: 228, ryT: 440, ryB: 345, rz: 180, shape: 'cone', tiers: 7, rag: 1.0, fork: 940, tw: 0.75, leader: -0.75, limbs: 1, bark: 'dark', leaf: 'deep', accent: ['frost', 0.3], needle: true, bunches: 0, open: false, snow: 0.9},
  christmasPine: {id: 'christmasPine', cy: 545, rx: 222, ryT: 465, ryB: 395, rz: 185, shape: 'cone', tiers: 9, rag: 0.82, fork: 992, tw: 0.78, leader: -0.96, limbs: 0, bark: 'dark', leaf: 'pine', accent: ['deep', 0.3], needle: true, bunches: 0, open: false, snow: 0.92, ornaments: true},
  heroHalloween: {id: 'heroHalloween', cx: 337, cy: 560, rx: 322, ryT: 300, ryB: 240, rz: 260, taper: 0.4, rag: 1.15, fork: 830, curve: -10, tw: 1.4, girth: 2.7, leader: 0.4, limbs: 4, bark: 'dark', leaf: 'rust', accent: ['crimson', 0.42], dens: 1.15, foliage: 0.56, bunches: 6, open: true},
  spookyBare: {id: 'spookyBare', cy: 545, rx: 270, ryT: 285, ryB: 240, taper: 0.26, rag: 1.25, fork: 855, tw: 0.9, bark: 'dark', leaf: 'wither', dens: 0.98, foliage: 0.05, bunches: 0, open: true},
};
export const SPECIES_IDS = Object.keys(SPECIES);
