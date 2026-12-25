import type { PartCategory, PartDef } from '../types';

export interface BrickColor {
  id: string;
  name: string;
  hex: string;
  group: 'Warm' | 'Cool' | 'Neutral';
}

export const COLORS: BrickColor[] = [
  { id: 'red', name: 'Bright Red', hex: '#E3000B', group: 'Warm' },
  { id: 'yellow', name: 'Bright Yellow', hex: '#FFD500', group: 'Warm' },
  { id: 'orange', name: 'Bright Orange', hex: '#FE8A18', group: 'Warm' },
  { id: 'lime', name: 'Lime Green', hex: '#A5CA18', group: 'Warm' },
  { id: 'green', name: 'Bright Green', hex: '#237841', group: 'Cool' },
  { id: 'azure', name: 'Medium Azure', hex: '#36AEBF', group: 'Cool' },
  { id: 'blue', name: 'Bright Blue', hex: '#0055BF', group: 'Cool' },
  { id: 'purple', name: 'Bright Purple', hex: '#7A2E8C', group: 'Cool' },
  { id: 'pink', name: 'Bright Pink', hex: '#E4ADC8', group: 'Warm' },
  { id: 'white', name: 'White', hex: '#F4F4F4', group: 'Neutral' },
  { id: 'lightgray', name: 'Light Gray', hex: '#A3A8AD', group: 'Neutral' },
  { id: 'darkgray', name: 'Dark Gray', hex: '#5C6166', group: 'Neutral' },
  { id: 'black', name: 'Black', hex: '#1B1B1B', group: 'Neutral' },
  { id: 'brown', name: 'Dark Brown', hex: '#5C2E18', group: 'Neutral' },
];

export const COLOR_MAP: Record<string, BrickColor> = Object.fromEntries(
  COLORS.map((c) => [c.id, c]),
);

export function colorHex(id: string): string {
  return COLOR_MAP[id]?.hex ?? '#888888';
}

const SAMPLE = 'Original BuildLego sample piece — not an official LEGO part.';

const ALL_COLORS = COLORS.map((c) => c.id);

function part(
  id: string,
  pieceName: string,
  category: PartCategory,
  shape: PartDef['shape'],
  w: number,
  d: number,
  h: number,
  studs: boolean,
  colors: string[] = ALL_COLORS,
  tags: string[] = [],
): PartDef {
  return {
    id,
    name:
      shape === 'minifig'
        ? pieceName
        : `${pieceName}${shape === 'round' ? '' : ` (${w}×${d})`} Sample Piece`,
    pieceName,
    category,
    shape,
    w,
    d,
    h,
    studs,
    colors,
    tags,
    sampleNote: SAMPLE,
  };
}

export const PART_CATEGORIES: PartCategory[] = [
  'Bricks',
  'Plates',
  'Slopes',
  'Tiles & Round',
  'Minifigures',
];

export const PART_DEFS: PartDef[] = [
  part('brick-1x1', 'Brick 1×1', 'Bricks', 'box', 1, 1, 1.2, true, ALL_COLORS, ['tiny', 'cube']),
  part('brick-1x2', 'Brick 1×2', 'Bricks', 'box', 1, 2, 1.2, true, ALL_COLORS, ['small', 'wall']),
  part('brick-1x4', 'Brick 1×4', 'Bricks', 'box', 1, 4, 1.2, true, ALL_COLORS, ['wall', 'beam']),
  part('brick-2x2', 'Brick 2×2', 'Bricks', 'box', 2, 2, 1.2, true, ALL_COLORS, ['corner', 'cube']),
  part('brick-2x4', 'Brick 2×4', 'Bricks', 'box', 2, 4, 1.2, true, ALL_COLORS, ['classic', 'wall']),
  part('brick-2x6', 'Brick 2×6', 'Bricks', 'box', 2, 6, 1.2, true, ALL_COLORS, ['long', 'wall']),

  part('plate-1x1', 'Plate 1×1', 'Plates', 'box', 1, 1, 0.4, true, ALL_COLORS, ['thin', 'tiny']),
  part('plate-1x2', 'Plate 1×2', 'Plates', 'box', 1, 2, 0.4, true, ALL_COLORS, ['thin', 'detail']),
  part('plate-1x4', 'Plate 1×4', 'Plates', 'box', 1, 4, 0.4, true, ALL_COLORS, ['thin', 'beam']),
  part('plate-2x2', 'Plate 2×2', 'Plates', 'box', 2, 2, 0.4, true, ALL_COLORS, ['thin', 'corner']),
  part('plate-2x4', 'Plate 2×4', 'Plates', 'box', 2, 4, 0.4, true, ALL_COLORS, ['thin', 'floor']),
  part('plate-4x4', 'Plate 4×4', 'Plates', 'box', 4, 4, 0.4, true, ALL_COLORS, ['thin', 'base']),
  part('plate-6x6', 'Plate 6×6', 'Plates', 'box', 6, 6, 0.4, true, ['green', 'blue', 'lightgray', 'white', 'darkgray', 'brown', 'yellow'], ['thin', 'baseplate']),

  part('slope-1x2', 'Slope 1×2', 'Slopes', 'slope', 1, 2, 1.2, false, ALL_COLORS, ['roof', 'angled']),
  part('slope-2x2', 'Slope 2×2', 'Slopes', 'slope', 2, 2, 1.2, false, ALL_COLORS, ['roof', 'angled']),
  part('slope-2x4', 'Slope 2×4', 'Slopes', 'slope', 2, 4, 1.2, false, ALL_COLORS, ['roof', 'angled']),

  part('tile-1x2', 'Tile 1×2', 'Tiles & Round', 'tile', 1, 2, 0.4, false, ALL_COLORS, ['smooth', 'finish']),
  part('tile-2x2', 'Tile 2×2', 'Tiles & Round', 'tile', 2, 2, 0.4, false, ALL_COLORS, ['smooth', 'finish']),
  part('round-1x1', 'Round Brick 1×1', 'Tiles & Round', 'round', 1, 1, 1.2, true, ALL_COLORS, ['cylinder', 'lamp']),
  part('round-2x2', 'Round Brick 2×2', 'Tiles & Round', 'round', 2, 2, 1.2, true, ALL_COLORS, ['cylinder', 'tower']),

  part('minifig', 'Sample Minifigure', 'Minifigures', 'minifig', 1, 1, 3.4, false, ALL_COLORS, ['character', 'figure']),
];

export const PART_MAP: Record<string, PartDef> = Object.fromEntries(
  PART_DEFS.map((p) => [p.id, p]),
);

export const MINIFIG_DEF: PartDef = {
  id: 'minifig',
  name: 'Minifigure',
  pieceName: 'Minifigure',
  category: 'Minifigures',
  shape: 'minifig',
  w: 1,
  d: 1,
  h: 3.4,
  studs: false,
  colors: ALL_COLORS,
  tags: ['character'],
  sampleNote: 'Original BuildLego sample figure — not an official LEGO minifigure.',
};

export const SHAPES: { id: string; label: string; match: (p: PartDef) => boolean }[] = [
  { id: 'all', label: 'All shapes', match: () => true },
  { id: 'brick', label: 'Standard brick', match: (p) => p.shape === 'box' && p.h > 1 },
  { id: 'plate', label: 'Thin plate', match: (p) => p.shape === 'box' && p.h <= 0.5 },
  { id: 'slope', label: 'Sloped', match: (p) => p.shape === 'slope' },
  { id: 'round', label: 'Round', match: (p) => p.shape === 'round' },
  { id: 'tile', label: 'Smooth tile', match: (p) => p.shape === 'tile' },
  { id: 'minifig', label: 'Minifigure', match: (p) => p.shape === 'minifig' },
];

export function rotatedFootprint(def: PartDef, rotation: number): { fw: number; fd: number } {
  return rotation % 180 === 0 ? { fw: def.w, fd: def.d } : { fw: def.d, fd: def.w };
}

export function nextRotation(rotation: number, direction = 1): 0 | 90 | 180 | 270 {
  const next = (rotation + direction * 90 + 360) % 360;
  return next as 0 | 90 | 180 | 270;
}
