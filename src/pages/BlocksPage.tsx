import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Camera,
  Copy,
  Eye,
  FolderOpen,
  Info,
  Layers,
  Magnet,
  MousePointer2,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  COLORS,
  COLOR_MAP,
  PART_CATEGORIES,
  PART_DEFS,
  PART_MAP,
  SHAPES,
  colorHex,
} from '../data/catalog';
import { CAMERA_VIEWS, StudioScene, PartStage, type CameraCommand } from '../three/StudioScene';
import { IsoBrick } from '../components/BrickArt';

type ViewKey = keyof typeof CAMERA_VIEWS;

const VIEW_BUTTONS: { key: ViewKey; label: string }[] = [
  { key: 'iso', label: 'Iso' },
  { key: 'top', label: 'Top' },
  { key: 'front', label: 'Front' },
  { key: 'side', label: 'Side' },
];

export default function BlocksPage() {
  const {
    pieces,
    selectedId,
    selectedPiece,
    canUndo,
    canRedo,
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
    newBuild,
    saveEditor,
    captureThumbnail,
    registerCanvas,
    showToast,
    navigate,
  } = useApp();

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<string>('All');
  const [shapeFilter, setShapeFilter] = useState<string>('all');
  const [colorFilter, setColorFilter] = useState<string | null>(null);
  const [buildColor, setBuildColor] = useState<string>('red');
  const [previewId, setPreviewId] = useState<string>('brick-2x4');
  const [cameraCommand, setCameraCommand] = useState<CameraCommand | null>(null);
  const [cameraKey, setCameraKey] = useState(0);

  const previewDef = PART_MAP[previewId] ?? PART_DEFS[0];
  const buildColorHex = colorHex(buildColor);
  const buildColorName = COLOR_MAP[buildColor]?.name ?? 'Bright Red';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PART_DEFS.filter((def) => {
      if (category !== 'All' && def.category !== category) return false;
      if (shapeFilter !== 'all') {
        const shape = SHAPES.find((s) => s.id === shapeFilter);
        if (shape && !shape.match(def)) return false;
      }
      if (colorFilter && !def.colors.includes(colorFilter)) return false;
      if (!q) return true;
      const haystack = [
        def.pieceName,
        def.name,
        def.category,
        def.tags.join(' '),
        def.colors.map((c) => COLOR_MAP[c]?.name ?? c).join(' '),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [search, category, shapeFilter, colorFilter]);

  const addCurrent = useCallback(
    (defId: string) => {
      const def = PART_MAP[defId];
      if (!def) return;
      addPiece(defId, buildColor);
      showToast(`${def.pieceName} added to your build.`, 'success');
    },
    [addPiece, buildColor, showToast],
  );

  const handleSave = useCallback(() => {
    if (!pieces.length) {
      showToast('Add a piece before saving your build.', 'warn');
      return;
    }
    const id = saveEditor(captureThumbnail());
    if (id) {
      showToast(currentBuildId ? 'Build updated in My Builds.' : 'Build saved to My Builds.', 'success');
    } else {
      showToast('Could not save the build. Check browser storage permissions.', 'warn');
    }
  }, [pieces.length, saveEditor, captureThumbnail, currentBuildId, showToast]);

  const handleNew = useCallback(() => {
    if (pieces.length && !window.confirm('Start a new build? Unsaved changes will be lost.')) return;
    newBuild();
    showToast('Started a fresh build.', 'info');
  }, [pieces.length, newBuild, showToast]);

  const moveCamera = useCallback((key: ViewKey) => {
    setCameraKey((k) => {
      const next = k + 1;
      const view = CAMERA_VIEWS[key];
      setCameraCommand({ key: next, position: view.position, target: view.target });
      return next;
    });
  }, []);

  // Keyboard shortcuts for fast building.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = event.metaKey || event.ctrlKey;
      const lower = event.key.toLowerCase();
      if (mod && lower === 'z') {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && lower === 'y') {
        event.preventDefault();
        redo();
        return;
      }
      if (mod && lower === 'd') {
        event.preventDefault();
        duplicateSelected();
        return;
      }
      if (mod && lower === 's') {
        event.preventDefault();
        handleSave();
        return;
      }
      if (!selectedId) return;
      if (event.key === 'Delete' || event.key === 'Backspace') {
        event.preventDefault();
        deleteSelected();
      } else if (lower === 'r') {
        rotateSelected(event.shiftKey ? -1 : 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        nudgeSelected(0, 0, -1);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        nudgeSelected(0, 0, 1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        nudgeSelected(-1, 0, 0);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        nudgeSelected(1, 0, 0);
      } else if (event.key === 'Escape') {
        selectPiece(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    selectedId,
    undo,
    redo,
    duplicateSelected,
    deleteSelected,
    rotateSelected,
    nudgeSelected,
    selectPiece,
    handleSave,
  ]);

  const selectedDef = selectedPiece ? PART_MAP[selectedPiece.defId] : null;
  const hasActiveFilters = Boolean(search || category !== 'All' || shapeFilter !== 'all' || colorFilter);

  return (
    <div className="blocks-page">
      <aside className="panel library-panel">
        <div className="panel-head">
          <div>
            <h1 className="page-title">Blocks</h1>
            <p className="page-sub">Find a sample piece and add it to your 3D build.</p>
          </div>
        </div>

        <div className="search-box">
          <Search size={16} aria-hidden />
          <input
            type="search"
            aria-label="Search pieces"
            placeholder="Search pieces, shapes or colours…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search ? (
            <button className="icon-ghost" aria-label="Clear search" onClick={() => setSearch('')}>
              <X size={14} />
            </button>
          ) : null}
        </div>

        <div className="filter-block">
          <span className="filter-label">Category</span>
          <div className="chip-row">
            {['All', ...PART_CATEGORIES].map((cat) => (
              <button
                key={cat}
                className={`chip ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-block">
          <span className="filter-label">Shape</span>
          <div className="chip-row">
            {SHAPES.map((shape) => (
              <button
                key={shape.id}
                className={`chip ${shapeFilter === shape.id ? 'active' : ''}`}
                onClick={() => setShapeFilter(shape.id)}
              >
                {shape.label}
              </button>
            ))}
          </div>
        </div>

        <div className="filter-block">
          <span className="filter-label">Colour</span>
          <div className="swatch-row">
            <button
              className={`swatch swatch-all ${colorFilter === null ? 'active' : ''}`}
              aria-label="Show all colours"
              title="All colours"
              onClick={() => setColorFilter(null)}
            >
              All
            </button>
            {COLORS.map((color) => (
              <button
                key={color.id}
                className={`swatch ${colorFilter === color.id ? 'active' : ''}`}
                style={{ background: color.hex }}
                aria-label={color.name}
                title={color.name}
                onClick={() => {
                  setBuildColor(color.id);
                  setColorFilter(color.id);
                }}
              />
            ))}
          </div>
          <p className="filter-note">
            New pieces use <strong>{buildColorName}</strong>
            {colorFilter ? ' · showing pieces available in this colour.' : '.'}
          </p>
        </div>

        <div className="preview-card">
          <div className="preview-stage">
            <PartStage def={previewDef} color={buildColorHex} className="preview-canvas" />
            <span className="sample-badge">Sample</span>
          </div>
          <div className="preview-meta">
            <strong>{previewDef.pieceName}</strong>
            <span>{previewDef.category}</span>
          </div>
          <button className="btn primary full" onClick={() => addCurrent(previewDef.id)}>
            <Plus size={16} /> Add to build
          </button>
        </div>

        <div className="library-grid-head">
          <span>
            <Eye size={14} aria-hidden /> {filtered.length} {filtered.length === 1 ? 'piece' : 'pieces'}
          </span>
          {hasActiveFilters ? (
            <button
              className="link-btn"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setShapeFilter('all');
                setColorFilter(null);
              }}
            >
              Reset filters
            </button>
          ) : null}
        </div>

        <div className="part-grid" role="list" aria-label="Sample pieces">
          {filtered.map((def) => (
            <article
              key={def.id}
              role="listitem"
              className={`part-card ${previewId === def.id ? 'selected' : ''}`}
            >
              <button
                className="part-card-main"
                onClick={() => setPreviewId(def.id)}
                aria-label={`Preview ${def.pieceName}`}
                title={`Preview ${def.pieceName}`}
              >
                <div className="part-art">
                  <IsoBrick def={def} color={buildColorHex} />
                </div>
                <div className="part-info">
                  <strong>{def.pieceName}</strong>
                  <span>{def.category}</span>
                </div>
              </button>
              <button
                className="part-add"
                aria-label={`Add ${def.pieceName} to build`}
                title={`Add ${def.pieceName} to build`}
                onClick={() => {
                  setPreviewId(def.id);
                  addCurrent(def.id);
                }}
              >
                <Plus size={16} />
              </button>
            </article>
          ))}
          {!filtered.length ? (
            <div className="empty-note">
              <Box size={22} aria-hidden />
              <p>No sample pieces match these filters.</p>
              <button
                className="btn ghost"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                  setShapeFilter('all');
                  setColorFilter(null);
                }}
              >
                Reset filters
              </button>
            </div>
          ) : null}
        </div>

        <p className="sample-note">
          <Info size={14} aria-hidden />
          <span>
            All pieces are original <strong>BuildLego sample models</strong>, not official LEGO parts.
          </span>
        </p>
      </aside>

      <section className="editor-col">
        <div className="panel editor-topbar">
          <div className="build-name">
            <input
              aria-label="Build name"
              value={buildName}
              maxLength={48}
              onChange={(event) => setBuildName(event.target.value)}
              placeholder="Name your build"
            />
            <span className="save-state">
              {currentBuildId ? 'Saved build · edits not saved yet' : 'New build'}
            </span>
          </div>
          <div className="toolbar-actions">
            <button className="icon-btn" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}>
              <Undo2 size={18} />
            </button>
            <button
              className="icon-btn"
              aria-label="Redo"
              title="Redo (Ctrl+Shift+Z)"
              disabled={!canRedo}
              onClick={redo}
            >
              <Redo2 size={18} />
            </button>
            <span className="snap-chip" title="Pieces snap to the 1-stud grid">
              <Magnet size={15} aria-hidden /> Grid snap: 1 stud
            </span>
            <button className="btn ghost" onClick={handleNew}>
              New
            </button>
            <button className="btn primary" onClick={handleSave}>
              <Save size={16} /> Save build
            </button>
          </div>
        </div>

        <div className="panel editor-stage">
          <StudioScene
            pieces={pieces}
            selectedId={selectedId}
            onSelect={selectPiece}
            onMovePiece={movePiece}
            snap
            interactive
            cameraCommand={cameraCommand}
            onCanvasReady={registerCanvas}
          />

          <div className="stage-views" role="group" aria-label="Camera views">
            <span className="stage-views-label">
              <Camera size={14} aria-hidden /> View
            </span>
            {VIEW_BUTTONS.map((view) => (
              <button key={view.key} className="view-btn" onClick={() => moveCamera(view.key)}>
                {view.label}
              </button>
            ))}
          </div>

          <div className="stage-hint">
            Drag a piece to move it · drag empty space to orbit · scroll to zoom · right-drag to pan
          </div>

          {pieces.length === 0 ? (
            <div className="empty-overlay">
              <div className="empty-card">
                <div className="empty-art" aria-hidden>
                  <IsoBrick def={PART_MAP['brick-2x4']} color="#E3000B" />
                </div>
                <h2>Start building</h2>
                <p>Drop in a sample brick, or open a set for step-by-step inspiration.</p>
                <div className="empty-actions">
                  <button className="btn primary" onClick={() => addCurrent('brick-2x4')}>
                    <Plus size={16} /> Add 2×4 brick
                  </button>
                  <button className="btn ghost" onClick={() => navigate('sets')}>
                    <FolderOpen size={16} /> Browse sets
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        <div className="editor-statusbar">
          <span>
            <Layers size={14} aria-hidden /> {pieces.length} {pieces.length === 1 ? 'piece' : 'pieces'}
          </span>
          <span className="status-dot" aria-hidden />
          <span>Sample pieces only · not official LEGO parts</span>
          <span className="status-spacer" />
          <span className="shortcut-hint">Click a piece to select · R rotates · Del deletes</span>
        </div>
      </section>

      <aside className="panel inspector-panel">
        <div className="inspector-head">
          <div className="inspector-title">
            {selectedPiece ? <MousePointer2 size={16} aria-hidden /> : <Layers size={16} aria-hidden />}
            {selectedPiece ? 'Selected piece' : 'Your build'}
          </div>
          {selectedPiece ? (
            <button className="icon-ghost" aria-label="Deselect piece" onClick={() => selectPiece(null)}>
              <X size={15} />
            </button>
          ) : null}
        </div>

        {selectedPiece && selectedDef ? (
          <div className="selection-body">
            <div className="selected-card">
              <div className="selected-art">
                <IsoBrick def={selectedDef} color={colorHex(selectedPiece.color)} />
              </div>
              <div className="selected-meta">
                <strong>{selectedDef.pieceName}</strong>
                <span className="sample-badge inline">Sample piece</span>
              </div>
            </div>

            <div className="field">
              <span className="field-label">Colour</span>
              <div className="swatch-row">
                {COLORS.map((color) => (
                  <button
                    key={color.id}
                    className={`swatch ${selectedPiece.color === color.id ? 'active' : ''}`}
                    style={{ background: color.hex }}
                    aria-label={`Recolour ${color.name}`}
                    title={color.name}
                    onClick={() => updatePiece(selectedPiece.id, { color: color.id })}
                  />
                ))}
              </div>
            </div>

            <div className="field">
              <span className="field-label">Rotation · {selectedPiece.rotation}°</span>
              <div className="btn-row">
                <button className="btn ghost" onClick={() => rotateSelected(-1)}>
                  <RotateCcw size={15} /> −90°
                </button>
                <button className="btn ghost" onClick={() => rotateSelected(1)}>
                  <RotateCw size={15} /> +90°
                </button>
              </div>
            </div>

            <div className="field">
              <span className="field-label">Move on grid · 1 stud steps</span>
              <div className="nudge-wrap">
                <div className="nudge-pad">
                  <button
                    className="nudge-btn up"
                    aria-label="Move piece forward"
                    title="Forward"
                    onClick={() => nudgeSelected(0, 0, -1)}
                  >
                    <ArrowUp size={17} />
                  </button>
                  <button
                    className="nudge-btn left"
                    aria-label="Move piece left"
                    title="Left"
                    onClick={() => nudgeSelected(-1, 0, 0)}
                  >
                    <ArrowLeft size={17} />
                  </button>
                  <div className="nudge-center" aria-hidden>
                    <MousePointer2 size={15} />
                  </div>
                  <button
                    className="nudge-btn right"
                    aria-label="Move piece right"
                    title="Right"
                    onClick={() => nudgeSelected(1, 0, 0)}
                  >
                    <ArrowRight size={17} />
                  </button>
                  <button
                    className="nudge-btn down"
                    aria-label="Move piece backward"
                    title="Backward"
                    onClick={() => nudgeSelected(0, 0, 1)}
                  >
                    <ArrowDown size={17} />
                  </button>
                </div>
                <div className="stack-col">
                  <button
                    className="btn ghost small"
                    aria-label="Raise piece one plate"
                    onClick={() => nudgeSelected(0, 0.4, 0)}
                  >
                    <ArrowUp size={14} /> Raise
                  </button>
                  <button
                    className="btn ghost small"
                    aria-label="Lower piece one plate"
                    onClick={() => nudgeSelected(0, -0.4, 0)}
                  >
                    <ArrowDown size={14} /> Lower
                  </button>
                </div>
              </div>
            </div>

            <div className="pos-grid">
              <div>
                <small>X</small>
                <span>{selectedPiece.x}</span>
              </div>
              <div>
                <small>Y</small>
                <span>{selectedPiece.y.toFixed(1)}</span>
              </div>
              <div>
                <small>Z</small>
                <span>{selectedPiece.z}</span>
              </div>
            </div>

            <div className="btn-row">
              <button className="btn ghost" onClick={duplicateSelected}>
                <Copy size={15} /> Duplicate
              </button>
              <button className="btn danger" onClick={deleteSelected}>
                <Trash2 size={15} /> Delete
              </button>
            </div>
          </div>
        ) : (
          <p className="inspector-help">
            {pieces.length
              ? 'Click a piece in the 3D scene to select it. You can recolour, rotate, nudge, duplicate or delete it.'
              : 'Add a sample piece from the library to start building. Tap a piece in the scene to edit it.'}
          </p>
        )}

        {pieces.length > 0 ? (
          <div className="piece-list-block">
            <div className="piece-list-head">
              <span>Build pieces</span>
              <span className="count-pill">{pieces.length}</span>
            </div>
            <div className="piece-list">
              {pieces
                .slice()
                .reverse()
                .map((piece) => {
                  const def = PART_MAP[piece.defId];
                  if (!def) return null;
                  return (
                    <button
                      key={piece.id}
                      className={`piece-row ${selectedId === piece.id ? 'selected' : ''}`}
                      onClick={() => selectPiece(piece.id)}
                    >
                      <span
                        className="piece-dot"
                        style={{
                          background:
                            def.shape === 'minifig' ? colorHex(piece.color) : colorHex(piece.color),
                        }}
                      />
                      <span className="piece-row-name">{def.pieceName}</span>
                      <span className="piece-row-pos">
                        {piece.x}, {piece.y.toFixed(1)}, {piece.z}
                      </span>
                    </button>
                  );
                })}
            </div>
          </div>
        ) : null}

        <p className="sample-note compact">
          <Info size={14} aria-hidden />
          <span>Sample models only — not official LEGO parts.</span>
        </p>
      </aside>
    </div>
  );
}
