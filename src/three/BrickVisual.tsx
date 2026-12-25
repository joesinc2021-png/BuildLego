import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import type { PartDef } from '../types';
import { colorHex } from '../data/catalog';

interface StudsProps {
  rows: number;
  cols: number;
  height: number;
  radius?: number;
  color: string;
  ghost?: boolean;
  positions?: [number, number][];
}

function Studs({ rows, cols, height, radius = 0.27, color, ghost, positions }: StudsProps) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const studHeight = 0.16;

  const points = useMemo(() => {
    if (positions) return positions;
    const list: [number, number][] = [];
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        list.push([i - cols / 2 + 0.5, j - rows / 2 + 0.5]);
      }
    }
    return list;
  }, [rows, cols, positions]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4();
    points.forEach(([x, z], index) => {
      matrix.makeTranslation(x, height + studHeight / 2 - 0.01, z);
      mesh.setMatrixAt(index, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [points, height]);

  if (points.length === 0) return null;

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, points.length]} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius * 1.06, studHeight, 16]} />
      <meshStandardMaterial
        color={color}
        roughness={0.32}
        metalness={0.02}
        transparent={ghost}
        opacity={ghost ? 0.35 : 1}
      />
    </instancedMesh>
  );
}

function useSlopeGeometry(w: number, d: number, h: number) {
  return useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(d / 2, 0);
    shape.lineTo(d / 2, h);
    shape.lineTo(d * 0.18, h);
    shape.lineTo(-d / 2, h * 0.48);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w * 0.98, bevelEnabled: false, steps: 1 });
    geo.translate(0, 0, -(w * 0.98) / 2);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }, [w, d, h]);
}

function SelectionMarker({ def }: { def: PartDef }) {
  return (
    <group>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={3}>
        <ringGeometry args={[0.15, 0.3, 4]} />
        <meshBasicMaterial color="#FFD500" transparent opacity={0} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={4}>
        <planeGeometry args={[def.w + 0.22, def.d + 0.22]} />
        <meshBasicMaterial color="#FFD500" transparent opacity={0.62} depthWrite={false} />
      </mesh>
      <mesh position={[0, def.h / 2, 0]} renderOrder={5}>
        <boxGeometry args={[def.w + 0.06, def.h + 0.06, def.d + 0.06]} />
        <meshBasicMaterial color="#FFD500" wireframe transparent opacity={0.95} depthWrite={false} />
      </mesh>
    </group>
  );
}

export interface BrickVisualProps {
  def: PartDef;
  color: string;
  selected?: boolean;
  ghost?: boolean;
}

export function BrickVisual({ def, color, selected = false, ghost = false }: BrickVisualProps) {
  const hex = colorHex(color);
  const { w, d, h } = def;
  const slopeGeo = useSlopeGeometry(w, d, h);
  if (def.shape === 'slope') {
    slopeGeo.computeVertexNormals();
  }
  const material = (
    <meshStandardMaterial
      color={hex}
      roughness={0.36}
      metalness={0.02}
      transparent={ghost}
      opacity={ghost ? 0.42 : 1}
    />
  );

  const isThin = h <= 0.5;
  const radius = isThin ? 0.05 : Math.min(0.075, h * 0.12);

  if (def.shape === 'slope') {
    return (
      <group>
        <mesh geometry={slopeGeo} castShadow receiveShadow>
          {material}
        </mesh>
        {!ghost && (
          <mesh position={[0, h + 0.07, -d / 2 + 0.28]}>
            <cylinderGeometry args={[0.27, 0.27, 0.15, 16]} />
            {material}
          </mesh>
        )}
        {selected && <SelectionMarker def={def} />}
      </group>
    );
  }

  if (def.shape === 'round') {
    const r = Math.min(w, d) * 0.49;
    const studPositions: [number, number][] =
      w <= 1 ? [[0, 0]] : [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]];
    return (
      <group>
        <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[r, r, h * 0.98, 36]} />
          {material}
        </mesh>
        <Studs
          rows={w}
          cols={w}
          height={h}
          color={hex}
          ghost={ghost}
          positions={studPositions}
          radius={w <= 1 ? 0.27 : 0.26}
        />
        {selected && <SelectionMarker def={def} />}
      </group>
    );
  }

  return (
    <group>
      <RoundedBox
        args={[w * 0.98, h * 0.985, d * 0.98]}
        radius={radius}
        smoothness={2}
        position={[0, h / 2, 0]}
        castShadow
        receiveShadow
      >
        {material}
      </RoundedBox>
      {def.studs && (
        <Studs
          rows={d}
          cols={w}
          height={h}
          color={hex}
          ghost={ghost}
          radius={isThin ? 0.26 : 0.27}
        />
      )}
      {selected && <SelectionMarker def={def} />}
    </group>
  );
}

export function GhostPart({ def, color = '#36AEBF' }: { def: PartDef; color?: string }) {
  return (
    <group>
      <mesh position={[0, def.h / 2, 0]}>
        <boxGeometry args={[def.w * 0.96, def.h * 0.96, def.d * 0.96]} />
        <meshStandardMaterial color={color} transparent opacity={0.26} depthWrite={false} />
      </mesh>
      <mesh position={[0, def.h / 2, 0]}>
        <boxGeometry args={[def.w * 0.98, def.h * 0.98, def.d * 0.98]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.85} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[def.w + 0.15, def.d + 0.15]} />
        <meshBasicMaterial color={color} transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </group>
  );
}
