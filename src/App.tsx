import { useEffect } from 'react';
import {
  Blocks,
  BookOpenCheck,
  FolderKanban,
  Images,
  Info,
  PackageOpen,
  UserRoundPlus,
  type LucideIcon,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import BlocksPage from './pages/BlocksPage';
import TutorialsPage from './pages/TutorialsPage';
import SetsPage from './pages/SetsPage';
import MinifigCreatorPage from './pages/MinifigCreatorPage';
import GalleryPage from './pages/GalleryPage';
import MyBuildsPage from './pages/MyBuildsPage';
import type { PageId } from './types';

const NAV_ITEMS: { id: PageId; label: string; icon: LucideIcon }[] = [
  { id: 'blocks', label: 'Blocks', icon: Blocks },
  { id: 'tutorials', label: 'Tutorials', icon: BookOpenCheck },
  { id: 'sets', label: 'Sets', icon: PackageOpen },
  { id: 'minifig-creator', label: 'Minifigure Creator', icon: UserRoundPlus },
  { id: 'minifig-gallery', label: 'Minifigure Gallery', icon: Images },
  { id: 'my-builds', label: 'My Builds', icon: FolderKanban },
];

function Toasts() {
  const { toasts } = useApp();
  return (
    <div className="toast-wrap" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.tone}`}>
          {toast.message}
        </div>
      ))}
    </div>
  );
}

function Shell() {
  const { page, navigate, builds, minifigs } = useApp();

  useEffect(() => {
    window.scrollTo({ top: 0 });
    const main = document.querySelector('.main');
    if (main) main.scrollTop = 0;
  }, [page]);

  const counts: Partial<Record<PageId, number>> = {
    'minifig-gallery': minifigs.length,
    'my-builds': builds.length,
  };
  const activeLabel = NAV_ITEMS.find((item) => item.id === page)?.label ?? 'Blocks';

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="BuildLego sidebar">
        <button
          className="brand"
          onClick={() => navigate('blocks')}
          aria-label="BuildLego home — open Blocks"
        >
          <span className="brand-mark" aria-hidden>
            <i />
            <i />
            <i />
            <i />
          </span>
          <span className="brand-text">
            <strong>
              Build<span>Lego</span>
            </strong>
            <span className="brand-tag">3D Building Studio</span>
          </span>
        </button>

        <nav aria-label="Main navigation">
          <div className="nav-label">Build &amp; explore</div>
          <div className="nav-list">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={`nav-item ${page === id ? 'active' : ''}`}
                aria-current={page === id ? 'page' : undefined}
                onClick={() => navigate(id)}
              >
                <span className="nav-icon-wrap" aria-hidden>
                  <Icon size={16} />
                </span>
                <span className="nav-item-label">{label}</span>
                {counts[id] ? <span className="nav-count">{counts[id]}</span> : null}
              </button>
            ))}
          </div>
        </nav>

        <div className="sidebar-foot">
          <span className="mini-badge">
            <Info size={14} aria-hidden /> Sample library
          </span>
          <span>
            All pieces, sets and minifigures are original BuildLego sample models — not official LEGO products.
            Builds and designs stay private on this device.
          </span>
        </div>
      </aside>

      <main className="main" aria-label={`${activeLabel} workspace`}>
        {page === 'blocks' ? <BlocksPage /> : null}
        {page === 'tutorials' ? <TutorialsPage /> : null}
        {page === 'sets' ? <SetsPage /> : null}
        {page === 'minifig-creator' ? <MinifigCreatorPage /> : null}
        {page === 'minifig-gallery' ? <GalleryPage /> : null}
        {page === 'my-builds' ? <MyBuildsPage /> : null}
        <Toasts />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
