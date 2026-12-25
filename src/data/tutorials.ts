import type { PlacedPiece, Rotation, SetStep, Tutorial, VideoTutorial } from '../types';

function tp(
  prefix: string,
  index: number,
  defId: string,
  color: string,
  x: number,
  y: number,
  z: number,
  rotation: Rotation = 0,
): PlacedPiece {
  return {
    id: `${prefix}-${index}`,
    defId,
    color,
    x,
    y,
    z,
    rotation,
  };
}

function tutStep(title: string, description: string, pieces: PlacedPiece[], tip?: string): SetStep {
  return { title, description, pieces, tip };
}

export const TUTORIALS: Tutorial[] = [
  {
    id: 'brick-bird',
    title: 'Build a Brick Bird',
    subtitle: 'A chirpy little friend in six pieces',
    difficulty: 'Beginner',
    minutes: 4,
    accent: '#FFD500',
    badge: 'Bird',
    steps: [
      tutStep(
        'Start with a blue perch',
        'A blue 2×4 plate becomes the base for the bird. Click the glowing ghost brick or press “Place piece” to set it down.',
        [tp('bird', 1, 'plate-2x4', 'blue', -1, 0, -2)],
      ),
      tutStep(
        'Shape the body and head',
        'Stack a round yellow body in the middle, then add a round yellow head and an orange beak at the front.',
        [
          tp('bird', 2, 'round-2x2', 'yellow', -1, 0.4, -1),
          tp('bird', 3, 'round-1x1', 'yellow', -1, 1.6, -2),
          tp('bird', 4, 'round-1x1', 'orange', -1, 1.6, -3),
        ],
        'The beak snaps right onto the front stud of the head.',
      ),
      tutStep(
        'Add the wing and crest',
        'Finish your bird with a smooth blue wing tile and a cheeky black crest on top.',
        [
          tp('bird', 5, 'tile-1x2', 'azure', -1, 1.6, -1),
          tp('bird', 6, 'round-1x1', 'black', -1, 2.8, -2),
        ],
        'Try orbiting the camera to admire your bird from every side.',
      ),
    ],
  },
  {
    id: 'rainbow-tower',
    title: 'Stack a Rainbow Tower',
    subtitle: 'Learn how pieces stack upward',
    difficulty: 'Beginner',
    minutes: 5,
    accent: '#0055BF',
    badge: 'Tower',
    steps: [
      tutStep(
        'Lay the tower base',
        'Use a light gray 4×4 plate as a stable foundation for your tower.',
        [tp('tower', 1, 'plate-4x4', 'lightgray', -2, 0, -2)],
      ),
      tutStep(
        'Stack red and yellow',
        'Place a red round 2×2 brick, then stack a yellow round 2×2 directly above it. Use the raise and lower buttons or the Y stepper if you need to adjust height.',
        [
          tp('tower', 2, 'round-2x2', 'red', -1, 0.4, -1),
          tp('tower', 3, 'round-2x2', 'yellow', -1, 1.6, -1),
        ],
        'Each brick is three plates tall.',
      ),
      tutStep(
        'Add blue and green',
        'Continue the pattern with blue and green round bricks.',
        [
          tp('tower', 4, 'round-2x2', 'blue', -1, 2.8, -1),
          tp('tower', 5, 'round-2x2', 'green', -1, 4.0, -1),
        ],
      ),
      tutStep(
        'Top it off with a treasure stud',
        'One yellow round brick finishes the tower.',
        [tp('tower', 6, 'round-1x1', 'yellow', -1, 5.2, -1)],
      ),
    ],
  },
  {
    id: 'brick-bot',
    title: 'Build a Brick Bot',
    subtitle: 'Combine plates, bricks and round pieces',
    difficulty: 'Intermediate',
    minutes: 7,
    accent: '#237841',
    badge: 'Bot',
    steps: [
      tutStep(
        'Begin with a base plate',
        'A light gray 4×4 plate is the bot’s charging pad.',
        [tp('bot', 1, 'plate-4x4', 'lightgray', -2, 0, -2)],
      ),
      tutStep(
        'Build the yellow body',
        'Two yellow 2×2 bricks sit side by side to form a wide body.',
        [
          tp('bot', 2, 'brick-2x2', 'yellow', -2, 0.4, -1),
          tp('bot', 3, 'brick-2x2', 'yellow', 0, 0.4, -1),
        ],
      ),
      tutStep(
        'Add the head and eyes',
        'An azure 2×2 brick becomes the head. Place two white round bricks in front as eyes.',
        [
          tp('bot', 4, 'brick-2x2', 'azure', -1, 1.6, -1),
          tp('bot', 5, 'round-1x1', 'white', -1, 1.6, -2),
          tp('bot', 6, 'round-1x1', 'white', 0, 1.6, -2),
        ],
      ),
      tutStep(
        'Finish with arms and antenna',
        'Red 1×2 bricks make sturdy arms, and a red round brick tops the head as an antenna.',
        [
          tp('bot', 7, 'brick-1x2', 'red', -3, 0.4, -1),
          tp('bot', 8, 'brick-1x2', 'red', 2, 0.4, -1),
          tp('bot', 9, 'round-1x1', 'red', -1, 2.8, -1),
        ],
      ),
    ],
  },
];

export const VIDEO_TUTORIALS: VideoTutorial[] = [
  {
    id: 'video-brick-basics',
    title: 'Brick Basics: Snap, Stack & Rotate',
    subtitle: 'The three moves every builder needs',
    duration: '0:20',
    src: '/media/brick-basics.mp4',
    posterAccent: '#E3000B',
    chapters: [
      { time: 0, label: 'Meet your bricks' },
      { time: 5, label: 'Snap pieces to the grid' },
      { time: 10, label: 'Stack bricks upward' },
      { time: 15, label: 'Rotate & finish' },
    ],
    takeaways: [
      'Pieces snap to stud boundaries on the grid.',
      'A brick is three plates tall, so stacking stays aligned.',
      'Rotate before you place to get walls and roofs right.',
    ],
  },
  {
    id: 'video-color-contrast',
    title: 'Color Like a Designer',
    subtitle: 'Pick palettes that pop in 3D',
    duration: '0:18',
    src: '/media/color-contrast.mp4',
    posterAccent: '#0055BF',
    chapters: [
      { time: 0, label: 'Start with one base color' },
      { time: 4.5, label: 'Choose a hero color' },
      { time: 9, label: 'Add a friendly accent' },
      { time: 13.5, label: 'Check the whole model' },
    ],
    takeaways: [
      'Give large areas one calm base color.',
      'Use one bright hero color for the part people notice.',
      'A tiny accent color brings a build to life.',
    ],
  },
  {
    id: 'video-minifig-makeover',
    title: 'Minifigure Makeover',
    subtitle: 'Style a character with hair, torso and accessories',
    duration: '0:18',
    src: '/media/minifig-makeover.mp4',
    posterAccent: '#237841',
    chapters: [
      { time: 0, label: 'Choose a skin tone & face' },
      { time: 4.5, label: 'Pick hair or a hat' },
      { time: 9, label: 'Dress the torso & legs' },
      { time: 13.5, label: 'Add one signature accessory' },
    ],
    takeaways: [
      'Change one feature at a time in the 3D preview.',
      'Keep torso and legs harmonious — or go boldly clashing.',
      'Give your figure one recognizable accessory.',
    ],
  },
];

export const TUTORIAL_STEPS = TUTORIALS.reduce(
  (sum, t) => sum + t.steps.reduce((s, step) => s + step.pieces.length, 0),
  0,
);
