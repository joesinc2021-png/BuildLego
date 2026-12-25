import type { BuildItem, MinifigDesign, MinifigItem, PlacedPiece, Rotation, Vec3 } from '../types';
import { PART_MAP, colorHex, nextRotation, rotatedFootprint } from '../data/catalog';

export const STORAGE_KEYS = {
  builds: 'buildlego:v1:builds',
  minifigs: 'buildlego:v1:minifigs',
  tutorials: 'buildlego:v1:tutorials',
} as const;

export function uid(prefix = 'id'): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
      return `${prefix}-${crypto.randomUUID()}`;
    }
  } catch {
    // fall through to timestamp id
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function makePiece(
  defId: string,
  color: string,
  x: number,
  y: number,
  z: number,
  rotation: Rotation = 0,
  design?: MinifigDesign,
): PlacedPiece {
  return {
    id: uid('piece'),
    defId,
    color,
    x,
    y,
    z,
    rotation,
    ...(design ? { design } : {}),
  };
}

/** Returns the world-space center for a placed piece (min-corner stored). */
export function pieceCenter(piece: PlacedPiece): Vec3 {
  const def = PART_MAP[piece.defId];
  if (!def) return [0, piece.y, 0];
  const { fw, fd } = rotatedFootprint(def, piece.rotation);
  return [piece.x + fw / 2, piece.y + def.h / 2, piece.z + fd / 2];
}

export function pieceFootprintLabel(piece: PlacedPiece): string {
  const def = PART_MAP[piece.defId];
  if (!def) return 'Piece';
  if (def.shape === 'minifig') return 'Minifigure';
  return def.pieceName;
}

export function clampGridXZ(x: number, z: number, w: number, d: number): [number, number] {
  const LIMIT = 11;
  return [
    Math.max(-LIMIT, Math.min(LIMIT - w + 1, x)),
    Math.max(-LIMIT, Math.min(LIMIT - d + 1, z)),
  ];
}

export interface PartPreviewSpec {
  defId: string;
  color: string;
}

export function cloneDesign(design: MinifigDesign): MinifigDesign {
  return { ...design };
}

export const DEFAULT_MINIFIG: MinifigDesign = {
  headColor: 'yellow',
  expression: 'smile',
  hairStyle: 'short',
  hairColor: 'brown',
  torsoColor: 'red',
  torsoStyle: 'star',
  legColor: 'blue',
  accessory: 'none',
  accessoryColor: 'darkgray',
  portrait: null,
};

export function designSwatch(design: MinifigDesign): string {
  return colorHex(design.torsoColor);
}

export function normalizeBuild(raw: Partial<BuildItem>): BuildItem {
  return {
    id: raw.id ?? uid('build'),
    name: raw.name ?? 'Untitled build',
    pieces: Array.isArray(raw.pieces) ? raw.pieces : [],
    createdAt: raw.createdAt ?? Date.now(),
    updatedAt: raw.updatedAt ?? Date.now(),
    thumbnail: raw.thumbnail,
  };
}

export function normalizeMinifig(raw: Partial<MinifigItem>): MinifigItem {
  return {
    id: raw.id ?? uid('minifig'),
    name: raw.name ?? 'Untitled minifigure',
    design: { ...DEFAULT_MINIFIG, ...(raw.design ?? {}) },
    createdAt: raw.createdAt ?? Date.now(),
    updatedAt: raw.updatedAt ?? Date.now(),
  };
}

export function formatDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

export { nextRotation };
