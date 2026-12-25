import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Canvas, useThree, type ThreeEvent } from '@react-three/fiber';
import { Grid, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { PlacedPiece } from '../types';
import { PART_MAP, colorHex, rotatedFootprint } from '../data/catalog';
import { clampGridXZ, DEFAULT_MINIFIG } from '../utils/storage';
import { BrickVisual, GhostPart } from './BrickVisual';
import { MiniFigure } from './MiniFigure';

export interface CameraCommand {
  key: number;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_VIEWS: Record<
  'iso' | 'top' | 'front' | 'side' | 'back',
  { position: [number, number, number]; target: [number, number, number] }
> = {
  iso: { position: [13, 12, 15], target: [0, 1.2, 0] },
  top: { position: [0.01, 26, 0.02], target: [0, 0, 0] },
  front: { position: [0, 8, 21], target: [0, 1.4, 0] },
  side: { position: [21, 8, 0], target: [0, 1.4, 0] },
  back: { position: [0, 9, -21], target: [0, 1.4, 0] },
};

interface DragState {
  id: string;
  offX: number;
  offZ: number;
  y: number;
  fw: number;
  fd: number;
  startX: number;
  startZ: number;
}

interface BoardProps {
  pieces: PlacedPiece[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onMovePiece?: (id: string, x: number, z: number, y?: number) => void;
  snap: boolean;
  interactive: boolean;
  ghosts?: PlacedPiece[];
  onGhostClick?: (piece: PlacedPiece) => void;
  ghostLabel?: string;
}

function MiniFigureSelection({ height = 3.4 }: { height?: number }) {
  return (
    <group>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.5, 0.7, 32]} />
        <meshBasicMaterial color="#FFD500" transparent opacity={0.95} depthWrite={false} />
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[1.12, height + 0.06, 1.12]} />
        <meshBasicMaterial color="#FFD500" wireframe transparent opacity={0.55} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Board({
  pieces,
  selectedId,
  onSelect,
  onMovePiece,
  snap,
  interactive,
  ghosts,
  onGhostClick,
}: BoardProps) {
  const { camera, gl } = useThree();
  const controls = useThree((state) => state.controls) as unknown as { enabled: boolean } | null;
  const [drag, setDrag] = useState<DragState | null>(null);
  const [preview, setPreview] = useState<{ id: string; x: number; z: number } | null>(null);
  const previewRef = useRef<{ id: string; x: number; z: number } | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const restoreCursor = useCallback(() => {
    if (typeof document !== 'undefined') document.body.style.cursor = 'auto';
  }, []);

  useEffect(() => {
    if (!drag) return;
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -drag.y);
    const hit = new THREE.Vector3();

    const handleMove = (event: PointerEvent) => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      ndc.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -(((event.clientY - rect.top) / rect.height) * 2 - 1),
      );
      raycaster.setFromCamera(ndc, camera);
      if (!raycaster.ray.intersectPlane(plane, hit)) return;
      let nextX = hit.x - drag.offX - drag.fw / 2;
      let nextZ = hit.z - drag.offZ - drag.fd / 2;
      if (snap) {
        nextX = Math.round(nextX);
        nextZ = Math.round(nextZ);
      }
      const [cx, cz] = clampGridXZ(nextX, nextZ, drag.fw, drag.fd);
      const next = { id: drag.id, x: cx, z: cz };
      previewRef.current = next;
      setPreview(next);
    };

    const finish = () => {
      const current = dragRef.current;
      const pos = previewRef.current;
      if (current && pos && onMovePiece) {
        if (Math.abs(pos.x - current.startX) > 1e-4 || Math.abs(pos.z - current.startZ) > 1e-4) {
          onMovePiece(current.id, pos.x, pos.z, current.y);
        }
      }
      dragRef.current = null;
      previewRef.current = null;
      setDrag(null);
      setPreview(null);
      if (controls) controls.enabled = true;
      document.body.style.cursor = 'grab';
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      if (controls) controls.enabled = true;
      document.body.style.cursor = 'auto';
    };
  }, [drag, snap, camera, gl, controls, onMovePiece]);

  useEffect(() => restoreCursor, [restoreCursor]);

  const startDrag = (event: ThreeEvent<PointerEvent>, piece: PlacedPiece) => {
    if (!interactive) return;
    event.stopPropagation();
    if (event.button !== 0) return;
    onSelect?.(piece.id);
    if (!onMovePiece) return;
    const def = PART_MAP[piece.defId];
    if (!def) return;
    const { fw, fd } = rotatedFootprint(def, piece.rotation);
    const native = event.nativeEvent;
    if (typeof native.stopImmediatePropagation === 'function') {
      native.stopImmediatePropagation();
    }
    if (controls) controls.enabled = false;
    const state: DragState = {
      id: piece.id,
      offX: event.point.x - (piece.x + fw / 2),
      offZ: event.point.z - (piece.z + fd / 2),
      y: piece.y,
      fw,
      fd,
      startX: piece.x,
      startZ: piece.z,
    };
    const start = { id: piece.id, x: piece.x, z: piece.z };
    previewRef.current = start;
    setPreview(start);
    dragRef.current = state;
    setDrag(state);
    document.body.style.cursor = 'grabbing';
  };

  return (
    <group>
      {/* Non-interactive desk backdrop; clicking it clears the selection. */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.06, 0]}
        receiveShadow
        onPointerDown={() => {
          if (dragRef.current) return;
          onSelect?.(null);
        }}
      >
        <boxGeometry args={[34, 0.12, 34]} />
        <meshStandardMaterial color="#e8e6db" roughness={0.92} />
      </mesh>
      <Grid
        position={[0, 0.006, 0]}
        args={[34, 34]}
        cellSize={1}
        cellThickness={0.6}
        cellColor="#cfccbf"
        sectionSize={1}
        sectionThickness={0.5}
        fadeDistance={48}
        fadeStrength={1.2}
        infiniteGrid={false}
      />
      {/* subtle plate rim */}
      <mesh position={[0, 0.1, -13.2]} receiveShadow castShadow>
        <boxGeometry args={[26.4, 0.2, 0.4]} />
        <meshStandardMaterial color="#FFD500" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.1, 13.2]} receiveShadow>
        <boxGeometry args={[26.4, 0.2, 0.4]} />
        <meshStandardMaterial color="#FFD500" roughness={0.5} />
      </mesh>
      <mesh position={[-13.2, 0.1, 0]} receiveShadow>
        <boxGeometry args={[0.4, 0.2, 26.4]} />
        <meshStandardMaterial color="#FFD500" roughness={0.5} />
      </mesh>
      <mesh position={[13.2, 0.1, 0]} receiveShadow>
        <boxGeometry args={[0.4, 0.2, 26.4]} />
        <meshStandardMaterial color="#FFD500" roughness={0.5} />
      </mesh>

      {ghosts?.map((ghost) => {
        const def = PART_MAP[ghost.defId];
        if (!def) return null;
        const { fw, fd } = rotatedFootprint(def, ghost.rotation);
        return (
          <group
            key={`ghost-${ghost.id}`}
            position={[ghost.x + fw / 2, ghost.y, ghost.z + fd / 2]}
            rotation={[0, (ghost.rotation * Math.PI) / 180, 0]}
            onPointerDown={(event) => {
              event.stopPropagation();
              onGhostClick?.(ghost);
            }}
            onPointerOver={(event) => {
              event.stopPropagation();
              if (onGhostClick) document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              if (onGhostClick) document.body.style.cursor = 'auto';
            }}
          >
            {def.shape === 'minifig' ? (
              <MiniFigure design={ghost.design ?? DEFAULT_MINIFIG} ghost />
            ) : (
              <GhostPart def={def} color={colorHex(ghost.color) || '#36AEBF'} />
            )}
          </group>
        );
      })}

      {pieces.map((piece) => {
        const def = PART_MAP[piece.defId];
        if (!def) return null;
        const { fw, fd } = rotatedFootprint(def, piece.rotation);
        const live = preview && preview.id === piece.id ? preview : null;
        const px = live ? live.x : piece.x;
        const pz = live ? live.z : piece.z;
        const isSelected = selectedId === piece.id;
        return (
          <group
            key={piece.id}
            position={[px + fw / 2, piece.y, pz + fd / 2]}
            rotation={[0, (piece.rotation * Math.PI) / 180, 0]}
            onPointerDown={(event) => startDrag(event, piece)}
            onPointerOver={(event) => {
              if (!interactive) return;
              event.stopPropagation();
              if (!dragRef.current) document.body.style.cursor = 'grab';
            }}
            onPointerOut={() => {
              if (!dragRef.current) document.body.style.cursor = 'auto';
            }}
          >
            {def.shape === 'minifig' ? (
              <>
                <MiniFigure design={piece.design ?? DEFAULT_MINIFIG} />
                {isSelected && <MiniFigureSelection height={def.h} />}
              </>
            ) : (
              <BrickVisual def={def} color={piece.color} selected={isSelected} />
            )}
          </group>
        );
      })}
    </group>
  );
}

function CameraController({
  command,
  initialTarget,
}: {
  command?: CameraCommand | null;
  initialTarget: [number, number, number];
}) {
  const { camera } = useThree();
  const controls = useThree((state) => state.controls) as unknown as
    | { target: THREE.Vector3; update: () => void }
    | null;

  useEffect(() => {
    if (!command || !controls) return;
    camera.position.set(command.position[0], command.position[1], command.position[2]);
    controls.target.set(command.target[0], command.target[1], command.target[2]);
    controls.update();
  }, [command, camera, controls]);

  useEffect(() => {
    if (!controls) return;
    controls.target.set(initialTarget[0], initialTarget[1], initialTarget[2]);
    controls.update();
    // only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls]);

  return null;
}

export interface StudioSceneProps {
  pieces: PlacedPiece[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  onMovePiece?: (id: string, x: number, z: number, y?: number) => void;
  snap?: boolean;
  interactive?: boolean;
  ghosts?: PlacedPiece[];
  onGhostClick?: (piece: PlacedPiece) => void;
  cameraCommand?: CameraCommand | null;
  autoRotate?: boolean;
  initialCamera?: [number, number, number];
  initialTarget?: [number, number, number];
  backgroundColor?: string;
  className?: string;
  compact?: boolean;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

export function StudioScene({
  pieces,
  selectedId = null,
  onSelect,
  onMovePiece,
  snap = true,
  interactive = true,
  ghosts,
  onGhostClick,
  cameraCommand,
  autoRotate = false,
  initialCamera = [13, 12, 15],
  initialTarget = [0, 1.2, 0],
  backgroundColor = '#F3F2EB',
  className = '',
  compact = false,
  onCanvasReady,
}: StudioSceneProps) {
  return (
    <div className={`scene-wrap ${className}`} onContextMenu={(event) => event.preventDefault()}>
      <Canvas
        shadows
        dpr={[1, 1.8]}
        gl={{ antialias: true, preserveDrawingBuffer: true, alpha: false }}
        camera={{ position: initialCamera, fov: compact ? 35 : 42, near: 0.1, far: 200 }}
        onPointerMissed={() => onSelect?.(null)}
        onCreated={(state) => onCanvasReady?.(state.gl.domElement)}
      >
        <color attach="background" args={[backgroundColor]} />
        <hemisphereLight args={['#ffffff', '#d8d2bd', 0.65]} />
        <directionalLight
          position={[14, 22, 10]}
          intensity={2.1}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-near={1}
          shadow-camera-far={60}
          shadow-camera-left={-20}
          shadow-camera-right={20}
          shadow-camera-top={20}
          shadow-camera-bottom={-20}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
        <directionalLight position={[-12, 9, -10]} intensity={0.55} color="#cfe2ff" />
        <directionalLight position={[0, 6, -14]} intensity={0.35} color="#ffe9c4" />
        <Board
          pieces={pieces}
          selectedId={selectedId}
          onSelect={onSelect}
          onMovePiece={onMovePiece}
          snap={snap}
          interactive={interactive}
          ghosts={ghosts}
          onGhostClick={onGhostClick}
        />
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.09}
          enablePan={interactive}
          autoRotate={autoRotate}
          autoRotateSpeed={0.8}
          minDistance={compact ? 3 : 5}
          maxDistance={compact ? 40 : 46}
          minPolarAngle={0.08}
          maxPolarAngle={Math.PI / 2 - 0.015}
          target={initialTarget}
        />
        <CameraController command={cameraCommand} initialTarget={initialTarget} />
      </Canvas>
    </div>
  );
}

export interface SimpleCanvasProps {
  children: ReactNode;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
  autoRotate?: boolean;
  backgroundColor?: string;
  className?: string;
  interactive?: boolean;
  fov?: number;
  onCreated?: (canvas: HTMLCanvasElement) => void;
}

export function SimpleCanvas({
  children,
  cameraPosition = [4, 3, 5],
  cameraTarget = [0, 1.2, 0],
  autoRotate = true,
  backgroundColor = 'transparent',
  className = '',
  interactive = true,
  fov = 35,
  onCreated,
}: SimpleCanvasProps) {
  return (
    <div className={`scene-wrap ${className}`}>
      <Canvas
        shadows
        dpr={[1, 1.8]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 100 }}
        onCreated={(state) => onCreated?.(state.gl.domElement)}
      >
        <hemisphereLight args={['#ffffff', '#d8d2bd', 0.8]} />
        <directionalLight position={[6, 9, 6]} intensity={1.9} castShadow />
        <directionalLight position={[-6, 4, -5]} intensity={0.6} color="#cfe2ff" />
        {backgroundColor !== 'transparent' && (
          <color attach="background" args={[backgroundColor]} />
        )}
        {children}
        {interactive ? (
          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.08}
            enablePan={false}
            autoRotate={autoRotate}
            autoRotateSpeed={1.4}
            minDistance={2.4}
            maxDistance={26}
            minPolarAngle={0.15}
            maxPolarAngle={Math.PI / 2 + 0.08}
            target={cameraTarget}
          />
        ) : null}
      </Canvas>
    </div>
  );
}

export function MiniFigureStage({
  design,
  className = '',
  autoRotate = true,
  interactive = true,
  cameraPosition = [2.6, 2.1, 4.2],
  cameraTarget = [0, 1.5, 0],
}: {
  design: Parameters<typeof MiniFigure>[0]['design'];
  className?: string;
  autoRotate?: boolean;
  interactive?: boolean;
  cameraPosition?: [number, number, number];
  cameraTarget?: [number, number, number];
}) {
  return (
    <SimpleCanvas
      className={className}
      autoRotate={autoRotate}
      interactive={interactive}
      cameraPosition={cameraPosition}
      cameraTarget={cameraTarget}
      fov={34}
    >
      <MiniFigure design={design} animateIdle />
    </SimpleCanvas>
  );
}

export function PartStage({
  def,
  color,
  ghost = false,
  className = '',
  autoRotate = true,
}: {
  def: Parameters<typeof BrickVisual>[0]['def'];
  color: string;
  ghost?: boolean;
  className?: string;
  autoRotate?: boolean;
}) {
  const cameraPosition = useMemo<[number, number, number]>(() => {
    const span = Math.max(def.w, def.d, def.h);
    const dist = Math.max(3.2, span * 1.85 + 1.5);
    return [dist * 0.68, dist * 0.62, dist * 0.8];
  }, [def.w, def.d, def.h]);
  const target = useMemo<[number, number, number]>(() => [0, def.h * 0.55, 0], [def.h]);

  return (
    <SimpleCanvas
      className={className}
      autoRotate={autoRotate}
      cameraPosition={cameraPosition}
      cameraTarget={target}
      fov={34}
    >
      <BrickVisual def={def} color={color} ghost={ghost} />
    </SimpleCanvas>
  );
}
