import { useCallback, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Info,
  Layers,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { LEGO_SETS, allSetPieces, setPieceCount } from '../data/sets';
import { PART_MAP, colorHex, nextRotation, rotatedFootprint } from '../data/catalog';
import type { LegoSet, PlacedPiece } from '../types';
import { StudioScene } from '../three/StudioScene';
import { IsoBrick } from '../components/BrickArt';

function SetBrowseCard({ set, onOpen }: { set: LegoSet; onOpen: () => void }) {
  const heroPieces = useMemo(() => {
    const seen: string[] = [];
    for (const step of set.steps) {
      for (const piece of step.pieces) {
        if (!seen.includes(piece.defId)) seen.push(piece.defId);
        if (seen.length >= 3) break;
      }
      if (seen.length >= 3) break;
    }
    return seen.map((defId) => {
      for (const step of set.steps) {
        const found = step.pieces.find((p) => p.defId === defId);
        if (found) return found;
      }
      return null;
    });
  }, [set]);

  const allPieces = useMemo(() => allSetPieces(set), [set]);
  const count = setPieceCount(set);
  const minifigCount = allPieces.filter((p) => PART_MAP[p.defId]?.shape === 'minifig').length;

  return (
    <article className="set-card">
      <div
        className="set-hero"
        style={{ background: `linear-gradient(135deg, ${set.accent}1c, #ffffff 72%)` }}
      >
        <span className="set-hero-accent" style={{ background: set.accent }} aria-hidden />
        <div>
          <span className="set-label">Sample set</span>
          <div className="set-number">{set.number}</div>
          <span className="set-steps-count">{set.steps.length} building steps</span>
        </div>
        <div className="set-mini-pieces" aria-hidden>
          {heroPieces.map((piece, i) => {
            const def = piece ? PART_MAP[piece.defId] : null;
            if (!piece || !def) return null;
            return (
              <div className="set-mini" key={`${piece.defId}-${i}`}>
                <IsoBrick def={def} color={colorHex(piece.color)} />
              </div>
            );
          })}
        </div>
      </div>
      <div className="set-body">
        <div className="set-meta">
          <span className="meta-pill">{set.difficulty}</span>
          <span className="meta-pill">{count} pieces</span>
          <span className="meta-pill">Age {set.age}</span>
          {minifigCount > 0 ? (
            <span className="meta-pill">
              <Users size={12} aria-hidden /> {minifigCount} minifigure{minifigCount > 1 ? 's' : ''}
            </span>
          ) : null}
        </div>
        <h3>{set.name}</h3>
        <p>{set.tagline}</p>
        <button className="btn primary" onClick={onOpen} aria-label={`Open ${set.name}`}>
          <BookOpen size={16} /> Open set & booklet
        </button>
      </div>
    </article>
  );
}

function SetStudio({ set }: { set: LegoSet }) {
  const { loadPiecesIntoEditor, navigate, showToast } = useApp();
  const total = setPieceCount(set);
  const [stepIndex, setStepIndex] = useState(0);
  const [placed, setPlaced] = useState<PlacedPiece[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showGhosts, setShowGhosts] = useState(true);

  const step = set.steps[stepIndex];
  const lastStep = set.steps.length - 1;
  const placedIds = useMemo(() => new Set(placed.map((p) => p.id)), [placed]);
  const pendingThisStep = step.pieces.filter((p) => !placedIds.has(p.id));
  const stepPlacedCount = step.pieces.filter((p) => placedIds.has(p.id)).length;
  const allDone = placed.length >= total;
  const selected = placed.find((p) => p.id === selectedId) ?? null;

  const addRequired = useCallback(
    (piece: PlacedPiece) => {
      setPlaced((prev) => {
        if (prev.some((p) => p.id === piece.id)) return prev;
        return [...prev, { ...piece }];
      });
    },
    [],
  );

  const deleteSelected = () => {
    if (!selectedId) return;
    setPlaced((prev) => prev.filter((p) => p.id !== selectedId));
    setSelectedId(null);
  };

  const rotateSelected = () => {
    if (!selected) return;
    const def = PART_MAP[selected.defId];
    if (!def) return;
    const next = nextRotation(selected.rotation, 1);
    const oldFp = rotatedFootprint(def, selected.rotation);
    const newFp = rotatedFootprint(def, next);
    const cx = selected.x + oldFp.fw / 2;
    const cz = selected.z + oldFp.fd / 2;
    setPlaced((prev) =>
      prev.map((p) =>
        p.id === selected.id
          ? {
              ...p,
              rotation: next,
              x: Math.round(cx - newFp.fw / 2),
              z: Math.round(cz - newFp.fd / 2),
            }
          : p,
      ),
    );
  };

  const resetBuild = () => {
    if (placed.length && !window.confirm('Clear your manual recreation of this set?')) return;
    setPlaced([]);
    setSelectedId(null);
    setStepIndex(0);
    showToast('Set workspace cleared.', 'info');
  };

  const openInEditor = () => {
    if (!placed.length) {
      showToast('Place at least one piece before opening the editor.', 'warn');
      return;
    }
    loadPiecesIntoEditor(placed, allDone ? set.name : `${set.name} — my build`);
    navigate('blocks');
    showToast('Your build is now open in the 3D editor.', 'success');
  };

  const finishAndOpen = () => {
    loadPiecesIntoEditor(placed, set.name);
    navigate('blocks');
    showToast('Set complete! Your build is open in the 3D editor.', 'success');
  };

  return (
    <div className="set-studio">
      <aside className="panel booklet" aria-label={`${set.name} instruction booklet`}>
        <div className="booklet-head">
          <div>
            <span className="booklet-label">
              <BookOpen size={13} aria-hidden /> Digital booklet · {set.number}
            </span>
            <h2>{set.name}</h2>
          </div>
          <span className="meta-pill">{set.difficulty}</span>
        </div>

        <div className="booklet-progress" aria-hidden>
          <span style={{ width: `${((stepIndex + 1) / set.steps.length) * 100}%` }} />
        </div>

        <div className="step-big">
          <span className="num">{String(stepIndex + 1).padStart(2, '0')}</span>
          <span className="of">of {set.steps.length} steps</span>
        </div>

        <h3>{step.title}</h3>
        <p>{step.description}</p>
        {step.tip ? (
          <div className="tip-box">
            <Info size={15} aria-hidden />
            <span>{step.tip}</span>
          </div>
        ) : null}

        <div>
          <div className="required-head">
            <span className="option-label">Required pieces for this step</span>
            <span className="required-count">
              {stepPlacedCount}/{step.pieces.length} placed
            </span>
          </div>
          <div className="required-list">
            {step.pieces.map((piece) => {
              const def = PART_MAP[piece.defId];
              if (!def) return null;
              const isPlaced = placedIds.has(piece.id);
              return (
                <div key={piece.id} className={`required-row static ${isPlaced ? 'placed' : ''}`}>
                  <span className="required-art">
                    <IsoBrick def={def} color={colorHex(piece.color)} />
                  </span>
                  <span className="required-name">
                    {def.pieceName}
                    <small>Sample piece</small>
                  </span>
                  {isPlaced ? (
                    <span className="placed-check" aria-label="Placed">
                      <Check size={15} />
                    </span>
                  ) : (
                    <button
                      className="mini-add"
                      aria-label={`Add ${def.pieceName} to build`}
                      title={`Add ${def.pieceName} to build`}
                      onClick={() => addRequired(piece)}
                    >
                      <Plus size={15} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {!pendingThisStep.length ? (
            <p className="step-done-note">
              <Check size={14} aria-hidden /> All pieces for this step are on the build.
            </p>
          ) : null}
        </div>

        <div className="booklet-nav">
          <button
            className="btn ghost"
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            disabled={stepIndex === 0}
            aria-label="Previous step"
          >
            <ChevronLeft size={16} /> Previous
          </button>
          {stepIndex < lastStep ? (
            <button
              className="btn primary"
              onClick={() => setStepIndex((i) => Math.min(lastStep, i + 1))}
              aria-label="Next step"
            >
              Next step <ChevronRight size={16} />
            </button>
          ) : allDone ? (
            <button className="btn primary" onClick={finishAndOpen}>
              <Check size={16} /> Finish & open editor
            </button>
          ) : (
            <button className="btn primary" onClick={() => setStepIndex(0)}>
              Back to step 1 <ChevronLeft size={15} />
            </button>
          )}
        </div>
        {stepIndex === lastStep && !allDone ? (
          <p className="small-print">
            Add the remaining pieces from this step to finish the set. You can revisit any step with Previous.
          </p>
        ) : null}
      </aside>

      <section className="set-workspace">
        <div className="panel set-topbar">
          <button className="btn ghost" onClick={() => navigate('sets')}>
            <ArrowLeft size={15} /> All sets
          </button>
          <span className="set-topbar-title">
            Manual build · {set.name}
          </span>
          <span className="set-progress-chip">
            <Layers size={13} aria-hidden /> {placed.length}/{total} pieces placed
          </span>
          <label className="booklet-check">
            <input
              type="checkbox"
              checked={showGhosts}
              onChange={(event) => setShowGhosts(event.target.checked)}
            />
            <Eye size={14} aria-hidden /> Show guide ghosts
          </label>
        </div>

        <div className="panel set-stage">
          <StudioScene
            pieces={placed}
            selectedId={selectedId}
            onSelect={setSelectedId}
            ghosts={showGhosts ? pendingThisStep : []}
            onGhostClick={addRequired}
            interactive
            snap
            initialCamera={[12.5, 11.5, 14.5]}
            initialTarget={[0, 2, 0]}
          />
          {placed.length === 0 ? (
            <div className="stage-float-note">
              <strong>Recreate {set.name} by hand</strong>
              <span>
                Tap a glowing guide piece in 3D, or press <Plus size={12} aria-hidden /> in the booklet.
              </span>
            </div>
          ) : null}
          {allDone ? (
            <div className="completion-banner">
              <span>
                <Check size={16} aria-hidden /> All {total} pieces placed!
              </span>
              <button className="btn primary" onClick={finishAndOpen}>
                Open build in editor
              </button>
            </div>
          ) : null}
        </div>

        <div className="panel set-toolbar">
          <span className="toolbar-label">
            {selected
              ? `Selected: ${PART_MAP[selected.defId]?.pieceName ?? 'Piece'}`
              : 'Tap a placed piece to select it'}
          </span>
          <span className="spacer" />
          <button className="btn ghost small" onClick={rotateSelected} disabled={!selected}>
            <RotateCw size={14} /> Rotate
          </button>
          <button className="btn danger small" onClick={deleteSelected} disabled={!selected}>
            <Trash2 size={14} /> Remove
          </button>
          <button className="btn ghost small" onClick={resetBuild} disabled={!placed.length}>
            <RotateCcw size={14} /> Reset build
          </button>
          <button className="btn primary small" onClick={openInEditor} disabled={!placed.length}>
            Open in 3D editor
          </button>
        </div>
      </section>
    </div>
  );
}

export default function SetsPage() {
  const { navigate, showToast } = useApp();
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const activeSet = LEGO_SETS.find((s) => s.id === activeSetId) ?? null;

  if (activeSet) {
    return (
      <div className="page sets-page">
        <header className="page-header">
          <div>
            <span className="page-eyebrow">Set studio</span>
            <h1 className="page-title">{activeSet.name}</h1>
            <p className="page-sub">{activeSet.tagline}</p>
          </div>
          <div className="page-actions">
            <span className="meta-pill">Sample set · original BuildLego model</span>
            <button
              className="btn ghost"
              onClick={() => {
                setActiveSetId(null);
                navigate('sets');
              }}
            >
              <ArrowLeft size={15} /> Back to all sets
            </button>
          </div>
        </header>
        <SetStudio key={activeSet.id} set={activeSet} />
        <p className="small-print">
          Sets are original BuildLego sample models and booklets, not official LEGO products. Recreate the
          set piece by piece — your manual build can then be edited freely in the 3D workspace.
        </p>
      </div>
    );
  }

  return (
    <div className="page sets-page">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Booklet + 3D workspace</span>
          <h1 className="page-title">Sets</h1>
          <p className="page-sub">
            Choose a sample set and follow its digital instruction booklet beside a live 3D workspace.
            Add each step&apos;s pieces yourself, then finish in the full editor.
          </p>
        </div>
        <div className="page-actions">
          <span className="meta-pill">
            <BookOpen size={14} aria-hidden /> {LEGO_SETS.length} sample sets
          </span>
        </div>
      </header>

      <div className="set-grid">
        {LEGO_SETS.map((set) => (
          <SetBrowseCard
            key={set.id}
            set={set}
            onOpen={() => {
              setActiveSetId(set.id);
              showToast(`Opened ${set.name}. Follow the booklet step by step.`, 'info');
            }}
          />
        ))}
      </div>
      <p className="small-print">
        These sample sets and their instruction booklets are original BuildLego models — not official LEGO
        products. Each set opens with a side-by-side booklet and 3D workspace for manual recreation.
      </p>
    </div>
  );
}
