import { useMemo, useState } from 'react';
import { Copy, FolderOpen, Pencil, Plus, Search, Trash2, UserRound, UserRoundPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MiniFigureStage } from '../three/StudioScene';

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function GalleryPage() {
  const {
    minifigs,
    navigate,
    startEditMinifig,
    duplicateMinifig,
    renameMinifig,
    deleteMinifig,
    placeMinifigInEditor,
    showToast,
  } = useApp();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = minifigs.filter((m) => !q || m.name.toLowerCase().includes(q));
    return [...list].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'oldest') return a.updatedAt - b.updatedAt;
      return b.updatedAt - a.updatedAt;
    });
  }, [minifigs, query, sort]);

  const beginRename = (id: string, name: string) => {
    setRenamingId(id);
    setRenameValue(name);
  };

  const commitRename = (id: string) => {
    const next = renameValue.trim();
    if (next) {
      renameMinifig(id, next);
      showToast(`Renamed to “${next}”.`, 'success');
    }
    setRenamingId(null);
  };

  return (
    <div className="page gallery-page">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Private · saved on this device</span>
          <h1 className="page-title">Minifigure Gallery</h1>
          <p className="page-sub">
            One private gallery for every minifigure you create. Preview in 3D, rename, edit, duplicate, place
            into a build, or delete designs any time.
          </p>
        </div>
        <div className="page-actions">
          <button
            className="btn primary"
            onClick={() => {
              startEditMinifig(null);
              navigate('minifig-creator');
            }}
          >
            <UserRoundPlus size={16} /> New minifigure
          </button>
        </div>
      </header>

      <div className="gallery-toolbar panel">
        <div className="search-box gallery-search">
          <Search size={16} aria-hidden />
          <input
            type="search"
            placeholder="Search minifigures..."
            aria-label="Search minifigures"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <select
          className="select-input"
          aria-label="Sort minifigures"
          value={sort}
          onChange={(event) => setSort(event.target.value as 'newest' | 'oldest' | 'name')}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name A–Z</option>
        </select>
        <span className="meta-pill gallery-count">
          <UserRound size={13} aria-hidden /> {visible.length} of {minifigs.length} designs
        </span>
      </div>

      {visible.length === 0 ? (
        <div className="panel empty-page">
          <div className="empty-emoji" aria-hidden>
            <UserRound size={36} />
          </div>
          <h2>{minifigs.length === 0 ? 'Your private gallery is empty' : 'No minifigures match that search'}</h2>
          <p>
            {minifigs.length === 0
              ? 'Create a minifigure with custom head, expression, hair, torso, legs and accessories. Saved designs appear here — only you can see them on this device.'
              : 'Try a different name or clear the search to see all saved designs.'}
          </p>
          {minifigs.length === 0 ? (
            <button
              className="btn primary"
              onClick={() => {
                startEditMinifig(null);
                navigate('minifig-creator');
              }}
            >
              <UserRoundPlus size={16} /> Open Minifigure Creator
            </button>
          ) : (
            <button className="btn ghost" onClick={() => setQuery('')}>
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="gallery-grid">
          {visible.map((minifig) => (
            <article className="gallery-card" key={minifig.id}>
              <div className="gallery-preview">
                <MiniFigureStage design={minifig.design} autoRotate={false} interactive />
                {minifig.design.portrait ? <span className="portrait-flag">Portrait</span> : null}
              </div>
              <div className="gallery-body">
                {renamingId === minifig.id ? (
                  <div className="rename-row">
                    <input
                      className="text-input"
                      autoFocus
                      aria-label={`Rename ${minifig.name}`}
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') commitRename(minifig.id);
                        if (event.key === 'Escape') setRenamingId(null);
                      }}
                    />
                    <button className="btn primary small" onClick={() => commitRename(minifig.id)}>
                      Save
                    </button>
                  </div>
                ) : (
                  <h3>{minifig.name}</h3>
                )}
                <div className="gallery-meta">
                  Updated {formatDate(minifig.updatedAt)} · {minifig.design.hairStyle === 'none' ? 'Bald' : 'Hair'},{' '}
                  {minifig.design.accessory === 'none' ? 'no accessory' : minifig.design.accessory}
                </div>
                <div className="gallery-actions">
                  <button
                    className="btn primary small place-btn"
                    onClick={() => placeMinifigInEditor(minifig.design, minifig.name)}
                  >
                    <FolderOpen size={14} /> Place in build
                  </button>
                  <button
                    className="btn ghost small"
                    onClick={() => startEditMinifig(minifig.id)}
                    aria-label={`Edit ${minifig.name}`}
                  >
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    className="btn ghost small"
                    onClick={() => beginRename(minifig.id, minifig.name)}
                    aria-label={`Rename ${minifig.name}`}
                  >
                    <Pencil size={13} /> Rename
                  </button>
                  <button
                    className="btn ghost small"
                    onClick={() => duplicateMinifig(minifig.id)}
                    aria-label={`Duplicate ${minifig.name}`}
                  >
                    <Copy size={13} /> Duplicate
                  </button>
                  <button
                    className="btn danger small"
                    aria-label={`Delete ${minifig.name}`}
                    onClick={() => {
                      if (window.confirm(`Delete “${minifig.name}” from your private gallery?`)) {
                        deleteMinifig(minifig.id);
                      }
                    }}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {minifigs.length > 0 ? (
        <div className="panel privacy-banner">
          <strong>Private gallery</strong>
          <span>
            Saved minifigures and approved portraits are stored only in this browser on this device. Nothing is
            uploaded or shared. Delete a design here to remove it permanently.
          </span>
        </div>
      ) : null}
    </div>
  );
}
