import type { LegoSet, MinifigDesign, PlacedPiece, Rotation, SetStep } from '../types';

let counter = 0;

function piece(
  defId: string,
  color: string,
  x: number,
  y: number,
  z: number,
  rotation: Rotation = 0,
  design?: MinifigDesign,
): PlacedPiece {
  counter += 1;
  return {
    id: `setp-${counter}`,
    defId,
    color,
    x,
    y,
    z,
    rotation,
    ...(design ? { design } : {}),
  };
}

function step(
  title: string,
  description: string,
  pieces: PlacedPiece[],
  tip?: string,
): SetStep {
  return { title, description, pieces, tip };
}

const racerDriver: MinifigDesign = {
  headColor: 'yellow',
  expression: 'cool',
  hairStyle: 'cap',
  hairColor: 'red',
  torsoColor: 'blue',
  torsoStyle: 'star',
  legColor: 'darkgray',
  accessory: 'none',
  accessoryColor: 'darkgray',
  portrait: null,
};

const explorer: MinifigDesign = {
  headColor: 'medium',
  expression: 'smile',
  hairStyle: 'helmet',
  hairColor: 'white',
  torsoColor: 'orange',
  torsoStyle: 'space',
  legColor: 'lightgray',
  accessory: 'none',
  accessoryColor: 'white',
  portrait: null,
};

export const LEGO_SETS: LegoSet[] = [
  {
    id: 'sunny-cottage',
    name: 'Sunny Cottage',
    number: 'BL-1001',
    tagline: 'A cozy brick home with a garden',
    description:
      'Lay a garden base, raise four walls, snap on a colorful roof, and finish with a door, window and potted plant.',
    difficulty: 'Starter',
    age: '6+',
    accent: '#E3000B',
    steps: [
      step(
        'Lay the garden base',
        'Start with a green 6×6 base plate centered in the workspace. Everything else snaps on top of it.',
        [piece('plate-6x6', 'green', -3, 0, -3)],
        'Use the grid to keep the base centered.',
      ),
      step(
        'Raise the first wall row',
        'Build the outer walls with white bricks. Two long bricks form the back, one on each side, and two short bricks frame the doorway at the front.',
        [
          piece('brick-1x4', 'white', -3, 0.4, -3, 90),
          piece('brick-1x2', 'white', 1, 0.4, -3, 90),
          piece('brick-1x4', 'white', -3, 0.4, -2, 0),
          piece('brick-1x4', 'white', 2, 0.4, -2, 0),
          piece('brick-1x2', 'white', -3, 0.4, 2, 90),
          piece('brick-1x2', 'white', 1, 0.4, 2, 90),
        ],
        'Rotated bricks swap their width and depth.',
      ),
      step(
        'Add the upper walls and window opening',
        'Stack a second row of white bricks. Leave a gap in the back wall for the window and keep the front doorway open.',
        [
          piece('brick-1x2', 'white', -3, 1.6, -3, 90),
          piece('brick-1x2', 'white', 1, 1.6, -3, 90),
          piece('brick-1x4', 'white', -3, 1.6, -2, 0),
          piece('brick-1x4', 'white', 2, 1.6, -2, 0),
          piece('brick-1x2', 'white', -3, 1.6, 2, 90),
          piece('brick-1x2', 'white', 1, 1.6, 2, 90),
        ],
      ),
      step(
        'Snap on the bright red roof',
        'Four sloped red bricks form a pitched roof. Wide slopes go at the back, short slopes finish the sides.',
        [
          piece('slope-2x4', 'red', -3, 2.8, -3, 90),
          piece('slope-2x2', 'red', 1, 2.8, -3, 90),
          piece('slope-2x4', 'red', -3, 2.8, -1, 90),
          piece('slope-2x2', 'red', 1, 2.8, -1, 90),
        ],
        'Rotate slopes with Q and E to point them the right way.',
      ),
      step(
        'Finish with door, window and garden details',
        'Add a brown door panel, a blue window pane, a yellow chimney cap, and a two-piece potted plant beside the base.',
        [
          piece('tile-1x2', 'brown', -1, 0.4, 2, 90),
          piece('plate-1x2', 'azure', -1, 1.6, -3, 90),
          piece('round-1x1', 'yellow', 2, 4.0, -2),
          piece('round-1x1', 'brown', -4, 0, 3),
          piece('round-1x1', 'green', -4, 1.2, 3),
        ],
      ),
    ],
  },
  {
    id: 'turbo-racer',
    name: 'Turbo Racer',
    number: 'BL-1002',
    tagline: 'A pocket-sized speed machine',
    description:
      'Build a low chassis, mount chunky wheels, add a spoiler and lights, then drop in the driver.',
    difficulty: 'Starter',
    age: '6+',
    accent: '#0055BF',
    steps: [
      step(
        'Build the low chassis',
        'Two dark gray 4×4 plates form an eight-stud-long chassis.',
        [
          piece('plate-4x4', 'darkgray', -2, 0, -4),
          piece('plate-4x4', 'darkgray', -2, 0, 0),
        ],
      ),
      step(
        'Mount the four wheels',
        'Place a black round brick at each corner of the chassis to create chunky wheels.',
        [
          piece('round-1x1', 'black', -2, 0, -4),
          piece('round-1x1', 'black', 2, 0, -4),
          piece('round-1x1', 'black', -2, 0, 2),
          piece('round-1x1', 'black', 2, 0, 2),
        ],
      ),
      step(
        'Add the red bodywork',
        'A long 2×4 brick and a 2×2 brick form the main body down the center.',
        [
          piece('brick-2x4', 'red', -1, 0.4, -3),
          piece('brick-2x2', 'red', -1, 0.4, 1),
        ],
      ),
      step(
        'Add the canopy and hood tile',
        'Top the body with a yellow canopy plate and a smooth blue tile on the hood.',
        [
          piece('plate-2x2', 'yellow', -1, 1.6, -2),
          piece('tile-2x2', 'azure', -1, 1.6, 1),
        ],
      ),
      step(
        'Fit the spoiler and headlights',
        'The blue spoiler sits across the rear. Two yellow round bricks become headlights up front.',
        [
          piece('brick-1x4', 'blue', -2, 1.6, -3, 90),
          piece('round-1x1', 'yellow', -2, 0.4, 2),
          piece('round-1x1', 'yellow', 1, 0.4, 2),
        ],
      ),
      step(
        'Drop in the driver',
        'Place the included sample minifigure in the cockpit. Switch to the editor if you want to customize it.',
        [piece('minifig', 'yellow', -1, 1.6, -1, 0, racerDriver)],
      ),
    ],
  },
  {
    id: 'space-explorer',
    name: 'Space Explorer',
    number: 'BL-1003',
    tagline: 'A tall rocket ready for liftoff',
    description:
      'Stack round bricks into a rocket core, add boosters, and finish with bright beacon lights.',
    difficulty: 'Builder',
    age: '7+',
    accent: '#237841',
    steps: [
      step(
        'Prepare the launch pad',
        'A light gray 4×4 plate is the launch pad for the rocket.',
        [piece('plate-4x4', 'lightgray', -2, 0, -2)],
      ),
      step(
        'Add four landing legs',
        'Dark gray round bricks at each corner become sturdy landing legs.',
        [
          piece('round-1x1', 'darkgray', -2, 0, -2),
          piece('round-1x1', 'darkgray', 1, 0, -2),
          piece('round-1x1', 'darkgray', -2, 0, 1),
          piece('round-1x1', 'darkgray', 1, 0, 1),
        ],
      ),
      step(
        'Stack the white rocket core',
        'Two white round 2×2 bricks stack on the center of the pad.',
        [
          piece('round-2x2', 'white', -1, 0.4, -1),
          piece('round-2x2', 'white', -1, 1.6, -1),
        ],
      ),
      step(
        'Add the colored upper stages',
        'An azure round brick creates a bright band, topped by one final white stage.',
        [
          piece('round-2x2', 'azure', -1, 2.8, -1),
          piece('round-2x2', 'white', -1, 4.0, -1),
        ],
      ),
      step(
        'Attach side boosters and beacons',
        'Two blue 1×2 bricks flank the core as boosters, each topped with a yellow beacon.',
        [
          piece('brick-1x2', 'blue', -2, 0.4, -1),
          piece('brick-1x2', 'blue', 1, 0.4, -1),
          piece('round-1x1', 'yellow', -2, 1.6, -1),
          piece('round-1x1', 'yellow', 1, 1.6, -1),
        ],
        'Boosters sit on the launch pad beside the core.',
      ),
      step(
        'Seat the flight crew',
        'Place the explorer sample minifigure beside the rocket to complete the scene.',
        [piece('minifig', 'yellow', 2, 0, 2, 0, explorer)],
      ),
    ],
  },
  {
    id: 'pocket-bot',
    name: 'Pocket Bot',
    number: 'BL-1004',
    tagline: 'A friendly brick robot with springy antennae',
    description:
      'A compact robot build: base, feet, a wide azure body, red arms, a yellow head and bright eyes.',
    difficulty: 'Starter',
    age: '5+',
    accent: '#FFD500',
    steps: [
      step(
        'Place the robot base',
        'Start with a light gray 4×4 plate.',
        [piece('plate-4x4', 'lightgray', -2, 0, -2)],
      ),
      step(
        'Snap on the feet',
        'Two dark gray 1×2 bricks form the feet along the sides.',
        [
          piece('brick-1x2', 'darkgray', -2, 0.4, -1),
          piece('brick-1x2', 'darkgray', 1, 0.4, -1),
        ],
      ),
      step(
        'Build the body block',
        'A 2×4 azure brick lays across the feet to become the robot body.',
        [piece('brick-2x4', 'azure', -1, 1.6, -2)],
      ),
      step(
        'Add arms and the yellow head',
        'Two red 1×2 bricks at the sides form arms; a yellow 2×2 brick becomes the head.',
        [
          piece('brick-1x2', 'red', -2, 1.6, -1),
          piece('brick-1x2', 'red', 1, 1.6, -1),
          piece('brick-2x2', 'yellow', -1, 2.8, -1),
        ],
      ),
      step(
        'Add eyes and antennae',
        'Two white round bricks make bright eyes in front of the head, topped by red and yellow antennae.',
        [
          piece('round-1x1', 'white', -1, 2.8, -2),
          piece('round-1x1', 'white', 0, 2.8, -2),
          piece('round-1x1', 'red', -1, 4.0, -1),
          piece('round-1x1', 'yellow', 0, 4.0, -1),
        ],
      ),
    ],
  },
];

export function allSetPieces(set: LegoSet): PlacedPiece[] {
  return set.steps.flatMap((s) => s.pieces);
}

export function setPieceCount(set: LegoSet): number {
  return set.steps.reduce((sum, s) => sum + s.pieces.length, 0);
}
