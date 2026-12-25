import type { MinifigDesign, PartDef } from '../types';
import { colorHex } from '../data/catalog';
import { skinHex } from '../three/MiniFigure';

function clamp(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

export function shade(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (c: number) => (amount >= 0 ? c + (255 - c) * amount : c * (1 + amount));
  return `#${[clamp(mix(r)), clamp(mix(g)), clamp(mix(b))]
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')}`;
}

interface Vec2 {
  x: number;
  y: number;
}

function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

function pts(...p: Vec2[]): string {
  return p.map((v) => `${v.x.toFixed(2)},${v.y.toFixed(2)}`).join(' ');
}

/**
 * Isometric brick illustration used on library/set cards. The live rotatable
 * 3D preview is rendered separately in a single shared WebGL stage.
 */
export function IsoBrick({ def, color, className = '' }: { def: PartDef; color: string; className?: string }) {
  const hex = colorHex(color);
  const topLight = shade(hex, 0.24);
  const front = shade(hex, 0.04);
  const side = shade(hex, -0.22);
  const studTop = shade(hex, 0.34);
  const line = shade(hex, -0.4);

  const unit = def.shape === 'round' ? 10 : 9.2;
  const ux: Vec2 = { x: 0.866 * unit, y: 0.5 * unit };
  const uz: Vec2 = { x: -0.866 * unit, y: 0.5 * unit };
  const depthPx = def.shape === 'round' ? 9 : Math.max(4, def.h * 16.5);
  const center: Vec2 = { x: 60, y: 37 };

  const hw = (def.w / 2) * 1;
  const hd = (def.d / 2) * 1;
  const top = add(center, add({ x: (ux.x * hw + uz.x * hd), y: ux.y * hw + uz.y * hd }, { x: 0, y: 0 }));

  // top face corners relative to center
  const topBack: Vec2 = add(center, add({ x: -(ux.x * hw + uz.x * hd), y: -(ux.y * hw + uz.y * hd) }, { x: 0, y: 0 }));
  const W = { x: ux.x * def.w, y: ux.y * def.w };
  const D = { x: uz.x * def.d, y: uz.y * def.d };
  const pA: Vec2 = add(topBack, { x: 0, y: 0 });
  const pB: Vec2 = add(pA, W);
  const pC: Vec2 = add(pB, D);
  const pD: Vec2 = add(pA, D);

  const down = (p: Vec2, d = depthPx): Vec2 => ({ x: p.x, y: p.y + d });

  if (def.shape === 'round') {
    const rx = (def.w * unit * 0.92) / 1.55;
    const ry = rx * 0.5;
    const cy = center.y - (def.w > 1 ? 4 : 0);
    const studs: Vec2[] =
      def.w <= 1
        ? [{ x: 0, y: 0 }]
        : [
            { x: -rx * 0.42, y: -ry * 0.24 },
            { x: rx * 0.42, y: -ry * 0.24 },
            { x: -rx * 0.42, y: ry * 0.3 },
            { x: rx * 0.42, y: ry * 0.3 },
          ];
    return (
      <svg viewBox="0 0 120 96" className={className} role="img" aria-label={`${def.name} preview`}>
        <ellipse cx={60} cy={cy + depthPx + 8} rx={rx * 1.06} ry={ry} fill="rgba(23,23,23,0.12)" />
        <path
          d={`M ${60 - rx} ${cy} L ${60 - rx} ${cy + depthPx} A ${rx} ${ry} 0 0 0 ${60 + rx} ${cy + depthPx} L ${60 + rx} ${cy} Z`}
          fill={side}
        />
        <ellipse cx={60} cy={cy} rx={rx} ry={ry} fill={topLight} stroke={line} strokeWidth="0.7" />
        {studs.map((s, i) => (
          <g key={i}>
            <ellipse cx={60 + s.x} cy={cy + s.y + 3} rx={5.4} ry={2.9} fill={shade(hex, 0.06)} />
            <ellipse cx={60 + s.x} cy={cy + s.y} rx={5.4} ry={2.9} fill={studTop} stroke={line} strokeWidth="0.5" />
          </g>
        ))}
      </svg>
    );
  }

  const isSlope = def.shape === 'slope';
  const isThin = def.h <= 0.5;

  // slope wedge: lower front-left profile
  const slopeDrop = isSlope ? depthPx * 0.75 : 0;
  const frontLow = down(pD, depthPx - slopeDrop);
  const frontLowR = down(pC, depthPx - slopeDrop);

  return (
    <svg viewBox="0 0 120 96" className={className} role="img" aria-label={`${def.name} preview`}>
      <ellipse cx={62} cy={pC.y + depthPx + 6} rx={Math.max(20, (Math.abs(W.x) + Math.abs(D.x)) * 0.42)} ry={6} fill="rgba(23,23,23,0.10)" />
      {/* left / depth-facing side */}
      <polygon points={pts(pD, pC, down(pC), down(pD))} fill={side} stroke={line} strokeWidth="0.5" strokeLinejoin="round" />
      {/* right-facing front side */}
      {isSlope ? (
        <>
          <polygon points={pts(pB, pC, down(pC), down(pB))} fill={front} stroke={line} strokeWidth="0.5" strokeLinejoin="round" />
          <polygon points={pts(pA, pB, down(pB), down(pA))} fill={shade(hex, -0.08)} stroke={line} strokeWidth="0.5" strokeLinejoin="round" />
          <polygon points={pts(pD, pA, down(pA), frontLow)} fill={topLight} stroke={line} strokeWidth="0.5" strokeLinejoin="round" opacity="0.96" />
        </>
      ) : (
        <>
          <polygon points={pts(pB, pC, down(pC), down(pB))} fill={front} stroke={line} strokeWidth="0.5" strokeLinejoin="round" />
          <polygon points={pts(pA, pB, down(pB), down(pA))} fill={shade(hex, -0.1)} stroke={line} strokeWidth="0.5" strokeLinejoin="round" />
          <polygon points={pts(pD, pC, down(pC), down(pD))} fill={shade(hex, -0.18)} stroke={line} strokeWidth="0.5" strokeLinejoin="round" />
          <polygon points={pts(pA, pB, pC, pD)} fill={topLight} stroke={line} strokeWidth="0.6" strokeLinejoin="round" />
        </>
      )}

      {isSlope && (
        <polygon points={pts(pA, pB, pC, pD)} fill={topLight} stroke={line} strokeWidth="0.6" strokeLinejoin="round" opacity="0.7" />
      )}

      {def.studs && !isSlope &&
        Array.from({ length: def.w }).flatMap((_, i) =>
          Array.from({ length: def.d }).map((__, j) => {
            const cx = i - (def.w - 1) / 2;
            const cz = j - (def.d - 1) / 2;
            const pos = add(center, {
              x: ux.x * cx + uz.x * cz,
              y: ux.y * cx + uz.y * cz,
            });
            const rx = isThin ? 3.9 : 4.4;
            const ry = rx * 0.52;
            return (
              <g key={`${i}-${j}`}>
                <ellipse cx={pos.x} cy={pos.y + 3} rx={rx} ry={ry} fill={shade(hex, 0.06)} />
                <ellipse cx={pos.x} cy={pos.y} rx={rx} ry={ry} fill={studTop} stroke={line} strokeWidth="0.45" />
              </g>
            );
          }),
        )}
      {isSlope && (
        <ellipse cx={pA.x + W.x * 0.25 + D.x * 0.25} cy={pA.y + W.y * 0.25 + D.y * 0.25 - 1} rx={4.2} ry={2.2} fill={studTop} stroke={line} strokeWidth="0.45" />
      )}
      {def.shape === 'tile' && (
        <polygon points={pts(pA, pB, pC, pD)} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.4" opacity="0.6" />
      )}
      <text x={8} y={top.y - 8} fontSize="0" fill="none">
        {def.pieceName}
      </text>
      {frontLow && frontLowR ? null : null}
    </svg>
  );
}

function HairSvg({ design, skin }: { design: MinifigDesign; skin: string }) {
  const hair = colorHex(design.hairColor);
  switch (design.hairStyle) {
    case 'short':
      return (
        <g>
          <path d="M36 45 C33 22 48 13 62 14 C79 14 89 24 84 46 C82 36 74 30 60 30 C48 30 40 36 36 45 Z" fill={hair} />
        </g>
      );
    case 'curly':
      return (
        <g fill={hair}>
          <circle cx="46" cy="24" r="11" />
          <circle cx="60" cy="16" r="12" />
          <circle cx="75" cy="24" r="11" />
          <circle cx="38" cy="36" r="8" />
          <circle cx="83" cy="36" r="8" />
        </g>
      );
    case 'long':
      return (
        <g fill={hair}>
          <path d="M34 42 C32 18 48 11 62 12 C80 12 90 24 86 44 L89 90 L74 92 L72 48 L48 48 L46 92 L31 90 Z" />
        </g>
      );
    case 'bun':
      return (
        <g fill={hair}>
          <circle cx="61" cy="11" r="10" />
          <path d="M36 45 C33 22 48 17 60 17 C74 17 86 24 84 45 C78 35 70 32 60 32 C48 32 41 36 36 45 Z" />
        </g>
      );
    case 'cap':
      return (
        <g>
          <path d="M36 37 C36 17 50 12 62 12 C76 12 86 20 85 37 Z" fill={hair} />
          <path d="M56 34 L95 40 L93 47 L56 42 Z" fill={shade(hair, -0.2)} />
        </g>
      );
    case 'helmet':
      return (
        <g>
          <path d="M32 44 C31 16 47 8 62 8 C79 8 92 18 89 46 C86 34 78 28 62 28 C48 28 38 34 32 44 Z" fill={hair} />
          <rect x="27" y="37" width="8" height="20" rx="4" fill={shade(hair, -0.12)} />
          <rect x="85" y="37" width="8" height="20" rx="4" fill={shade(hair, -0.12)} />
        </g>
      );
    case 'crown':
      return (
        <g>
          <polygon points="44,28 48,10 55,21 61,6 68,21 75,10 78,28" fill="#FFD500" stroke="#c9a900" strokeWidth="1" />
          <circle cx="61" cy="19" r="2.6" fill="#E3000B" />
          <path d="M37 46 C34 25 48 19 62 19 C77 19 88 26 85 46 C80 38 72 34 60 34 C48 34 40 38 37 46 Z" fill={hair} />
        </g>
      );
    default:
      return null;
  }
}

function FaceSvg({ design }: { design: MinifigDesign }) {
  if (design.portrait) {
    return (
      <g>
        <clipPath id="portrait-clip">
          <circle cx="61" cy="45" r="19" />
        </clipPath>
        <image href={design.portrait} x="42" y="26" width="38" height="38" clipPath="url(#portrait-clip)" preserveAspectRatio="xMidYMid slice" />
        <circle cx="61" cy="45" r="19" fill="none" stroke="rgba(23,23,23,0.18)" strokeWidth="1" />
      </g>
    );
  }
  const exp = design.expression;
  return (
    <g>
      {exp === 'cool' ? (
        <>
          <rect x="45" y="41" width="14" height="9" rx="2.5" fill="#171717" />
          <rect x="63" y="41" width="14" height="9" rx="2.5" fill="#171717" />
          <rect x="58" y="43" width="6" height="2.4" fill="#171717" />
        </>
      ) : (
        <>
          {exp === 'wink' ? (
            <path d="M48 46 L55 46" stroke="#171717" strokeWidth="2.6" strokeLinecap="round" />
          ) : (
            <circle cx="51" cy="45" r={exp === 'surprised' ? 3.8 : 2.9} fill="#171717" />
          )}
          <circle cx="71" cy="45" r={exp === 'surprised' ? 3.8 : 2.9} fill="#171717" />
        </>
      )}
      {exp === 'serious' && <rect x="53" y="55" width="16" height="2.4" rx="1.2" fill="#3a1414" />}
      {exp === 'surprised' && <circle cx="61" cy="57" r="4.2" fill="#3a1414" />}
      {exp === 'grin' && (
        <>
          <rect x="50" y="53" width="22" height="10" rx="4.5" fill="#3a1414" />
          <rect x="52" y="54" width="18" height="4" rx="2" fill="#fff" />
        </>
      )}
      {(exp === 'smile' || exp === 'wink' || exp === 'cool') && (
        <path d="M52 53 Q61 63 70 53" fill="none" stroke="#3a1414" strokeWidth="2.6" strokeLinecap="round" />
      )}
    </g>
  );
}

function ChestSvg({ design }: { design: MinifigDesign }) {
  switch (design.torsoStyle) {
    case 'stripes':
      return (
        <g fill="#fff">
          <rect x="43" y="69" width="36" height="5" />
          <rect x="43" y="79" width="36" height="5" />
          <rect x="43" y="89" width="36" height="5" />
        </g>
      );
    case 'overalls':
      return (
        <g fill="#0055BF">
          <rect x="47" y="75" width="28" height="25" />
          <rect x="48" y="65" width="6" height="12" />
          <rect x="68" y="65" width="6" height="12" />
          <circle cx="51" cy="72" r="2" fill="#FFD500" />
          <circle cx="71" cy="72" r="2" fill="#FFD500" />
        </g>
      );
    case 'jacket':
      return (
        <g>
          <rect x="58" y="64" width="6" height="38" fill="#FFD500" />
          <polygon points="44,64 54,64 48,72" fill="#FFD500" />
          <polygon points="68,64 78,64 74,72" fill="#FFD500" />
        </g>
      );
    case 'star':
      return (
        <polygon
          points="61,70 64,78 72,78 66,83 68,91 61,86 54,91 56,83 50,78 58,78"
          fill="#FFD500"
        />
      );
    case 'space':
      return (
        <g>
          <circle cx="54" cy="80" r="6.5" fill="#fff" />
          <circle cx="72" cy="76" r="2.4" fill="#FFD500" />
          <circle cx="69" cy="89" r="1.7" fill="#36AEBF" />
        </g>
      );
    case 'tie':
      return (
        <g>
          <polygon points="54,64 61,68 52,69" fill="#fff" />
          <polygon points="68,64 61,68 70,69" fill="#fff" />
          <polygon points="59,69 63,69 66,86 61,92 56,86" fill="#171717" />
        </g>
      );
    default:
      return null;
  }
}

export function MinifigAvatar({
  design,
  className = '',
}: {
  design: MinifigDesign;
  className?: string;
}) {
  const torso = colorHex(design.torsoColor);
  const legs = colorHex(design.legColor);
  const skin = skinHex(design.headColor);
  const acc = colorHex(design.accessoryColor);
  return (
    <svg viewBox="0 0 122 132" className={className} role="img" aria-label="Minifigure preview">
      {design.accessory === 'cape' && <path d="M36 64 L86 64 L94 122 L28 122 Z" fill={acc} />}
      {design.accessory === 'balloon' && (
        <g>
          <line x1="96" y1="86" x2="103" y2="34" stroke="#A3A8AD" strokeWidth="1.4" />
          <ellipse cx="103" cy="25" rx="10" ry="12" fill={acc} />
        </g>
      )}
      {/* legs */}
      <rect x="42" y="102" width="18" height="26" rx="3.5" fill={legs} />
      <rect x="62" y="102" width="18" height="26" rx="3.5" fill={legs} />
      <rect x="41" y="96" width="40" height="9" rx="3" fill={shade(legs, -0.06)} />
      {/* arms */}
      <path d="M40 67 C31 70 27 82 28 96" fill="none" stroke={shade(torso, -0.08)} strokeWidth="11" strokeLinecap="round" />
      <path d="M82 67 C91 70 95 82 94 96" fill="none" stroke={shade(torso, -0.08)} strokeWidth="11" strokeLinecap="round" />
      <circle cx="28" cy="99" r="6" fill={skin} />
      <circle cx="94" cy="99" r="6" fill={skin} />
      {/* torso */}
      <path d="M42 62 L80 62 L83 98 L39 98 Z" fill={torso} />
      <ChestSvg design={design} />
      {/* neck + head */}
      <rect x="55" y="58" width="12" height="7" fill={skin} />
      <rect x="41" y="22" width="40" height="39" rx="17" fill={skin} />
      <FaceSvg design={design} />
      <HairSvg design={design} skin={skin} />
      {/* accessories */}
      {design.accessory === 'sword' && (
        <g>
          <rect x="96" y="78" width="5" height="16" rx="2" fill="#5C2E18" />
          <rect x="89" y="76" width="19" height="4" rx="2" fill={acc} />
          <rect x="95.5" y="28" width="6" height="48" fill="#D7DCE1" stroke="#9aa2aa" strokeWidth="1" />
        </g>
      )}
      {design.accessory === 'wrench' && (
        <g fill={acc}>
          <rect x="95" y="48" width="6" height="44" rx="2" />
          <rect x="88" y="34" width="8" height="16" rx="2" />
          <rect x="100" y="34" width="8" height="16" rx="2" />
        </g>
      )}
      {design.accessory === 'camera' && (
        <g>
          <rect x="83" y="78" width="24" height="17" rx="3" fill={acc} />
          <circle cx="97" cy="86" r="6" fill="#171717" />
          <circle cx="97" cy="86" r="3" fill="#36AEBF" />
        </g>
      )}
      {design.accessory === 'shield' && (
        <g>
          <circle cx="25" cy="92" r="15" fill={acc} />
          <circle cx="25" cy="92" r="5" fill="#FFD500" />
        </g>
      )}
      {design.accessory === 'flower' && (
        <g>
          <rect x="94" y="82" width="3" height="20" fill="#237841" />
          <circle cx="95.5" cy="76" r="5" fill="#FFD500" />
          <circle cx="87" cy="79" r="5" fill={acc} />
          <circle cx="104" cy="79" r="5" fill={acc} />
          <circle cx="95.5" cy="68" r="5" fill={acc} />
        </g>
      )}
    </svg>
  );
}
