import { useMemo, useState } from 'react';
import { Blocks, Copy, FolderOpen, Hammer, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PART_MAP, colorHex } from '../data/catalog';
import { IsoBrick } from '../components/BrickArt';

function formatDate(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function MyBuildsPage() {
  const {
    builds,
    navigate,
    reopenBuild,
    renameBuild,
    duplicateBuild,
    deleteBuild,
    newBuild,
    showToast,
  } = useApp();
  const [query, setQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return builds
      .filter((b) => !q || b.name.toLowerCase().includes(q))
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [builds, query]);

  const openBuild = (id: string) => {
    reopenBuild(id);
    navigate('blocks');
  };

  const startNew = () => {
    newBuild();
    navigate('blocks');
    showToast('Started a fresh build in the 3D editor.', 'info');
  };

  const beginRename = (id: string, name: string) => {
    setRenamingId(id);
    setRenameValue(name);
  };

  const commitRename = (id: string) => {
    const next = renameValue.trim();
    if (next) {
      renameBuild(id, next);
      showToast(`Renamed to “${next}”.`, 'success');
    }
    setRenamingId(null);
  };

  return (
    <div className="page builds-page">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Saved on this device</span>
          <h1 className="page-title">My Builds</h1>
          <p className="page-sub">
            Save, rename, reopen, duplicate and delete your creations. Every build keeps its own piece layout
            ready to jump back into the 3D editor.
          </p>
        </div>
        <div className="page-actions">
          <button className="btn primary" onClick={startNew}>
            <Plus size={16} /> New build
          </button>
        </div>
      </header>

      {builds.length > 0 ? (
        <div className="gallery-toolbar panel">
          <div className="search-box gallery-search">
            <Search size={16} aria-hidden />
            <input
              type="search"
              placeholder="Search builds..."
              aria-label="Search builds"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <span className="meta-pill gallery-count">
            <Blocks size={13} aria-hidden /> {visible.length} of {builds.length} builds
          </span>
        </div>
      ) : null}

      {visible.length === 0 ? (
        <div className="panel empty-page">
          <div className="empty-emoji" aria-hidden>
            <Hammer size={36} />
          </div>
          <h2>{builds.length === 0 ? 'No builds saved yet' : 'No builds match that search'}</h2>
          <p>
            {builds.length === 0
              ? 'Head to the Blocks workspace, stack a few sample pieces, then press Save to keep your creation here.'
              : 'Try another name or clear the search to see all your builds.'}
          </p>
          {builds.length === 0 ? (
            <button className="btn primary" onClick={() => navigate('blocks')}>
              <Blocks size={16} /> Open Blocks workspace
            </button>
          ) : (
            <button className="btn ghost" onClick={() => setQuery('')}>
              Clear search
            </button>
          )}
        </div>
      ) : (
        <div className="builds-grid">
          {visible.map((build) => {
            const first = build.pieces[0];
            const firstDef = first ? PART_MAP[first.defId] : null;
            return (
              <article className="build-card" key={build.id}>
                <button
                  className="build-thumb"
                  onClick={() => openBuild(build.id)}
                  aria-label={`Open ${build.name}`}
                >
                  {build.thumbnail ? (
                    <img src={build.thumbnail} alt={`Preview of ${build.name}`} />
                  ) : (
                    <span className="placeholder">
                      {first && firstDef ? (
                        <IsoBrick def={firstDef} color={colorHex(first.color)} />
                      ) : (
                        <Blocks size={42} aria-hidden />
                      )}
                    </span>
                  )}
                </button>
                <div className="build-body">
                  {renamingId === build.id ? (
                    <div className="rename-row">
                      <input
                        className="text-input"
                        autoFocus
                        aria-label={`Rename ${build.name}`}
                        value={renameValue}
                        onChange={(event) => setRenameValue(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') commitRename(build.id);
                          if (event.key === 'Escape') setRenamingId(null);
                        }}
                      />
                      <button className="btn primary small" onClick={() => commitRename(build.id)}>
                        Save
                      </button>
                    </div>
                  ) : (
                    <h3>{build.name}</h3>
                  )}
                  <div className="build-meta">
                    {build.pieces.length} piece{build.pieces.length === 1 ? '' : 's'} · Updated{' '}
                    {formatDate(build.updatedAt)}
                  </div>
                  <div className="build-actions">
                    <button className="btn primary small" onClick={() => openBuild(build.id)}>
                      <FolderOpen size={14} /> Open
                    </button>
                    <button
                      className="btn ghost small"
                      onClick={() => beginRename(build.id, build.name)}
                      aria-label={`Rename ${build.name}`}
                    >
                      <Pencil size={13} /> Rename
                    </button>
                    <button
                      className="btn ghost small"
                      onClick={() => duplicateBuild(build.id)}
                      aria-label={`Duplicate ${build.name}`}
                    >
                      <Copy size={13} /> Duplicate
                    </button>
                    <button
                      className="btn danger small"
                      aria-label={`Delete ${build.name}`}
                      onClick={() => {
                        if (window.confirm(`Delete “${build.name}”? This cannot be undone.`)) {
                          deleteBuild(build.id);
                        }
                      }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="small-print">
        Builds are stored locally in this browser on this device. Use Save in the editor after reopening a build
        to keep changes; Duplicate creates an independent copy.
      </p>
    </div>
  );
}
