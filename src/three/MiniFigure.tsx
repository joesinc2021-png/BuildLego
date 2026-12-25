import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { MinifigDesign } from '../types';
import { colorHex } from '../data/catalog';
import { useFrame } from '@react-three/fiber';

export const SKIN_TONES: { id: MinifigDesign['headColor']; name: string; hex: string }[] = [
  { id: 'yellow', name: 'Classic Yellow', hex: '#FFD500' },
  { id: 'light', name: 'Light Peach', hex: '#FFE0BD' },
  { id: 'medium', name: 'Warm Tan', hex: '#F2B98A' },
  { id: 'tan', name: 'Golden Tan', hex: '#D99B6C' },
  { id: 'brown', name: 'Cocoa', hex: '#9C6644' },
  { id: 'dark', name: 'Deep Brown', hex: '#5B3A29' },
];

export const HAIR_COLORS: { id: string; name: string; hex: string }[] = [
  { id: 'brown', name: 'Chestnut', hex: '#5C2E18' },
  { id: 'black', name: 'Black', hex: '#1B1B1B' },
  { id: 'yellow', name: 'Blonde', hex: '#FFD500' },
  { id: 'red', name: 'Auburn', hex: '#B5361B' },
  { id: 'orange', name: 'Ginger', hex: '#FE8A18' },
  { id: 'blue', name: 'Electric Blue', hex: '#0055BF' },
  { id: 'pink', name: 'Candy Pink', hex: '#E4ADC8' },
  { id: 'lightgray', name: 'Silver', hex: '#A3A8AD' },
  { id: 'green', name: 'Forest Green', hex: '#237841' },
  { id: 'purple', name: 'Violet', hex: '#7A2E8C' },
  { id: 'white', name: 'Snow White', hex: '#F4F4F4' },
  { id: 'darkgray', name: 'Charcoal', hex: '#5C6166' },
];

export const EXPRESSIONS: { id: MinifigDesign['expression']; name: string }[] = [
  { id: 'smile', name: 'Happy' },
  { id: 'grin', name: 'Big Grin' },
  { id: 'wink', name: 'Wink' },
  { id: 'surprised', name: 'Surprised' },
  { id: 'serious', name: 'Serious' },
  { id: 'cool', name: 'Cool Shades' },
];

export const HAIR_STYLES: { id: MinifigDesign['hairStyle']; name: string }[] = [
  { id: 'short', name: 'Short' },
  { id: 'curly', name: 'Curly' },
  { id: 'long', name: 'Long' },
  { id: 'bun', name: 'Top Bun' },
  { id: 'cap', name: 'Baseball Cap' },
  { id: 'helmet', name: 'Helmet' },
  { id: 'crown', name: 'Crown' },
  { id: 'none', name: 'Bald' },
];

export const TORSO_STYLES: { id: MinifigDesign['torsoStyle']; name: string }[] = [
  { id: 'plain', name: 'Plain Tee' },
  { id: 'stripes', name: 'Striped' },
  { id: 'overalls', name: 'Overalls' },
  { id: 'jacket', name: 'Jacket' },
  { id: 'star', name: 'Star Print' },
  { id: 'space', name: 'Space Patch' },
  { id: 'tie', name: 'Office Tie' },
];

export const ACCESSORIES: { id: MinifigDesign['accessory']; name: string }[] = [
  { id: 'none', name: 'No Accessory' },
  { id: 'sword', name: 'Sword' },
  { id: 'wrench', name: 'Wrench' },
  { id: 'camera', name: 'Camera' },
  { id: 'cape', name: 'Cape' },
  { id: 'shield', name: 'Shield' },
  { id: 'flower', name: 'Flower' },
  { id: 'balloon', name: 'Balloon' },
];

export function skinHex(id: MinifigDesign['headColor']): string {
  return SKIN_TONES.find((t) => t.id === id)?.hex ?? '#FFD500';
}

function usePortraitTexture(dataUrl?: string | null): THREE.Texture | null {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  useEffect(() => {
    if (!dataUrl) {
      setTexture((old) => {
        old?.dispose();
        return null;
      });
      return;
    }
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled) return;
      try {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, size, size);
        ctx.drawImage(img, 0, 0, size, size);
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        setTexture((old) => {
          old?.dispose();
          return tex;
        });
      } catch {
        // keep fallback face
      }
    };
    img.src = dataUrl;
    return () => {
      cancelled = true;
    };
  }, [dataUrl]);
  return texture;
}

function StarGeometry() {
  const geometry = useMemo(() => {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outer = 0.16;
    const inner = 0.07;
    for (let i = 0; i < spikes * 2; i += 1) {
      const r = i % 2 === 0 ? outer : inner;
      const angle = (Math.PI / 2) + (i * Math.PI) / spikes;
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, []);
  return <primitive object={geometry} attach="geometry" />;
}

function Face({ design, skin, hasPortrait }: { design: MinifigDesign; skin: string; hasPortrait: boolean }) {
  const eyeColor = '#171717';
  const exp = design.expression;
  const headY = 2.28;
  const frontZ = 0.355;

  if (hasPortrait) {
    return null;
  }

  const leftEye = exp === 'wink' ? 'closed' : exp === 'cool' ? 'shades' : exp === 'surprised' ? 'wide' : 'normal';
  const rightEye = exp === 'cool' ? 'shades' : exp === 'surprised' ? 'wide' : 'normal';

  const renderEye = (side: -1 | 1, kind: string) => {
    const x = side * 0.13;
    if (kind === 'closed') {
      return (
        <mesh key={`${side}-closed`} position={[x, headY + 0.01, frontZ + 0.01]}>
          <boxGeometry args={[0.11, 0.026, 0.02]} />
          <meshStandardMaterial color={eyeColor} />
        </mesh>
      );
    }
    if (kind === 'shades') {
      return (
        <group key={`${side}-shades`}>
          <mesh position={[x, headY + 0.01, frontZ + 0.015]}>
            <boxGeometry args={[0.19, 0.12, 0.035]} />
            <meshStandardMaterial color="#171717" />
          </mesh>
        </group>
      );
    }
    const r = kind === 'wide' ? 0.07 : 0.052;
    return (
      <mesh key={`${side}-eye`} position={[x, headY, frontZ]}>
        <sphereGeometry args={[r, 16, 16]} />
        <meshStandardMaterial color={eyeColor} roughness={0.35} />
      </mesh>
    );
  };

  return (
    <group>
      {renderEye(-1, leftEye)}
      {renderEye(1, rightEye)}
      {exp === 'cool' && (
        <mesh position={[0, headY + 0.01, frontZ + 0.02]}>
          <boxGeometry args={[0.13, 0.035, 0.03]} />
          <meshStandardMaterial color="#171717" />
        </mesh>
      )}
      {exp === 'grin' && (
        <>
          <mesh position={[0, headY - 0.2, frontZ]}>
            <boxGeometry args={[0.24, 0.1, 0.03]} />
            <meshStandardMaterial color="#3a1414" />
          </mesh>
          <mesh position={[0, headY - 0.175, frontZ + 0.025]}>
            <boxGeometry args={[0.19, 0.038, 0.02]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        </>
      )}
      {exp === 'surprised' && (
        <mesh position={[0, headY - 0.19, frontZ + 0.005]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#3a1414" />
        </mesh>
      )}
      {exp === 'serious' && (
        <mesh position={[0, headY - 0.18, frontZ]}>
          <boxGeometry args={[0.2, 0.028, 0.025]} />
          <meshStandardMaterial color="#3a1414" />
        </mesh>
      )}
      {(exp === 'smile' || exp === 'wink' || exp === 'cool') && (
        <mesh position={[0, headY - 0.155, frontZ + 0.01]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.12, 0.022, 8, 24, Math.PI]} />
          <meshStandardMaterial color="#3a1414" roughness={0.5} />
        </mesh>
      )}
      {/* rosy cheeks for warmth */}
      {(exp === 'smile' || exp === 'grin') && (
        <>
          <mesh position={[-0.23, headY - 0.09, frontZ - 0.04]} rotation={[0, -0.5, 0]}>
            <circleGeometry args={[0.04, 12]} />
            <meshBasicMaterial color="#ff8a8a" transparent opacity={0.55} />
          </mesh>
          <mesh position={[0.23, headY - 0.09, frontZ - 0.04]} rotation={[0, 0.5, 0]}>
            <circleGeometry args={[0.04, 12]} />
            <meshBasicMaterial color="#ff8a8a" transparent opacity={0.55} />
          </mesh>
        </>
      )}
      {skin === '#FFD500' && null}
    </group>
  );
}

function Hair({ design }: { design: MinifigDesign }) {
  const color = colorHex(design.hairColor);
  const style = design.hairStyle;
  if (style === 'none') return null;

  if (style === 'short') {
    return (
      <group>
        <mesh position={[0, 2.55, -0.03]} scale={[1.05, 0.62, 1.02]} castShadow>
          <sphereGeometry args={[0.4, 24, 18]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.36, -0.22]} castShadow>
          <boxGeometry args={[0.7, 0.34, 0.2]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      </group>
    );
  }
  if (style === 'curly') {
    const curls: [number, number, number][] = [
      [0, 2.66, -0.05],
      [-0.24, 2.58, 0.02],
      [0.24, 2.58, 0.02],
      [-0.26, 2.54, -0.22],
      [0.26, 2.54, -0.22],
      [0, 2.56, -0.28],
      [-0.12, 2.66, 0.17],
      [0.12, 2.66, 0.17],
    ];
    return (
      <group>
        {curls.map((pos, i) => (
          <mesh key={i} position={pos} castShadow>
            <sphereGeometry args={[0.19, 16, 14]} />
            <meshStandardMaterial color={color} roughness={0.6} />
          </mesh>
        ))}
      </group>
    );
  }
  if (style === 'long') {
    return (
      <group>
        <mesh position={[0, 2.55, -0.03]} scale={[1.06, 0.62, 1.04]} castShadow>
          <sphereGeometry args={[0.4, 24, 18]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.05, -0.26]} castShadow>
          <boxGeometry args={[0.78, 1.0, 0.24]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        <mesh position={[-0.36, 2.2, -0.1]} castShadow>
          <boxGeometry args={[0.18, 0.76, 0.38]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        <mesh position={[0.36, 2.2, -0.1]} castShadow>
          <boxGeometry args={[0.18, 0.76, 0.38]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      </group>
    );
  }
  if (style === 'bun') {
    return (
      <group>
        <mesh position={[0, 2.55, -0.03]} scale={[1.05, 0.62, 1.02]} castShadow>
          <sphereGeometry args={[0.4, 24, 18]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
        <mesh position={[0, 2.88, -0.2]} castShadow>
          <sphereGeometry args={[0.2, 18, 16]} />
          <meshStandardMaterial color={color} roughness={0.55} />
        </mesh>
      </group>
    );
  }
  if (style === 'cap') {
    return (
      <group>
        <mesh position={[0, 2.56, 0.01]} castShadow>
          <cylinderGeometry args={[0.38, 0.4, 0.26, 28, 1, false]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.48, 0.44]} castShadow>
          <boxGeometry args={[0.5, 0.055, 0.34]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
        <mesh position={[0, 2.7, 0.01]}>
          <sphereGeometry args={[0.06, 12, 12]} />
          <meshStandardMaterial color={color} roughness={0.4} />
        </mesh>
      </group>
    );
  }
  if (style === 'helmet') {
    return (
      <group>
        <mesh position={[0, 2.44, -0.12]} scale={[1.15, 1.02, 1.08]} castShadow>
          <sphereGeometry args={[0.43, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.86]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.1} />
        </mesh>
        <mesh position={[0, 2.34, 0.32]} rotation={[0.25, 0, 0]} castShadow>
          <cylinderGeometry args={[0.33, 0.36, 0.16, 24]} />
          <meshStandardMaterial color={color} roughness={0.35} metalness={0.1} />
        </mesh>
      </group>
    );
  }
  if (style === 'crown') {
    return (
      <group>
        <mesh position={[0, 2.66, 0]} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.2, 28]} />
          <meshStandardMaterial color="#FFD500" metalness={0.55} roughness={0.25} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = (i / 5) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(angle) * 0.32, 2.84, Math.cos(angle) * 0.32]}>
              <coneGeometry args={[0.085, 0.2, 12]} />
              <meshStandardMaterial color="#FFD500" metalness={0.55} roughness={0.25} />
            </mesh>
          );
        })}
        {[0, 1, 2].map((i) => {
          const angle = (i / 3) * Math.PI * 2 + 0.5;
          return (
            <mesh key={`gem-${i}`} position={[Math.sin(angle) * 0.375, 2.66, Math.cos(angle) * 0.375]}>
              <sphereGeometry args={[0.045, 10, 10]} />
              <meshStandardMaterial color={i === 0 ? '#E3000B' : i === 1 ? '#0055BF' : '#237841'} />
            </mesh>
          );
        })}
      </group>
    );
  }
  return null;
}

function AccessoryMesh({ design }: { design: MinifigDesign }) {
  const acc = design.accessory;
  if (acc === 'none') return null;
  const accentColor = colorHex(design.accessoryColor);
  const handX = 0.74;
  const handY = 1.04;

  if (acc === 'sword') {
    return (
      <group position={[handX, handY, 0.14]} rotation={[0, 0, -0.15]}>
        <mesh position={[0, 0.06, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.32, 12]} />
          <meshStandardMaterial color="#5C2E18" />
        </mesh>
        <mesh position={[0, 0.24, 0]}>
          <boxGeometry args={[0.36, 0.07, 0.1]} />
          <meshStandardMaterial color={accentColor} metalness={0.4} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[0.1, 1.0, 0.035]} />
          <meshStandardMaterial color="#D7DCE1" metalness={0.75} roughness={0.22} />
        </mesh>
      </group>
    );
  }
  if (acc === 'wrench') {
    return (
      <group position={[handX, handY, 0.16]} rotation={[0, 0, -0.3]}>
        <mesh position={[0, 0.28, 0]}>
          <boxGeometry args={[0.085, 0.72, 0.05]} />
          <meshStandardMaterial color={accentColor} metalness={0.55} roughness={0.3} />
        </mesh>
        <mesh position={[-0.09, 0.7, 0]}>
          <boxGeometry args={[0.1, 0.22, 0.06]} />
          <meshStandardMaterial color={accentColor} metalness={0.55} roughness={0.3} />
        </mesh>
        <mesh position={[0.09, 0.7, 0]}>
          <boxGeometry args={[0.1, 0.22, 0.06]} />
          <meshStandardMaterial color={accentColor} metalness={0.55} roughness={0.3} />
        </mesh>
      </group>
    );
  }
  if (acc === 'camera') {
    return (
      <group position={[0.46, 1.42, 0.3]} rotation={[0, 0, 0.08]}>
        <mesh>
          <boxGeometry args={[0.38, 0.26, 0.22]} />
          <meshStandardMaterial color={accentColor} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.1, 20]} />
          <meshStandardMaterial color="#171717" metalness={0.3} roughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.185]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 0.03, 20]} />
          <meshStandardMaterial color="#36AEBF" metalness={0.5} roughness={0.15} />
        </mesh>
        <mesh position={[-0.1, 0.15, 0]}>
          <boxGeometry args={[0.12, 0.06, 0.12]} />
          <meshStandardMaterial color="#5C6166" />
        </mesh>
      </group>
    );
  }
  if (acc === 'cape') {
    return (
      <mesh position={[0, 1.44, -0.3]} rotation={[0.08, 0, 0]} castShadow>
        <boxGeometry args={[0.92, 1.32, 0.05]} />
        <meshStandardMaterial color={accentColor} roughness={0.75} />
      </mesh>
    );
  }
  if (acc === 'shield') {
    return (
      <group position={[-handX, handY + 0.1, 0.22]} rotation={[0, -0.25, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 28]} />
          <meshStandardMaterial color={accentColor} metalness={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.055]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.04, 20]} />
          <meshStandardMaterial color="#FFD500" metalness={0.5} roughness={0.25} />
        </mesh>
      </group>
    );
  }
  if (acc === 'flower') {
    return (
      <group position={[handX, handY, 0.16]}>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.025, 0.03, 0.48, 8]} />
          <meshStandardMaterial color="#237841" />
        </mesh>
        <mesh position={[0, 0.52, 0]}>
          <sphereGeometry args={[0.1, 14, 14]} />
          <meshStandardMaterial color="#FFD500" />
        </mesh>
        {Array.from({ length: 6 }).map((_, i) => {
          const angle = (i / 6) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.sin(angle) * 0.14, 0.52, Math.cos(angle) * 0.14]}>
              <sphereGeometry args={[0.085, 12, 12]} />
              <meshStandardMaterial color={accentColor} roughness={0.5} />
            </mesh>
          );
        })}
      </group>
    );
  }
  if (acc === 'balloon') {
    return (
      <group position={[handX, handY, 0.14]}>
        <mesh position={[0.05, 0.5, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 1.0, 6]} />
          <meshStandardMaterial color="#A3A8AD" />
        </mesh>
        <mesh position={[0.05, 1.25, 0]} scale={[1, 1.2, 1]} castShadow>
          <sphereGeometry args={[0.28, 24, 20]} />
          <meshStandardMaterial color={accentColor} roughness={0.22} metalness={0.05} />
        </mesh>
        <mesh position={[0.05, 1.06, 0]}>
          <coneGeometry args={[0.06, 0.1, 10]} />
          <meshStandardMaterial color={accentColor} roughness={0.3} />
        </mesh>
      </group>
    );
  }
  return null;
}

function TorsoPrint({ design }: { design: MinifigDesign }) {
  const z = 0.262;
  const style = design.torsoStyle;
  if (style === 'plain') return null;
  if (style === 'stripes') {
    return (
      <group>
        {[1.15, 1.38, 1.61].map((y) => (
          <mesh key={y} position={[0, y, z]}>
            <boxGeometry args={[0.8, 0.11, 0.02]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        ))}
      </group>
    );
  }
  if (style === 'overalls') {
    return (
      <group>
        <mesh position={[0, 1.32, z]}>
          <boxGeometry args={[0.56, 0.56, 0.02]} />
          <meshStandardMaterial color="#0055BF" />
        </mesh>
        <mesh position={[-0.2, 1.74, z]}>
          <boxGeometry args={[0.12, 0.26, 0.02]} />
          <meshStandardMaterial color="#0055BF" />
        </mesh>
        <mesh position={[0.2, 1.74, z]}>
          <boxGeometry args={[0.12, 0.26, 0.02]} />
          <meshStandardMaterial color="#0055BF" />
        </mesh>
        <mesh position={[-0.17, 1.63, z + 0.015]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#FFD500" />
        </mesh>
        <mesh position={[0.17, 1.63, z + 0.015]}>
          <sphereGeometry args={[0.035, 10, 10]} />
          <meshStandardMaterial color="#FFD500" />
        </mesh>
      </group>
    );
  }
  if (style === 'jacket') {
    return (
      <group>
        <mesh position={[0, 1.47, z]}>
          <boxGeometry args={[0.12, 0.92, 0.02]} />
          <meshStandardMaterial color="#FFD500" />
        </mesh>
        {[1.22, 1.44, 1.66].map((y) => (
          <mesh key={y} position={[0.15, y, z + 0.012]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#171717" />
          </mesh>
        ))}
        <mesh position={[-0.27, 1.82, z + 0.01]} rotation={[0, 0, -0.45]}>
          <boxGeometry args={[0.2, 0.08, 0.025]} />
          <meshStandardMaterial color="#FFD500" />
        </mesh>
        <mesh position={[0.27, 1.82, z + 0.01]} rotation={[0, 0, 0.45]}>
          <boxGeometry args={[0.2, 0.08, 0.025]} />
          <meshStandardMaterial color="#FFD500" />
        </mesh>
      </group>
    );
  }
  if (style === 'star') {
    return (
      <group position={[0, 1.46, z + 0.015]}>
        <mesh>
          <StarGeometry />
          <meshStandardMaterial color="#FFD500" side={THREE.DoubleSide} />
        </mesh>
      </group>
    );
  }
  if (style === 'space') {
    return (
      <group>
        <mesh position={[-0.14, 1.54, z + 0.015]}>
          <circleGeometry args={[0.14, 24]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0.19, 1.74, z + 0.02]}>
          <circleGeometry args={[0.045, 14]} />
          <meshStandardMaterial color="#FFD500" />
        </mesh>
        <mesh position={[0.26, 1.32, z + 0.02]}>
          <circleGeometry args={[0.03, 12]} />
          <meshStandardMaterial color="#36AEBF" />
        </mesh>
        <mesh position={[0.08, 1.25, z + 0.02]}>
          <circleGeometry args={[0.025, 12]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
      </group>
    );
  }
  if (style === 'tie') {
    return (
      <group>
        <mesh position={[-0.15, 1.82, z]} rotation={[0, 0, 0.5]}>
          <boxGeometry args={[0.22, 0.1, 0.02]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0.15, 1.82, z]} rotation={[0, 0, -0.5]}>
          <boxGeometry args={[0.22, 0.1, 0.02]} />
          <meshStandardMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0, 1.66, z + 0.015]}>
          <boxGeometry args={[0.11, 0.16, 0.025]} />
          <meshStandardMaterial color="#171717" />
        </mesh>
        <mesh position={[0, 1.44, z + 0.015]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.13, 0.13, 0.025]} />
          <meshStandardMaterial color="#171717" />
        </mesh>
        <mesh position={[0, 1.27, z + 0.015]}>
          <boxGeometry args={[0.1, 0.22, 0.025]} />
          <meshStandardMaterial color="#171717" />
        </mesh>
      </group>
    );
  }
  return null;
}

export interface MiniFigureProps {
  design: MinifigDesign;
  ghost?: boolean;
  animateIdle?: boolean;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
}

export function MiniFigure({
  design,
  ghost = false,
  animateIdle = false,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
}: MiniFigureProps) {
  const groupRef = useRef<THREE.Group>(null);
  const torsoColor = colorHex(design.torsoColor);
  const legColor = colorHex(design.legColor);
  const skin = skinHex(design.headColor);
  const portrait = usePortraitTexture(design.portrait);
  const hasPortrait = Boolean(design.portrait && portrait);

  useEffect(() => {
    const root = groupRef.current;
    if (!root) return;
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of materials) {
        if (!mat) continue;
        const m = mat as THREE.MeshStandardMaterial;
        if (ghost) {
          m.transparent = true;
          m.opacity = 0.38;
          m.depthWrite = false;
        } else if (m.userData?.baseOpacity !== undefined) {
          m.opacity = m.userData.baseOpacity;
          m.transparent = m.opacity < 1;
          m.depthWrite = true;
        }
        m.needsUpdate = true;
      }
    });
  }, [ghost, design]);

  useFrame((state) => {
    if (!animateIdle || !groupRef.current) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.position.y = position[1] + Math.sin(t * 1.6) * 0.035;
  });

  return (
    <group ref={groupRef} position={position} rotation={rotation} scale={scale}>
      {/* Legs */}
      <mesh position={[-0.21, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.36, 0.92, 0.46]} />
        <meshStandardMaterial color={legColor} roughness={0.42} />
      </mesh>
      <mesh position={[0.21, 0.46, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.36, 0.92, 0.46]} />
        <meshStandardMaterial color={legColor} roughness={0.42} />
      </mesh>
      {/* Hips */}
      <mesh position={[0, 0.96, 0]} castShadow>
        <boxGeometry args={[0.84, 0.2, 0.48]} />
        <meshStandardMaterial color={legColor} roughness={0.42} />
      </mesh>
      {/* Torso */}
      <mesh position={[0, 1.48, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.86, 0.92, 0.5]} />
        <meshStandardMaterial color={torsoColor} roughness={0.38} />
      </mesh>
      {/* Neck */}
      <mesh position={[0, 2.02, 0]}>
        <cylinderGeometry args={[0.22, 0.24, 0.12, 20]} />
        <meshStandardMaterial color={skin} roughness={0.5} />
      </mesh>
      {/* Arms */}
      <mesh position={[-0.53, 1.5, 0]} rotation={[0, 0, -0.32]} castShadow>
        <cylinderGeometry args={[0.14, 0.13, 0.82, 16]} />
        <meshStandardMaterial color={torsoColor} roughness={0.4} />
      </mesh>
      <mesh position={[0.53, 1.5, 0]} rotation={[0, 0, 0.32]} castShadow>
        <cylinderGeometry args={[0.14, 0.13, 0.82, 16]} />
        <meshStandardMaterial color={torsoColor} roughness={0.4} />
      </mesh>
      {/* Hands */}
      <mesh position={[-0.74, 1.06, 0.04]} castShadow>
        <sphereGeometry args={[0.15, 16, 14]} />
        <meshStandardMaterial color={skin} roughness={0.45} />
      </mesh>
      <mesh position={[0.74, 1.06, 0.04]} castShadow>
        <sphereGeometry args={[0.15, 16, 14]} />
        <meshStandardMaterial color={skin} roughness={0.45} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 2.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.36, 0.64, 32]} />
        <meshStandardMaterial color={skin} roughness={0.42} />
      </mesh>
      {/* Head top cap for a soft domed look */}
      <mesh position={[0, 2.62, 0]} scale={[1, 0.28, 1]}>
        <sphereGeometry args={[0.36, 32, 16]} />
        <meshStandardMaterial color={skin} roughness={0.42} />
      </mesh>
      {hasPortrait && portrait ? (
        <mesh position={[0, 2.3, 0.355]}>
          <planeGeometry args={[0.58, 0.58]} />
          <meshStandardMaterial map={portrait} transparent roughness={0.4} />
        </mesh>
      ) : (
        <Face design={design} skin={skin} hasPortrait={hasPortrait} />
      )}
      <TorsoPrint design={design} />
      <Hair design={design} />
      <AccessoryMesh design={design} />
    </group>
  );
}
