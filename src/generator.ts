export const PALETTE = {
  Red: '#FF3B2F', Orange: '#FF9501', Yellow: '#FFD60A', Lime: '#AEEA00',
  Green: '#01C853', Cyan: '#00C7FF', Blue: '#007AFF', Purple: '#AF52DE',
  Pink: '#FF2D96', White: '#FFFFFF', Black: '#000000',
} as const;

export const COLORS = Object.keys(PALETTE) as PaletteName[];
export type PaletteName = keyof typeof PALETTE;
export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Very Rare';
export type Cell = PaletteName | null;
export type Grid = Cell[][];

type HeadShape = 'square' | 'wide' | 'tall' | 'compact' | 'rounded-block' | 'offset' | 'layered' | 'split';
type Headwear = 'none' | 'cap' | 'helmet' | 'visor' | 'crown' | 'hood' | 'band' | 'antenna' | 'side-mounted' | 'top block';
type EyeConfiguration = 'single' | 'pair' | 'offset pair' | 'vertical pair' | 'horizontal pair' | 'asymmetric' | 'hidden' | 'multi-block';
type EyeStyle = 'square' | 'bar' | 'dot' | 'cross' | 'slit' | 'ring' | 'block cluster';
type Mouth = 'none' | 'line' | 'block' | 'open' | 'grin' | 'split' | 'offset' | 'geometric';
type Neck = 'none' | 'single block' | 'wide' | 'narrow' | 'double' | 'offset';
type BodyShape = 'wide' | 'narrow' | 'tall' | 'compact' | 'split' | 'layered' | 'offset' | 'heavy';
type Clothing = 'none' | 'jacket' | 'vest' | 'uniform' | 'coat' | 'tunic' | 'armor' | 'bib' | 'panel' | 'harness';
type ClothingStructure = 'center panel' | 'side panels' | 'horizontal band' | 'vertical band' | 'split blocks' | 'chest block' | 'layered blocks' | 'asymmetric blocks';
type Accessory = 'none' | 'badge' | 'button' | 'strap' | 'pocket' | 'emblem' | 'side piece' | 'chest piece' | 'shoulder piece' | 'floating block';
type Composition = 'centered' | 'left-heavy' | 'right-heavy' | 'top-heavy' | 'bottom-heavy' | 'symmetrical' | 'asymmetrical' | 'stacked' | 'offset';
type DetailPattern = 'none' | 'cheek mark' | 'brow tabs' | 'hem tabs' | 'side ticks' | 'corner studs' | 'chest pixels' | 'split accent' | 'foot blocks' | 'tiny sparks';

export interface DNA {
  seed: number; tokenId: number; rarity: Rarity; colorway: string;
  headShape: HeadShape; headwear: Headwear; eyeConfiguration: EyeConfiguration; eyeStyle: EyeStyle; mouth: Mouth;
  neck: Neck; bodyShape: BodyShape; clothing: Clothing; clothingStructure: ClothingStructure; accessory: Accessory; composition: Composition;
  detailPattern: DetailPattern;
  markVariant: number;
  primary: PaletteName; secondary: PaletteName; accent: PaletteName; neutral: PaletteName; detail: PaletteName; background: PaletteName;
  symmetry: number; density: number; complexity: number; name: string;
}

export interface Character { dna: DNA; grid: Grid; fingerprint: string; }

class Rng {
  value: number;
  constructor(seed: number) { this.value = seed >>> 0; }
  next() { this.value = (this.value * 1664525 + 1013904223) >>> 0; return this.value / 4294967296; }
  int(max: number) { return Math.floor(this.next() * max); }
  pick<T>(items: T[]) { return items[this.int(items.length)]; }
}

interface WeightedOption<T> { value: T; weight: number; minRarity?: Rarity; }
interface Colorway { name: string; weight: number; minRarity?: Rarity; background: PaletteName; primary: PaletteName; secondary: PaletteName; accent: PaletteName; neutral: PaletteName; detail: PaletteName; }

const rarityRank: Record<Rarity, number> = { Common: 0, Uncommon: 1, Rare: 2, 'Very Rare': 3 };
const names = ['Moss', 'Pip', 'Nova', 'Kite', 'Rook', 'Mica', 'Bram', 'Zest', 'Oona', 'Fenn'];
const colorways: Colorway[] = [
  { name: 'Arcade Primary', weight: 18, background: 'Green', primary: 'Cyan', secondary: 'Red', accent: 'White', neutral: 'White', detail: 'Black' },
  { name: 'Citrus Signal', weight: 15, background: 'Purple', primary: 'Lime', secondary: 'Orange', accent: 'White', neutral: 'White', detail: 'Black' },
  { name: 'Candy Circuit', weight: 14, background: 'Cyan', primary: 'Pink', secondary: 'Yellow', accent: 'White', neutral: 'White', detail: 'Black' },
  { name: 'Blue Flame', weight: 14, background: 'Yellow', primary: 'Blue', secondary: 'Orange', accent: 'White', neutral: 'White', detail: 'Black' },
  { name: 'Garden Pop', weight: 12, background: 'Pink', primary: 'Green', secondary: 'Blue', accent: 'Yellow', neutral: 'White', detail: 'Black' },
  { name: 'Metro Lime', weight: 10, background: 'Blue', primary: 'Lime', secondary: 'Pink', accent: 'White', neutral: 'White', detail: 'Black' },
  { name: 'Sunset Block', weight: 9, background: 'Lime', primary: 'Orange', secondary: 'Purple', accent: 'Cyan', neutral: 'White', detail: 'Black' },
  { name: 'Red Stage', weight: 3, minRarity: 'Rare', background: 'Red', primary: 'Cyan', secondary: 'Yellow', accent: 'White', neutral: 'White', detail: 'Black' },
  { name: 'White Room', weight: 2, minRarity: 'Rare', background: 'White', primary: 'Blue', secondary: 'Orange', accent: 'Pink', neutral: 'White', detail: 'Black' },
  { name: 'Ultra Split', weight: 1, minRarity: 'Very Rare', background: 'Orange', primary: 'Purple', secondary: 'Lime', accent: 'Cyan', neutral: 'White', detail: 'Black' },
];

function rarityFor(rng: Rng): Rarity {
  const roll = rng.next();
  return roll > 0.985 ? 'Very Rare' : roll > 0.91 ? 'Rare' : roll > 0.66 ? 'Uncommon' : 'Common';
}

function weightedPick<T>(rng: Rng, options: WeightedOption<T>[], rarity: Rarity) {
  const allowed = options.filter((option) => !option.minRarity || rarityRank[rarity] >= rarityRank[option.minRarity]);
  const total = allowed.reduce((sum, option) => sum + option.weight, 0);
  let roll = rng.next() * total;
  for (const option of allowed) { roll -= option.weight; if (roll <= 0) return option.value; }
  return allowed[allowed.length - 1].value;
}

function selectColorway(rng: Rng, rarity: Rarity) {
  return weightedPick(rng, colorways.map((value) => ({ value, weight: value.weight, minRarity: value.minRarity })), rarity);
}

export function hashSeed(seed: string | number) {
  const text = String(seed); let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) { hash ^= text.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return hash >>> 0;
}

function set(grid: Grid, x: number, y: number, color: PaletteName) {
  if (x >= 0 && x < 21 && y >= 0 && y < 21) grid[y][x] = color;
}
function rect(grid: Grid, x: number, y: number, width: number, height: number, color: PaletteName) {
  for (let row = y; row < y + height; row += 1) for (let col = x; col < x + width; col += 1) set(grid, col, row, color);
}
function mirror(grid: Grid, x: number, y: number, color: PaletteName, symmetry: number) {
  set(grid, x, y, color); if (symmetry > 0.36) set(grid, 20 - x, y, color);
}
function clamp(value: number, min: number, max: number) { return Math.max(min, Math.min(max, value)); }

function dimensionsForHead(headShape: HeadShape, composition: Composition) {
  const base: Record<HeadShape, { x: number; y: number; width: number; height: number }> = {
    square: { x: 5, y: 5, width: 11, height: 8 }, wide: { x: 4, y: 5, width: 13, height: 8 }, tall: { x: 5, y: 4, width: 11, height: 9 },
    compact: { x: 6, y: 6, width: 9, height: 7 }, 'rounded-block': { x: 5, y: 5, width: 11, height: 8 }, offset: { x: 6, y: 5, width: 10, height: 8 },
    layered: { x: 5, y: 5, width: 11, height: 8 }, split: { x: 4, y: 5, width: 13, height: 8 },
  };
  const shift = composition === 'left-heavy' ? -1 : composition === 'right-heavy' || composition === 'offset' ? 1 : 0;
  const vertical = composition === 'top-heavy' || composition === 'stacked' ? -1 : composition === 'bottom-heavy' ? 1 : 0;
  const selected = base[headShape];
  return { ...selected, x: clamp(selected.x + shift, 2, 8), y: clamp(selected.y + vertical, 3, 7) };
}

function dimensionsForBody(bodyShape: BodyShape, composition: Composition) {
  const base: Record<BodyShape, { x: number; y: number; width: number; height: number }> = {
    wide: { x: 4, y: 14, width: 13, height: 5 }, narrow: { x: 6, y: 14, width: 9, height: 5 }, tall: { x: 5, y: 13, width: 11, height: 7 }, compact: { x: 6, y: 15, width: 9, height: 4 },
    split: { x: 4, y: 14, width: 13, height: 5 }, layered: { x: 4, y: 14, width: 13, height: 6 }, offset: { x: 5, y: 14, width: 12, height: 5 }, heavy: { x: 3, y: 14, width: 15, height: 6 },
  };
  const shift = composition === 'left-heavy' ? -1 : composition === 'right-heavy' || composition === 'offset' ? 1 : 0;
  const selected = base[bodyShape];
  return { ...selected, x: clamp(selected.x + shift, 2, 8), y: clamp(selected.y + (composition === 'bottom-heavy' ? 1 : 0), 13, 16) };
}

function selectTraits(rng: Rng, rarity: Rarity) {
  const headShape = weightedPick<HeadShape>(rng, [
    { value: 'square', weight: 20 }, { value: 'wide', weight: 18 }, { value: 'tall', weight: 16 }, { value: 'compact', weight: 14 },
    { value: 'rounded-block', weight: 12, minRarity: 'Uncommon' }, { value: 'offset', weight: 7, minRarity: 'Rare' }, { value: 'layered', weight: 5, minRarity: 'Rare' }, { value: 'split', weight: 2, minRarity: 'Very Rare' },
  ], rarity);
  const composition = weightedPick<Composition>(rng, [
    { value: 'centered', weight: 24 }, { value: 'symmetrical', weight: 20 }, { value: 'stacked', weight: 12 }, { value: 'bottom-heavy', weight: 10 },
    { value: 'left-heavy', weight: 7, minRarity: 'Uncommon' }, { value: 'right-heavy', weight: 7, minRarity: 'Uncommon' }, { value: 'top-heavy', weight: 5, minRarity: 'Rare' }, { value: 'asymmetrical', weight: 4, minRarity: 'Rare' }, { value: 'offset', weight: 2, minRarity: 'Very Rare' },
  ], rarity);
  const compatibleHeadwear: WeightedOption<Headwear>[] = [
    { value: 'none', weight: 20 }, { value: 'cap', weight: 16 }, { value: 'band', weight: 14 }, { value: 'top block', weight: 12 }, { value: 'helmet', weight: 11 },
    { value: 'visor', weight: headShape === 'compact' ? 5 : 10, minRarity: 'Uncommon' }, { value: 'hood', weight: headShape === 'wide' ? 12 : 8, minRarity: 'Uncommon' },
    { value: 'crown', weight: headShape === 'compact' ? 2 : 6, minRarity: 'Rare' }, { value: 'antenna', weight: 3, minRarity: 'Rare' }, { value: 'side-mounted', weight: headShape === 'offset' ? 6 : 2, minRarity: 'Very Rare' },
  ];
  const headwear = weightedPick(rng, compatibleHeadwear, rarity);
  const eyeConfiguration = weightedPick<EyeConfiguration>(rng, [
    { value: 'pair', weight: 26 }, { value: 'horizontal pair', weight: 18 }, { value: 'single', weight: 10 }, { value: 'offset pair', weight: 9, minRarity: 'Uncommon' },
    { value: 'asymmetric', weight: composition === 'asymmetrical' ? 9 : 4, minRarity: 'Rare' }, { value: 'vertical pair', weight: headShape === 'tall' ? 8 : 2, minRarity: 'Rare' },
    { value: 'multi-block', weight: headShape === 'compact' ? 1 : 4, minRarity: 'Rare' }, { value: 'hidden', weight: headwear === 'visor' || headwear === 'helmet' ? 5 : 1, minRarity: 'Very Rare' },
  ], rarity);
  const mouth = eyeConfiguration === 'hidden' ? weightedPick<Mouth>(rng, [{ value: 'line', weight: 6 }, { value: 'open', weight: 4 }, { value: 'geometric', weight: 2, minRarity: 'Rare' }], rarity) : weightedPick<Mouth>(rng, [
    { value: 'line', weight: 18 }, { value: 'block', weight: 14 }, { value: 'none', weight: 8 }, { value: 'open', weight: 8 }, { value: 'grin', weight: 7, minRarity: 'Uncommon' },
    { value: 'offset', weight: 4, minRarity: 'Rare' }, { value: 'split', weight: 3, minRarity: 'Rare' }, { value: 'geometric', weight: 2, minRarity: 'Very Rare' },
  ], rarity);
  return {
    headShape, composition, headwear, eyeConfiguration,
    eyeStyle: weightedPick<EyeStyle>(rng, [
      { value: 'square', weight: 22 }, { value: 'dot', weight: 18 }, { value: 'bar', weight: 16 }, { value: 'slit', weight: 11 },
      { value: 'cross', weight: 6, minRarity: 'Uncommon' }, { value: 'ring', weight: 4, minRarity: 'Rare' }, { value: 'block cluster', weight: 3, minRarity: 'Rare' },
    ], rarity),
    mouth,
    neck: weightedPick<Neck>(rng, [{ value: 'single block', weight: 18 }, { value: 'wide', weight: 14 }, { value: 'narrow', weight: 12 }, { value: 'none', weight: 8 }, { value: 'double', weight: 4, minRarity: 'Rare' }, { value: 'offset', weight: 3, minRarity: 'Rare' }], rarity),
    bodyShape: weightedPick<BodyShape>(rng, [{ value: 'wide', weight: 18 }, { value: 'narrow', weight: 14 }, { value: 'compact', weight: 14 }, { value: 'tall', weight: 12 }, { value: 'heavy', weight: 10, minRarity: 'Uncommon' }, { value: 'split', weight: 6, minRarity: 'Rare' }, { value: 'layered', weight: 5, minRarity: 'Rare' }, { value: 'offset', weight: 3, minRarity: 'Very Rare' }], rarity),
    clothing: weightedPick<Clothing>(rng, [{ value: 'jacket', weight: 16 }, { value: 'tunic', weight: 15 }, { value: 'vest', weight: 13 }, { value: 'uniform', weight: 12 }, { value: 'panel', weight: 10 }, { value: 'none', weight: 7 }, { value: 'coat', weight: 6, minRarity: 'Uncommon' }, { value: 'bib', weight: 5, minRarity: 'Uncommon' }, { value: 'harness', weight: 4, minRarity: 'Rare' }, { value: 'armor', weight: 3, minRarity: 'Rare' }], rarity),
    clothingStructure: weightedPick<ClothingStructure>(rng, [{ value: 'center panel', weight: 17 }, { value: 'horizontal band', weight: 15 }, { value: 'vertical band', weight: 13 }, { value: 'side panels', weight: 12 }, { value: 'chest block', weight: 10 }, { value: 'split blocks', weight: 6, minRarity: 'Uncommon' }, { value: 'layered blocks', weight: 5, minRarity: 'Rare' }, { value: 'asymmetric blocks', weight: 3, minRarity: 'Rare' }], rarity),
    accessory: weightedPick<Accessory>(rng, [{ value: 'none', weight: 22 }, { value: 'badge', weight: 13 }, { value: 'button', weight: 12 }, { value: 'pocket', weight: 10 }, { value: 'strap', weight: 8 }, { value: 'emblem', weight: 7, minRarity: 'Uncommon' }, { value: 'chest piece', weight: 5, minRarity: 'Uncommon' }, { value: 'side piece', weight: 4, minRarity: 'Rare' }, { value: 'shoulder piece', weight: 3, minRarity: 'Rare' }, { value: 'floating block', weight: 1, minRarity: 'Very Rare' }], rarity),
    detailPattern: weightedPick<DetailPattern>(rng, [{ value: 'none', weight: 10 }, { value: 'cheek mark', weight: 10 }, { value: 'brow tabs', weight: 9 }, { value: 'hem tabs', weight: 9 }, { value: 'side ticks', weight: 8 }, { value: 'corner studs', weight: 7 }, { value: 'chest pixels', weight: 7 }, { value: 'split accent', weight: 5, minRarity: 'Uncommon' }, { value: 'foot blocks', weight: 5, minRarity: 'Uncommon' }, { value: 'tiny sparks', weight: 2, minRarity: 'Rare' }], rarity),
  };
}

function drawHead(grid: Grid, dna: DNA, head: { x: number; y: number; width: number; height: number }) {
  if (dna.headShape === 'layered') rect(grid, head.x - 2, head.y + 1, head.width + 2, head.height, dna.secondary);
  rect(grid, head.x - 1, head.y + 1, head.width + 2, head.height - 2, dna.detail);
  rect(grid, head.x, head.y, head.width, head.height, dna.primary);
  if (dna.headShape === 'rounded-block') { set(grid, head.x, head.y, dna.background); set(grid, head.x + head.width - 1, head.y, dna.background); set(grid, head.x, head.y + head.height - 1, dna.background); set(grid, head.x + head.width - 1, head.y + head.height - 1, dna.background); }
  if (dna.headShape === 'split') rect(grid, head.x + Math.floor(head.width / 2), head.y, Math.ceil(head.width / 2), head.height, dna.secondary);
  if (dna.headShape === 'offset') rect(grid, head.x - 1, head.y + 2, 1, head.height - 3, dna.secondary);
}

function drawHeadwear(grid: Grid, dna: DNA, head: { x: number; y: number; width: number; height: number }) {
  const { x, y, width } = head;
  if (dna.headwear === 'cap') { rect(grid, x - 1, y - 2, width + 2, 2, dna.secondary); rect(grid, x + width - 2, y, 4, 1, dna.secondary); }
  if (dna.headwear === 'helmet') { rect(grid, x - 1, y - 1, width + 2, 2, dna.secondary); rect(grid, x + 1, y - 3, width - 2, 2, dna.secondary); }
  if (dna.headwear === 'visor') { rect(grid, x - 1, y + 1, width + 2, 2, dna.detail); rect(grid, x + 2, y + 1, width - 4, 1, dna.accent); }
  if (dna.headwear === 'crown') { rect(grid, x, y - 2, width, 2, dna.secondary); rect(grid, x + 1, y - 4, 2, 2, dna.accent); rect(grid, x + width - 3, y - 4, 2, 2, dna.accent); }
  if (dna.headwear === 'hood') { rect(grid, x - 2, y - 1, width + 4, 3, dna.secondary); rect(grid, x - 1, y + 1, 2, 5, dna.secondary); rect(grid, x + width - 1, y + 1, 2, 5, dna.secondary); }
  if (dna.headwear === 'band') rect(grid, x - 1, y + 1, width + 2, 2, dna.secondary);
  if (dna.headwear === 'antenna') { rect(grid, x + Math.floor(width / 2), y - 4, 1, 4, dna.detail); set(grid, x + Math.floor(width / 2), y - 5, dna.accent); }
  if (dna.headwear === 'side-mounted') { rect(grid, x - 3, y + 2, 3, 3, dna.secondary); rect(grid, x + width, y + 2, 2, 2, dna.accent); }
  if (dna.headwear === 'top block') rect(grid, x + 2, y - 3, width - 4, 3, dna.secondary);
}

function drawEyeStyle(grid: Grid, x: number, y: number, dna: DNA) {
  if (dna.eyeStyle === 'dot') set(grid, x, y, dna.detail);
  if (dna.eyeStyle === 'square') rect(grid, x, y, 2, 2, dna.detail);
  if (dna.eyeStyle === 'bar') rect(grid, x, y, 2, 1, dna.detail);
  if (dna.eyeStyle === 'slit') rect(grid, x, y, 3, 1, dna.detail);
  if (dna.eyeStyle === 'cross') { set(grid, x, y, dna.detail); set(grid, x + 1, y, dna.detail); set(grid, x, y + 1, dna.detail); set(grid, x - 1, y, dna.detail); }
  if (dna.eyeStyle === 'ring') { rect(grid, x, y, 3, 3, dna.detail); set(grid, x + 1, y + 1, dna.neutral); }
  if (dna.eyeStyle === 'block cluster') { rect(grid, x, y, 2, 1, dna.detail); rect(grid, x + 1, y + 1, 2, 1, dna.detail); }
}

function drawFace(grid: Grid, dna: DNA, head: { x: number; y: number; width: number; height: number }) {
  const eyeY = clamp(head.y + Math.floor(head.height / 2) - 1, head.y + 2, head.y + head.height - 3);
  const left = head.x + 2; const right = head.x + head.width - 4; const center = head.x + Math.floor(head.width / 2);
  if (dna.eyeConfiguration !== 'hidden') {
    if (dna.eyeConfiguration === 'single') drawEyeStyle(grid, center, eyeY, dna);
    if (dna.eyeConfiguration === 'pair' || dna.eyeConfiguration === 'horizontal pair') { drawEyeStyle(grid, left, eyeY, dna); drawEyeStyle(grid, right, eyeY, dna); }
    if (dna.eyeConfiguration === 'offset pair') { drawEyeStyle(grid, left, eyeY + 1, dna); drawEyeStyle(grid, right, eyeY, dna); }
    if (dna.eyeConfiguration === 'vertical pair') { drawEyeStyle(grid, center - 1, eyeY - 1, dna); drawEyeStyle(grid, center - 1, eyeY + 2, dna); }
    if (dna.eyeConfiguration === 'asymmetric') { drawEyeStyle(grid, left, eyeY, dna); rect(grid, right, eyeY + 1, 3, 1, dna.detail); }
    if (dna.eyeConfiguration === 'multi-block') { drawEyeStyle(grid, left, eyeY, dna); drawEyeStyle(grid, center, eyeY + 1, dna); drawEyeStyle(grid, right, eyeY, dna); }
  } else {
    rect(grid, head.x + 2, eyeY, head.width - 4, 2, dna.detail);
  }
  if (dna.eyeStyle !== 'ring' && dna.eyeConfiguration !== 'hidden') mirror(grid, left + 1, eyeY, dna.neutral, dna.symmetry);
  const mouthY = clamp(head.y + head.height - 2, head.y + 4, head.y + head.height - 1);
  const mouthX = dna.mouth === 'offset' ? center + 1 : center - 1;
  if (dna.mouth === 'line') rect(grid, mouthX, mouthY, 3, 1, dna.detail);
  if (dna.mouth === 'block') rect(grid, mouthX, mouthY, 2, 1, dna.detail);
  if (dna.mouth === 'open') rect(grid, mouthX, mouthY - 1, 3, 2, dna.detail);
  if (dna.mouth === 'grin') { rect(grid, mouthX - 1, mouthY, 4, 1, dna.detail); set(grid, mouthX, mouthY - 1, dna.neutral); }
  if (dna.mouth === 'split') { set(grid, mouthX - 1, mouthY, dna.detail); set(grid, mouthX + 2, mouthY, dna.detail); }
  if (dna.mouth === 'offset') rect(grid, mouthX, mouthY, 2, 1, dna.accent);
  if (dna.mouth === 'geometric') { rect(grid, mouthX, mouthY - 1, 2, 2, dna.detail); set(grid, mouthX + 2, mouthY, dna.accent); }
}

function drawNeck(grid: Grid, dna: DNA, body: { x: number; y: number; width: number; height: number }) {
  const center = body.x + Math.floor(body.width / 2);
  if (dna.neck === 'single block') rect(grid, center - 1, body.y - 1, 2, 2, dna.detail);
  if (dna.neck === 'wide') rect(grid, center - 2, body.y - 1, 4, 2, dna.detail);
  if (dna.neck === 'narrow') rect(grid, center, body.y - 1, 1, 2, dna.detail);
  if (dna.neck === 'double') { rect(grid, center - 2, body.y - 1, 1, 2, dna.detail); rect(grid, center + 1, body.y - 1, 1, 2, dna.detail); }
  if (dna.neck === 'offset') rect(grid, center, body.y - 1, 2, 2, dna.detail);
}

function drawBody(grid: Grid, dna: DNA, body: { x: number; y: number; width: number; height: number }) {
  rect(grid, body.x - 1, body.y, body.width + 2, body.height, dna.detail);
  rect(grid, body.x, body.y, body.width, body.height, dna.secondary);
  if (dna.bodyShape === 'split') rect(grid, body.x + Math.floor(body.width / 2), body.y, Math.ceil(body.width / 2), body.height, dna.primary);
  if (dna.bodyShape === 'layered') rect(grid, body.x + 1, body.y + body.height - 2, body.width - 2, 2, dna.primary);
  if (dna.bodyShape === 'offset') rect(grid, body.x - 1, body.y + 1, 2, body.height - 1, dna.primary);
  rect(grid, body.x + 2, Math.min(20, body.y + body.height), Math.max(2, body.width - 4), 2, dna.detail);
}

function drawClothing(grid: Grid, dna: DNA, body: { x: number; y: number; width: number; height: number }) {
  const mid = body.x + Math.floor(body.width / 2);
  if (dna.clothing === 'none') return;
  if (dna.clothingStructure === 'center panel') rect(grid, mid - 2, body.y + 1, 4, body.height, dna.neutral);
  if (dna.clothingStructure === 'side panels') { rect(grid, body.x, body.y + 1, 2, body.height - 1, dna.primary); rect(grid, body.x + body.width - 2, body.y + 1, 2, body.height - 1, dna.primary); }
  if (dna.clothingStructure === 'horizontal band') rect(grid, body.x, body.y + 1, body.width, 2, dna.accent);
  if (dna.clothingStructure === 'vertical band') rect(grid, mid - 1, body.y, 2, body.height, dna.accent);
  if (dna.clothingStructure === 'split blocks') { rect(grid, body.x + 1, body.y + 1, 4, 2, dna.accent); rect(grid, body.x + body.width - 5, body.y + 2, 4, 2, dna.neutral); }
  if (dna.clothingStructure === 'chest block') rect(grid, mid - 2, body.y + 2, 4, 3, dna.accent);
  if (dna.clothingStructure === 'layered blocks') { rect(grid, body.x + 2, body.y + 1, body.width - 4, 2, dna.primary); rect(grid, body.x + 4, body.y + 3, body.width - 8, 2, dna.accent); }
  if (dna.clothingStructure === 'asymmetric blocks') { rect(grid, body.x + 1, body.y + 1, 5, 3, dna.accent); rect(grid, body.x + body.width - 4, body.y + 3, 3, 2, dna.neutral); }
  if (dna.clothing === 'harness') { rect(grid, body.x + 2, body.y, 2, body.height, dna.detail); rect(grid, body.x + body.width - 4, body.y, 2, body.height, dna.detail); }
  if (dna.clothing === 'armor') rect(grid, body.x + 1, body.y + 1, body.width - 2, 1, dna.neutral);
}

function drawAccessory(grid: Grid, dna: DNA, body: { x: number; y: number; width: number; height: number }) {
  const right = body.x + body.width - 3; const mid = body.x + Math.floor(body.width / 2);
  if (dna.accessory === 'badge') rect(grid, right, body.y + 2, 2, 2, dna.accent);
  if (dna.accessory === 'button') { set(grid, mid, body.y + 2, dna.detail); set(grid, mid, body.y + 4, dna.detail); }
  if (dna.accessory === 'strap') rect(grid, body.x + 2, body.y, 2, body.height, dna.detail);
  if (dna.accessory === 'pocket') rect(grid, right - 1, body.y + 3, 3, 2, dna.neutral);
  if (dna.accessory === 'emblem') { rect(grid, mid - 1, body.y + 2, 3, 2, dna.accent); set(grid, mid, body.y + 3, dna.neutral); }
  if (dna.accessory === 'side piece') rect(grid, body.x - 2, body.y + 1, 2, 3, dna.accent);
  if (dna.accessory === 'chest piece') rect(grid, mid - 2, body.y + 1, 4, 3, dna.detail);
  if (dna.accessory === 'shoulder piece') { rect(grid, body.x - 1, body.y, 3, 2, dna.accent); rect(grid, body.x + body.width - 2, body.y, 3, 2, dna.accent); }
  if (dna.accessory === 'floating block') { rect(grid, 2, 8, 2, 2, dna.accent); rect(grid, 17, 10, 2, 2, dna.neutral); }
}

function drawDetailPattern(grid: Grid, dna: DNA, head: { x: number; y: number; width: number; height: number }, body: { x: number; y: number; width: number; height: number }) {
  const center = body.x + Math.floor(body.width / 2);
  const markX = body.x + 1 + (dna.markVariant % Math.max(1, body.width - 2));
  const markY = body.y + 1 + (Math.floor(dna.markVariant / 11) % Math.max(1, body.height - 2));
  const secondX = body.x + 1 + (Math.floor(dna.markVariant / 17) % Math.max(1, body.width - 2));
  const secondY = body.y + 1 + (Math.floor(dna.markVariant / 37) % Math.max(1, body.height - 2));
  set(grid, markX, markY, dna.markVariant % 2 === 0 ? dna.accent : dna.neutral);
  if (dna.markVariant > 31) set(grid, secondX, secondY, dna.markVariant % 3 === 0 ? dna.detail : dna.accent);
  if (dna.detailPattern === 'cheek mark') { set(grid, head.x + 2, head.y + head.height - 3, dna.accent); set(grid, head.x + head.width - 3, head.y + head.height - 3, dna.accent); }
  if (dna.detailPattern === 'brow tabs') { set(grid, head.x + 2, head.y + 2, dna.detail); set(grid, head.x + head.width - 3, head.y + 2, dna.detail); }
  if (dna.detailPattern === 'hem tabs') { set(grid, body.x + 2, body.y + body.height - 1, dna.accent); set(grid, body.x + body.width - 3, body.y + body.height - 1, dna.accent); }
  if (dna.detailPattern === 'side ticks') { set(grid, body.x - 1, body.y + 2, dna.neutral); set(grid, body.x + body.width, body.y + 3, dna.neutral); }
  if (dna.detailPattern === 'corner studs') { set(grid, body.x + 1, body.y + 1, dna.neutral); set(grid, body.x + body.width - 2, body.y + 1, dna.neutral); }
  if (dna.detailPattern === 'chest pixels') { set(grid, center - 1, body.y + 2, dna.detail); set(grid, center + 1, body.y + 3, dna.detail); }
  if (dna.detailPattern === 'split accent') { rect(grid, center - 3, body.y + 1, 2, 2, dna.accent); rect(grid, center + 2, body.y + 2, 2, 2, dna.neutral); }
  if (dna.detailPattern === 'foot blocks') { set(grid, body.x + 1, 20, dna.accent); set(grid, body.x + body.width - 2, 20, dna.accent); }
  if (dna.detailPattern === 'tiny sparks') { set(grid, 3, 4, dna.accent); set(grid, 17, 5, dna.neutral); set(grid, 4, 16, dna.accent); }
}

export function generateCharacter(masterSeed: string | number, tokenId: number): Character {
  const rng = new Rng(hashSeed(`${masterSeed}:${tokenId}`));
  const rarity = rarityFor(rng);
  const colorway = selectColorway(rng, rarity);
  const traits = selectTraits(rng, rarity);
  const complexity = rarityRank[rarity] + (traits.accessory !== 'none' ? 1 : 0) + (traits.headwear !== 'none' ? 1 : 0);
  const dna: DNA = {
    seed: hashSeed(`${masterSeed}:${tokenId}`), tokenId, rarity, colorway: colorway.name, ...traits,
    markVariant: rng.int(256),
    primary: colorway.primary, secondary: colorway.secondary, accent: colorway.accent, neutral: colorway.neutral, detail: colorway.detail, background: colorway.background,
    symmetry: traits.composition === 'symmetrical' ? 1 : rng.next(), density: 0.45 + rng.next() * 0.45, complexity, name: `${rng.pick(names)} #${String(tokenId).padStart(4, '0')}`,
  };
  const grid: Grid = Array.from({ length: 21 }, () => Array<Cell>(21).fill(null));
  rect(grid, 0, 0, 21, 21, dna.background);
  const head = dimensionsForHead(dna.headShape, dna.composition);
  const body = dimensionsForBody(dna.bodyShape, dna.composition);
  drawBody(grid, dna, body);
  drawClothing(grid, dna, body);
  drawAccessory(grid, dna, body);
  drawNeck(grid, dna, body);
  drawHead(grid, dna, head);
  drawHeadwear(grid, dna, head);
  drawFace(grid, dna, head);
  drawDetailPattern(grid, dna, head, body);
  if (dna.complexity > 3 && dna.density > 0.74) { mirror(grid, head.x + 1, head.y + head.height - 2, dna.accent, dna.symmetry); }
  const fingerprint = grid.flat().map((cell) => cell ? cell[0] : '_').join('');
  return { dna, grid, fingerprint };
}

export function renderCharacter(character: Character, size = 1024): HTMLCanvasElement {
  const canvas = document.createElement('canvas'); canvas.width = size; canvas.height = size;
  const context = canvas.getContext('2d'); if (!context) throw new Error('Canvas unavailable');
  context.imageSmoothingEnabled = false;
  character.grid.forEach((row, y) => row.forEach((color, x) => {
    if (color) {
      const left = Math.floor((x * size) / 21);
      const top = Math.floor((y * size) / 21);
      const right = Math.floor(((x + 1) * size) / 21);
      const bottom = Math.floor(((y + 1) * size) / 21);
      context.fillStyle = PALETTE[color];
      context.fillRect(left, top, right - left, bottom - top);
    }
  }));
  return canvas;
}

export function getTraitAttributes(character: Character): Array<{ trait_type: string; value: string | number }> {
  const { dna } = character;
  const attributes: Array<[string, string | number]> = [
    ['Rarity', dna.rarity], ['Colorway', dna.colorway], ['Head Shape', dna.headShape], ['Headwear', dna.headwear],
    ['Eye Configuration', dna.eyeConfiguration], ['Eye Style', dna.eyeStyle], ['Mouth', dna.mouth], ['Neck', dna.neck],
    ['Body Shape', dna.bodyShape], ['Clothing', dna.clothing], ['Clothing Structure', dna.clothingStructure], ['Accessory', dna.accessory],
    ['Composition', dna.composition], ['Detail Pattern', dna.detailPattern], ['Mark Variant', dna.markVariant], ['Primary', dna.primary], ['Secondary', dna.secondary], ['Accent', dna.accent], ['Background', dna.background],
  ];
  return attributes.map(([trait_type, value]) => ({ trait_type, value }));
}

export function toMetadata(character: Character) {
  const { dna } = character;
  return { tokenID: dna.tokenId, name: dna.name, description: 'An original 21x21 character generated by Pixel Foundry.', file_name: `${dna.tokenId}.png`, external_url: 'https://pixel-foundry.local', attributes: getTraitAttributes(character) };
}
