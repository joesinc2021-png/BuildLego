export type Vec3 = [number, number, number];
export type Rotation = 0 | 90 | 180 | 270;

export type PageId =
  | 'blocks'
  | 'tutorials'
  | 'sets'
  | 'minifig-creator'
  | 'minifig-gallery'
  | 'my-builds';

export type PartCategory = 'Bricks' | 'Plates' | 'Slopes' | 'Tiles & Round' | 'Minifigures';
export type PartShape = 'box' | 'slope' | 'round' | 'tile' | 'minifig';

export interface PartDef {
  id: string;
  name: string;
  pieceName: string;
  category: PartCategory;
  shape: PartShape;
  /** width in studs (x axis) */
  w: number;
  /** depth in studs (z axis) */
  d: number;
  /** height in plate units (1 plate = 0.4, 1 brick = 1.2) */
  h: number;
  studs: boolean;
  colors: string[];
  tags: string[];
  sampleNote: string;
}

export interface PlacedPiece {
  id: string;
  defId: string;
  color: string;
  /** min-corner x in studs */
  x: number;
  /** base height in units (plate = 0.4) */
  y: number;
  /** min-corner z in studs */
  z: number;
  rotation: Rotation;
  /** embedded minifigure design for minifigure pieces */
  design?: MinifigDesign;
}

export type SkinToneId = 'yellow' | 'light' | 'medium' | 'tan' | 'brown' | 'dark';
export type Expression = 'smile' | 'grin' | 'wink' | 'surprised' | 'serious' | 'cool';
export type HairStyle = 'none' | 'short' | 'curly' | 'long' | 'cap' | 'helmet' | 'crown' | 'bun';
export type TorsoStyle = 'plain' | 'stripes' | 'overalls' | 'jacket' | 'star' | 'space' | 'tie';
export type Accessory = 'none' | 'sword' | 'wrench' | 'camera' | 'cape' | 'shield' | 'flower' | 'balloon';

export interface MinifigDesign {
  headColor: SkinToneId;
  expression: Expression;
  hairStyle: HairStyle;
  hairColor: string;
  torsoColor: string;
  torsoStyle: TorsoStyle;
  legColor: string;
  accessory: Accessory;
  accessoryColor: string;
  /** Data URL of an approved, locally processed portrait. Never leaves the browser. */
  portrait?: string | null;
}

export interface MinifigItem {
  id: string;
  name: string;
  design: MinifigDesign;
  createdAt: number;
  updatedAt: number;
}

export interface BuildItem {
  id: string;
  name: string;
  pieces: PlacedPiece[];
  createdAt: number;
  updatedAt: number;
  thumbnail?: string;
}

export interface SetStep {
  title: string;
  description: string;
  tip?: string;
  pieces: PlacedPiece[];
}

export interface LegoSet {
  id: string;
  name: string;
  number: string;
  tagline: string;
  description: string;
  difficulty: 'Starter' | 'Builder' | 'Advanced';
  age: string;
  accent: string;
  steps: SetStep[];
}

export interface Tutorial {
  id: string;
  title: string;
  subtitle: string;
  difficulty: 'Beginner' | 'Intermediate';
  minutes: number;
  accent: string;
  badge: string;
  steps: SetStep[];
}

export interface VideoChapter {
  time: number;
  label: string;
}

export interface VideoTutorial {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  src: string;
  posterAccent: string;
  chapters: VideoChapter[];
  takeaways: string[];
}
