import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  BuildItem,
  MinifigDesign,
  MinifigItem,
  PageId,
  PlacedPiece,
} from '../types';
import { MINIFIG_DEF, PART_MAP, rotatedFootprint } from '../data/catalog';
import {
  DEFAULT_MINIFIG,
  STORAGE_KEYS,
  clampGridXZ,
  cloneDesign,
  makePiece,
  normalizeBuild,
  normalizeMinifig,
  readJSON,
  uid,
  writeJSON,
} from '../utils/storage';

interface HistoryState {
  past: PlacedPiece[][];
  present: PlacedPiece[];
  future: PlacedPiece[][];
}

interface Toast {
  id: number;
  message: string;
  tone: 'success' | 'info' | 'warn';
}

interface TutorialRecord {
  completed: boolean;
  lastStep: number;
  completedAt?: number;
}

interface AppContextValue {
  // navigation
  page: PageId;
  navigate: (page: PageId) => void;

  // editor
  pieces: PlacedPiece[];
  selectedId: string | null;
  selectedPiece: PlacedPiece | null;
  canUndo: boolean;
  canRedo: boolean;
  snap: boolean;
  setSnap: (value: boolean) => void;
  buildName: string;
  setBuildName: (value: string) => void;
  currentBuildId: string | null;
  selectPiece: (id: string | null) => void;
  addPiece: (defId: string, color: string, design?: MinifigDesign) => string | null;
  updatePiece: (id: string, patch: Partial<PlacedPiece>) => void;
  movePiece: (id: string, x: number, z: number, y?: number) => void;
  nudgeSelected: (dx: number, dy: number, dz: number) => void;
  rotateSelected: (direction?: 1 | -1) => void;
  deleteSelected: () => void;
  duplicateSelected: () => void;
  undo: () => void;
  redo: () => void;
  clearEditor: () => void;
  loadPiecesIntoEditor: (pieces: PlacedPiece[], name: string) => void;
  registerCanvas: (el: HTMLCanvasElement | null) => void;
  captureThumbnail: () => string | undefined;

  // builds
  builds: BuildItem[];
  saveEditor: (thumbnail?: string) => string | null;
  reopenBuild: (id: string) => void;
  renameBuild: (id: string, name: string) => void;
  duplicateBuild: (id: string) => void;
  deleteBuild: (id: string) => void;
  newBuild: () => void;

  // minifigures
  minifigs: MinifigItem[];
  editingMinifigId: string | null;
  saveMinifig: (name: string, design: MinifigDesign) => MinifigItem | null;
  startEditMinifig: (id: string | null) => void;
  duplicateMinifig: (id: string) => void;
  renameMinifig: (id: string, name: string) => void;
  deleteMinifig: (id: string) => void;
  placeMinifigInEditor: (design: MinifigDesign, name?: string) => void;

  // tutorials
  tutorialProgress: Record<string, TutorialRecord>;
  updateTutorialProgress: (id: string, record: Partial<TutorialRecord>) => void;

  // toasts
  toasts: Toast[];
  showToast: (message: string, tone?: Toast['tone']) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function clonePieces(pieces: PlacedPiece[]): PlacedPiece[] {
  return pieces.map((p) => ({ ...p, ...(p.design ? { design: { ...p.design } } : {}) }));
}

/** Find the lowest free stacking height for a footprint dropped at (x, z). */
function dropHeight(
  pieces: PlacedPiece[],
  x: number,
  z: number,
  fw: number,
  fd: number,
  ownId?: string,
): number {
  let y = 0;
  let changed = true;
  let guard = 0;
  while (changed && guard < 12) {
    changed = false;
    guard += 1;
    for (const p of pieces) {
      if (ownId && p.id === ownId) continue;
      const def = PART_MAP[p.defId];
      if (!def) continue;
      const { fw: pw, fd: pd } = rotatedFootprint(def, p.rotation);
      const overlapX = x < p.x + pw - 0.001 && x + fw > p.x + 0.001;
      const overlapZ = z < p.z + pd - 0.001 && z + fd > p.z + 0.001;
      if (!overlapX || !overlapZ) continue;
      const top = p.y + def.h;
      if (y < top - 0.001 && top <= y + 0.41) {
        y = top;
        changed = true;
      } else if (y < top - 0.41 && p.y < y + 1.6) {
        y = Math.max(y, top);
        changed = true;
      }
    }
  }
  return Math.round(y * 100) / 100;
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<PageId>('blocks');
  const [builds, setBuilds] = useState<BuildItem[]>(() =>
    readJSON<Partial<BuildItem>[]>(STORAGE_KEYS.builds, []).map(normalizeBuild),
  );
  const [minifigs, setMinifigs] = useState<MinifigItem[]>(() =>
    readJSON<Partial<MinifigItem>[]>(STORAGE_KEYS.minifigs, []).map(normalizeMinifig),
  );
  const [tutorialProgress, setTutorialProgress] = useState<Record<string, TutorialRecord>>(
    () => readJSON<Record<string, TutorialRecord>>(STORAGE_KEYS.tutorials, {}),
  );
  const [history, setHistory] = useState<HistoryState>({ past: [], present: [], future: [] });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [snap, setSnap] = useState(true);
  const [buildName, setBuildName] = useState('My First Build');
  const [currentBuildId, setCurrentBuildId] = useState<string | null>(null);
  const [editingMinifigId, setEditingMinifigId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedRef = useRef(false);

  // Persist collections after initial load (skip the first render).
  useEffect(() => {
    if (!loadedRef.current) {
      loadedRef.current = true;
      return;
    }
    writeJSON(STORAGE_KEYS.builds, builds);
  }, [builds]);

  useEffect(() => {
    if (!loadedRef.current) return;
    writeJSON(STORAGE_KEYS.minifigs, minifigs);
  }, [minifigs]);

  useEffect(() => {
    if (!loadedRef.current) return;
    writeJSON(STORAGE_KEYS.tutorials, tutorialProgress);
  }, [tutorialProgress]);

  const showToast = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const pieces = history.present;
  const selectedPiece = useMemo(
    () => pieces.find((p) => p.id === selectedId) ?? null,
    [pieces, selectedId],
  );

  const commit = useCallback((next: PlacedPiece[]) => {
    setHistory((h) => ({
      past: [...h.past.slice(-59), h.present],
      present: next,
      future: [],
    }));
  }, []);

  const navigate = useCallback((next: PageId) => {
    setPage(next);
  }, []);

  const selectPiece = useCallback((id: string | null) => {
    setSelectedId(id);
  }, []);

  const addPiece = useCallback(
    (defId: string, color: string, design?: MinifigDesign): string | null => {
      const def = PART_MAP[defId];
      if (!def) return null;
      const fw = def.w;
      const fd = def.d;
      let x = -Math.floor(fw / 2);
      let z = -Math.floor(fd / 2);
      [x, z] = clampGridXZ(x, z, fw, fd);
      const current = history.present;
      const y = dropHeight(current, x, z, fw, fd);
      const piece = makePiece(defId, color, x, y, z, 0, design);
      const next = [...current, piece];
      commit(next);
      setSelectedId(piece.id);
      return piece.id;
    },
    [history.present, commit],
  );

  const updatePiece = useCallback(
    (id: string, patch: Partial<PlacedPiece>) => {
      const current = history.present;
      const target = current.find((p) => p.id === id);
      if (!target) return;
      const def = PART_MAP[target.defId];
      const merged: PlacedPiece = { ...target, ...patch };
      if (def) {
        const { fw, fd } = rotatedFootprint(def, merged.rotation);
        const [cx, cz] = clampGridXZ(merged.x, merged.z, fw, fd);
        merged.x = cx;
        merged.z = cz;
        if (patch.y === undefined) {
          const others = current.filter((p) => p.id !== id);
          const dropped = dropHeight(others, merged.x, merged.z, fw, fd, id);
          // Only auto-drop when moved horizontally and the old height would collide.
          if (patch.x !== undefined || patch.z !== undefined) {
            merged.y = dropped;
          }
        }
        merged.y = Math.max(0, Math.round(merged.y * 100) / 100);
      }
      commit(current.map((p) => (p.id === id ? merged : p)));
    },
    [history.present, commit],
  );

  const movePiece = useCallback(
    (id: string, x: number, z: number, y?: number) => {
      const current = history.present;
      const target = current.find((p) => p.id === id);
      if (!target) return;
      const def = PART_MAP[target.defId];
      if (!def) return;
      const { fw, fd } = rotatedFootprint(def, target.rotation);
      const [cx, cz] = clampGridXZ(Math.round(x), Math.round(z), fw, fd);
      if (cx === target.x && cz === target.z && (y === undefined || y === target.y)) return;
      const others = current.filter((p) => p.id !== id);
      const newY = y !== undefined ? Math.max(0, Math.round(y * 100) / 100) : dropHeight(others, cx, cz, fw, fd, id);
      commit(current.map((p) => (p.id === id ? { ...p, x: cx, z: cz, y: newY } : p)));
    },
    [history.present, commit],
  );

  const nudgeSelected = useCallback(
    (dx: number, dy: number, dz: number) => {
      if (!selectedId) return;
      const current = history.present;
      const target = current.find((p) => p.id === selectedId);
      if (!target) return;
      const def = PART_MAP[target.defId];
      if (!def) return;
      const patch: Partial<PlacedPiece> = {};
      if (dx !== 0 || dz !== 0) {
        const { fw, fd } = rotatedFootprint(def, target.rotation);
        const [cx, cz] = clampGridXZ(target.x + dx, target.z + dz, fw, fd);
        patch.x = cx;
        patch.z = cz;
      }
      if (dy !== 0) {
        patch.y = Math.max(0, Math.round((target.y + dy) * 100) / 100);
      }
      updatePiece(selectedId, patch);
    },
    [selectedId, history.present, updatePiece],
  );

  const rotateSelected = useCallback(
    (direction: 1 | -1 = 1) => {
      if (!selectedId) return;
      const current = history.present;
      const target = current.find((p) => p.id === selectedId);
      if (!target) return;
      const def = PART_MAP[target.defId];
      if (!def) return;
      const nextRot = ((target.rotation + direction * 90 + 360) % 360) as PlacedPiece['rotation'];
      const oldFp = rotatedFootprint(def, target.rotation);
      const newFp = rotatedFootprint(def, nextRot);
      const centerX = target.x + oldFp.fw / 2;
      const centerZ = target.z + oldFp.fd / 2;
      const newX = Math.round(centerX - newFp.fw / 2);
      const newZ = Math.round(centerZ - newFp.fd / 2);
      const [cx, cz] = clampGridXZ(newX, newZ, newFp.fw, newFp.fd);
      const others = current.filter((p) => p.id !== selectedId);
      const y = dropHeight(others, cx, cz, newFp.fw, newFp.fd, selectedId);
      commit(
        current.map((p) =>
          p.id === selectedId ? { ...p, rotation: nextRot, x: cx, z: cz, y } : p,
        ),
      );
    },
    [selectedId, history.present, commit],
  );

  const deleteSelected = useCallback(() => {
    if (!selectedId) return;
    commit(history.present.filter((p) => p.id !== selectedId));
    setSelectedId(null);
  }, [selectedId, history.present, commit]);

  const duplicateSelected = useCallback(() => {
    if (!selectedId) return;
    const target = history.present.find((p) => p.id === selectedId);
    if (!target) return;
    const def = PART_MAP[target.defId];
    if (!def) return;
    const { fw, fd } = rotatedFootprint(def, target.rotation);
    const [cx, cz] = clampGridXZ(target.x + 1, target.z + 1, fw, fd);
    const others = history.present;
    const y = dropHeight(others, cx, cz, fw, fd);
    const copy: PlacedPiece = {
      ...target,
      id: uid('piece'),
      x: cx,
      z: cz,
      y,
      ...(target.design ? { design: cloneDesign(target.design) } : {}),
    };
    commit([...history.present, copy]);
    setSelectedId(copy.id);
  }, [selectedId, history.present, commit]);

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.past.length) return h;
      const previous = h.past[h.past.length - 1];
      const nextPast = h.past.slice(0, -1);
      setSelectedId((sel) => (sel && previous.some((p) => p.id === sel) ? sel : null));
      return { past: nextPast, present: previous, future: [h.present, ...h.future].slice(0, 60) };
    });
  }, []);

  const redo = useCallback(() => {
    setHistory((h) => {
      if (!h.future.length) return h;
      const next = h.future[0];
      setSelectedId((sel) => (sel && next.some((p) => p.id === sel) ? sel : null));
      return {
        past: [...h.past.slice(-59), h.present],
        present: next,
        future: h.future.slice(1),
      };
    });
  }, []);

  const clearEditor = useCallback(() => {
    setHistory({ past: [], present: [], future: [] });
    setSelectedId(null);
    setCurrentBuildId(null);
  }, []);

  const loadPiecesIntoEditor = useCallback((nextPieces: PlacedPiece[], name: string) => {
    setHistory({ past: [], present: clonePieces(nextPieces), future: [] });
    setSelectedId(null);
    setBuildName(name);
  }, []);

  const registerCanvas = useCallback((el: HTMLCanvasElement | null) => {
    canvasRef.current = el;
  }, []);

  const captureThumbnail = useCallback((): string | undefined => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width === 0 || canvas.height === 0) return undefined;
    try {
      const targetW = 480;
      const ratio = canvas.height / canvas.width;
      const targetH = Math.round(targetW * ratio);
      const off = document.createElement('canvas');
      off.width = targetW;
      off.height = targetH;
      const ctx = off.getContext('2d');
      if (!ctx) return undefined;
      ctx.fillStyle = '#F5F5F0';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(canvas, 0, 0, targetW, targetH);
      return off.toDataURL('image/jpeg', 0.72);
    } catch {
      return undefined;
    }
  }, []);

  const saveEditor = useCallback(
    (thumbnail?: string): string | null => {
      const name = buildName.trim() || 'Untitled build';
      const currentPieces = clonePieces(history.present);
      const now = Date.now();
      let savedId: string | null = null;
      setBuilds((prev) => {
        const existing = currentBuildId ? prev.find((b) => b.id === currentBuildId) : undefined;
        if (existing) {
          savedId = existing.id;
          return prev
            .map((b) =>
              b.id === existing.id
                ? {
                    ...b,
                    name,
                    pieces: currentPieces,
                    updatedAt: now,
                    thumbnail: thumbnail ?? b.thumbnail,
                  }
                : b,
            )
            .sort((a, b) => b.updatedAt - a.updatedAt);
        }
        const created: BuildItem = {
          id: uid('build'),
          name,
          pieces: currentPieces,
          createdAt: now,
          updatedAt: now,
          thumbnail,
        };
        savedId = created.id;
        return [created, ...prev];
      });
      // savedId is assigned synchronously inside the updater in React's eager path,
      // so fall back to a deterministic value if the update is deferred.
      if (!savedId) {
        savedId = currentBuildId ?? null;
      }
      return savedId;
    },
    [buildName, history.present, currentBuildId],
  );

  // Track the id assigned on first save (the updater may run asynchronously).
  const saveAndTrack = useCallback(
    (thumbnail?: string): string | null => {
      const name = buildName.trim() || 'Untitled build';
      const currentPieces = clonePieces(history.present);
      const now = Date.now();
      if (currentBuildId && builds.some((b) => b.id === currentBuildId)) {
        setBuilds((prev) =>
          prev
            .map((b) =>
              b.id === currentBuildId
                ? {
                    ...b,
                    name,
                    pieces: currentPieces,
                    updatedAt: now,
                    thumbnail: thumbnail ?? b.thumbnail,
                  }
                : b,
            )
            .sort((a, b) => b.updatedAt - a.updatedAt),
        );
        return currentBuildId;
      }
      const id = uid('build');
      const created: BuildItem = {
        id,
        name,
        pieces: currentPieces,
        createdAt: now,
        updatedAt: now,
        thumbnail,
      };
      setBuilds((prev) => [created, ...prev]);
      setCurrentBuildId(id);
      return id;
    },
    [buildName, builds, history.present, currentBuildId],
  );

  const reopenBuild = useCallback(
    (id: string) => {
      const build = builds.find((b) => b.id === id);
      if (!build) {
        showToast('That build could not be found.', 'warn');
        return;
      }
      setHistory({ past: [], present: clonePieces(build.pieces), future: [] });
      setSelectedId(null);
      setBuildName(build.name);
      setCurrentBuildId(build.id);
      setPage('blocks');
      showToast(`Opened “${build.name}” in the editor.`);
    },
    [builds, showToast],
  );

  const renameBuild = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setBuilds((prev) =>
      prev.map((b) => (b.id === id ? { ...b, name: clean, updatedAt: Date.now() } : b)),
    );
    setCurrentBuildId((cur) => {
      if (cur === id) setBuildName(clean);
      return cur;
    });
  }, []);

  const duplicateBuild = useCallback(
    (id: string) => {
      const source = builds.find((b) => b.id === id);
      if (!source) return;
      const now = Date.now();
      const copy: BuildItem = {
        ...source,
        id: uid('build'),
        name: `${source.name} Copy`,
        pieces: clonePieces(source.pieces),
        createdAt: now,
        updatedAt: now,
      };
      setBuilds((prev) => [copy, ...prev]);
      showToast(`Duplicated as “${copy.name}”.`);
    },
    [builds, showToast],
  );

  const deleteBuild = useCallback(
    (id: string) => {
      setBuilds((prev) => prev.filter((b) => b.id !== id));
      if (currentBuildId === id) {
        setCurrentBuildId(null);
      }
      showToast('Build deleted.');
    },
    [currentBuildId, showToast],
  );

  const newBuild = useCallback(() => {
    setHistory({ past: [], present: [], future: [] });
    setSelectedId(null);
    setBuildName('Untitled Build');
    setCurrentBuildId(null);
  }, []);

  // ---- Minifigures ----
  const saveMinifig = useCallback(
    (name: string, design: MinifigDesign): MinifigItem | null => {
      const cleanName = name.trim() || 'Untitled Minifigure';
      const now = Date.now();
      const safeDesign: MinifigDesign = { ...cloneDesign(design) };
      if (!safeDesign.portrait) delete safeDesign.portrait;
      let saved: MinifigItem | null = null;
      if (editingMinifigId && minifigs.some((m) => m.id === editingMinifigId)) {
        saved = {
          id: editingMinifigId,
          name: cleanName,
          design: safeDesign,
          createdAt: minifigs.find((m) => m.id === editingMinifigId)?.createdAt ?? now,
          updatedAt: now,
        };
        setMinifigs((prev) =>
          prev.map((m) => (m.id === editingMinifigId ? saved as MinifigItem : m)),
        );
        showToast(`Updated “${cleanName}” in your gallery.`);
      } else {
        saved = {
          id: uid('minifig'),
          name: cleanName,
          design: safeDesign,
          createdAt: now,
          updatedAt: now,
        };
        const created = saved;
        setMinifigs((prev) => [created, ...prev]);
        setEditingMinifigId(created.id);
        showToast(`Saved “${cleanName}” to your private gallery.`);
      }
      return saved;
    },
    [editingMinifigId, minifigs, showToast],
  );

  const startEditMinifig = useCallback((id: string | null) => {
    setEditingMinifigId(id);
    if (id) setPage('minifig-creator');
  }, []);

  const duplicateMinifig = useCallback(
    (id: string) => {
      const source = minifigs.find((m) => m.id === id);
      if (!source) return;
      const now = Date.now();
      const copy: MinifigItem = {
        ...source,
        id: uid('minifig'),
        name: `${source.name} Copy`,
        design: cloneDesign(source.design),
        createdAt: now,
        updatedAt: now,
      };
      setMinifigs((prev) => [copy, ...prev]);
      showToast(`Duplicated as “${copy.name}”.`);
    },
    [minifigs, showToast],
  );

  const renameMinifig = useCallback((id: string, name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setMinifigs((prev) =>
      prev.map((m) => (m.id === id ? { ...m, name: clean, updatedAt: Date.now() } : m)),
    );
  }, []);

  const deleteMinifig = useCallback(
    (id: string) => {
      setMinifigs((prev) => prev.filter((m) => m.id !== id));
      setEditingMinifigId((cur) => (cur === id ? null : cur));
      showToast('Minifigure deleted.');
    },
    [showToast],
  );

  const placeMinifigInEditor = useCallback(
    (design: MinifigDesign, name?: string) => {
      const piecesNow = history.present;
      const fw = MINIFIG_DEF.w;
      const fd = MINIFIG_DEF.d;
      let x = -Math.floor(fw / 2);
      let z = -Math.floor(fd / 2);
      [x, z] = clampGridXZ(x, z, fw, fd);
      const y = dropHeight(piecesNow, x, z, fw, fd);
      const piece = makePiece('minifig', 'yellow', x, y, z, 0, cloneDesign(design));
      commit([...piecesNow, piece]);
      setSelectedId(piece.id);
      setPage('blocks');
      showToast(
        name
          ? `Placed “${name}” into the 3D workspace.`
          : 'Placed the minifigure into the 3D workspace.',
      );
    },
    [history.present, commit, showToast],
  );

  const updateTutorialProgress = useCallback((id: string, record: Partial<TutorialRecord>) => {
    setTutorialProgress((prev) => ({
      ...prev,
      [id]: {
        completed: record.completed ?? prev[id]?.completed ?? false,
        lastStep: record.lastStep ?? prev[id]?.lastStep ?? 0,
        completedAt: record.completedAt ?? prev[id]?.completedAt,
      },
    }));
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      page,
      navigate,
      pieces,
      selectedId,
      selectedPiece,
      canUndo: history.past.length > 0,
      canRedo: history.future.length > 0,
      snap,
      setSnap,
      buildName,
      setBuildName,
      currentBuildId,
      selectPiece,
      addPiece,
      updatePiece,
      movePiece,
      nudgeSelected,
      rotateSelected,
      deleteSelected,
      duplicateSelected,
      undo,
      redo,
      clearEditor,
      loadPiecesIntoEditor,
      registerCanvas,
      captureThumbnail,
      builds,
      saveEditor: saveAndTrack,
      reopenBuild,
      renameBuild,
      duplicateBuild,
      deleteBuild,
      newBuild,
      minifigs,
      editingMinifigId,
      saveMinifig,
      startEditMinifig,
      duplicateMinifig,
      renameMinifig,
      deleteMinifig,
      placeMinifigInEditor,
      tutorialProgress,
      updateTutorialProgress,
      toasts,
      showToast,
    }),
    [
      page,
      navigate,
      pieces,
      selectedId,
      selectedPiece,
      history.past.length,
      history.future.length,
      snap,
      buildName,
      currentBuildId,
      selectPiece,
      addPiece,
      updatePiece,
      movePiece,
      nudgeSelected,
      rotateSelected,
      deleteSelected,
      duplicateSelected,
      undo,
      redo,
      clearEditor,
      loadPiecesIntoEditor,
      registerCanvas,
      captureThumbnail,
      builds,
      saveAndTrack,
      reopenBuild,
      renameBuild,
      duplicateBuild,
      deleteBuild,
      newBuild,
      minifigs,
      editingMinifigId,
      saveMinifig,
      startEditMinifig,
      duplicateMinifig,
      renameMinifig,
      deleteMinifig,
      placeMinifigInEditor,
      tutorialProgress,
      updateTutorialProgress,
      toasts,
      showToast,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

export { DEFAULT_MINIFIG };
