import { useMemo, useRef, useState } from 'react';
import {
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Clock,
  Lightbulb,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PART_MAP, colorHex } from '../data/catalog';
import { VIDEO_TUTORIALS, TUTORIALS, TUTORIAL_STEPS } from '../data/tutorials';
import type { PlacedPiece } from '../types';
import { StudioScene } from '../three/StudioScene';
import { IsoBrick } from '../components/BrickArt';

export default function TutorialsPage() {
  const { tutorialProgress, updateTutorialProgress, showToast } = useApp();
  const [activeId, setActiveId] = useState(TUTORIALS[0].id);
  const [stepIndex, setStepIndex] = useState(0);
  const [placed, setPlaced] = useState<PlacedPiece[]>([]);
  const [finished, setFinished] = useState(false);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const active = TUTORIALS.find((t) => t.id === activeId) ?? TUTORIALS[0];
  const step = active.steps[stepIndex];
  const lastStep = active.steps.length - 1;
  const placedIds = useMemo(() => new Set(placed.map((p) => p.id)), [placed]);
  const pending = step.pieces.filter((p) => !placedIds.has(p.id));
  const tutorialDone = finished || Boolean(tutorialProgress[active.id]?.completed);
  const totalDone = tutorialProgress[active.id]?.lastStep ?? 0;

  const selectTutorial = (id: string) => {
    if (id === activeId) return;
    setActiveId(id);
    setStepIndex(0);
    setPlaced([]);
    setFinished(false);
  };

  const placePiece = (piece: PlacedPiece) => {
    setPlaced((prev) => (prev.some((p) => p.id === piece.id) ? prev : [...prev, piece]));
  };

  const placeNext = () => {
    const next = pending[0];
    if (next) placePiece(next);
  };

  const placeAllRemaining = () => {
    if (!pending.length) return;
    setPlaced((prev) => {
      const ids = new Set(prev.map((p) => p.id));
      return [...prev, ...pending.filter((p) => !ids.has(p.id))];
    });
  };

  const restart = () => {
    setPlaced([]);
    setStepIndex(0);
    setFinished(false);
    showToast('Tutorial reset. Ready to build again.', 'info');
  };

  const goPrev = () => {
    if (stepIndex > 0) setStepIndex((i) => i - 1);
  };

  const goNext = () => {
    if (pending.length) {
      showToast('Place the glowing pieces to finish this step first.', 'warn');
      return;
    }
    if (stepIndex < lastStep) {
      updateTutorialProgress(active.id, {
        lastStep: stepIndex + 1,
        completed: Boolean(tutorialProgress[active.id]?.completed),
      });
      setStepIndex((i) => i + 1);
      return;
    }
    setFinished(true);
    updateTutorialProgress(active.id, {
      lastStep,
      completed: true,
      completedAt: Date.now(),
    });
    showToast('Tutorial complete — brilliant building!', 'success');
  };

  // Pieces placed in earlier steps that are no longer shown in this view do not
  // exist, because every piece stays in the scene once placed.
  const placedHere = step.pieces.filter((p) => placedIds.has(p.id)).length;

  return (
    <div className="page tutorials-page">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">
            <Sparkles size={13} aria-hidden /> Learn by building
          </span>
          <h1 className="page-title">Tutorials</h1>
          <p className="page-sub">
            Follow hands-on building steps that glow in 3D, or watch a quick video lesson. Everything uses
            BuildLego sample pieces.
          </p>
        </div>
        <div className="page-actions">
          <span className="meta-pill">
            <BookOpenCheck size={14} aria-hidden /> {TUTORIALS.length} interactive guides
          </span>
          <span className="meta-pill">
            <Clapperboard size={14} aria-hidden /> {VIDEO_TUTORIALS.length} video lessons
          </span>
        </div>
      </header>

      <section className="section-block" aria-labelledby="interactive-title">
        <div className="section-head">
          <h2 className="section-title" id="interactive-title">
            <BookOpenCheck size={19} aria-hidden /> Interactive step-by-step
          </h2>
          <span className="section-note">Pick a guide, then tap the glowing pieces to place them.</span>
        </div>

        <div className="tutorial-cards">
          {TUTORIALS.map((tutorial) => {
            const done = Boolean(tutorialProgress[tutorial.id]?.completed);
            const isActive = tutorial.id === activeId;
            const pieceCount = tutorial.steps.reduce((sum, s) => sum + s.pieces.length, 0);
            return (
              <button
                key={tutorial.id}
                className={`tutorial-card ${isActive ? 'active' : ''}`}
                aria-pressed={isActive}
                onClick={() => selectTutorial(tutorial.id)}
              >
                <div className="badge-row">
                  <span className="pill" style={{ background: `${tutorial.accent}26`, color: '#171717' }}>
                    {tutorial.badge}
                  </span>
                  {done ? (
                    <span className="done-tag">
                      <Check size={12} aria-hidden /> Completed
                    </span>
                  ) : (
                    <span className="pill soft">{tutorial.difficulty}</span>
                  )}
                </div>
                <h3>{tutorial.title}</h3>
                <p>{tutorial.subtitle}</p>
                <div className="tutorial-card-foot">
                  <span>
                    <Clock size={12} aria-hidden /> {tutorial.minutes} min · {tutorial.steps.length} steps
                  </span>
                  <span>{pieceCount} pieces</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="panel tutorial-builder">
          <div className="tutorial-stage">
            <StudioScene
              pieces={placed}
              ghosts={pending}
              onGhostClick={placePiece}
              interactive
              initialCamera={[10.5, 10, 13.5]}
              initialTarget={[0, 1.2, 0]}
              backgroundColor="#F3F2EB"
            />
            <div className="stage-badge">
              <span className="dot-pulse" aria-hidden />
              {pending.length
                ? `${pending.length} glowing ${pending.length === 1 ? 'piece' : 'pieces'} to place`
                : 'Step complete — move on when ready'}
            </div>
          </div>

          <div className="tutorial-panel">
            <div className="step-progress" aria-hidden>
              {active.steps.map((_, i) => (
                <span
                  key={i}
                  className={`progress-seg ${i < stepIndex || (i === stepIndex && !pending.length) ? 'done' : ''} ${
                    i === stepIndex ? 'current' : ''
                  }`}
                />
              ))}
            </div>
            <div className="step-counter">
              {active.title} · Step {stepIndex + 1} of {active.steps.length}
            </div>
            <h2>{step.title}</h2>
            <p>{step.description}</p>
            {step.tip ? (
              <div className="tip-box">
                <Lightbulb size={15} aria-hidden />
                <span>{step.tip}</span>
              </div>
            ) : null}

            <div>
              <div className="required-head">
                <span className="option-label">Pieces for this step</span>
                <span className="required-count">
                  {placedHere}/{step.pieces.length} placed
                </span>
              </div>
              <div className="required-list">
                {step.pieces.map((piece) => {
                  const def = PART_MAP[piece.defId];
                  if (!def) return null;
                  const isPlaced = placedIds.has(piece.id);
                  return (
                    <button
                      key={piece.id}
                      className={`required-row ${isPlaced ? 'placed' : ''}`}
                      disabled={isPlaced}
                      aria-label={isPlaced ? `${def.pieceName} placed` : `Place ${def.pieceName}`}
                      onClick={() => placePiece(piece)}
                    >
                      <span className="required-art">
                        <IsoBrick def={def} color={colorHex(piece.color)} />
                      </span>
                      <span className="required-name">
                        {def.pieceName}
                        <small>Sample piece</small>
                      </span>
                      <span className="required-qty">
                        {isPlaced ? <Check size={15} aria-hidden /> : <Plus size={15} aria-hidden />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {tutorialDone ? (
              <div className="completed-banner">
                <Check size={16} aria-hidden />
                <span>You completed this tutorial{finished ? ' — nice work!' : '. Build it again any time.'}</span>
              </div>
            ) : null}

            <div className="tutorial-nav">
              <button className="btn ghost" onClick={goPrev} disabled={stepIndex === 0}>
                <ChevronLeft size={16} /> Previous
              </button>
              {pending.length ? (
                <>
                  <button className="btn ghost" onClick={placeNext}>
                    <Plus size={16} /> Place piece
                  </button>
                  <button className="btn ghost" onClick={placeAllRemaining}>
                    Place all
                  </button>
                </>
              ) : null}
              <button
                className="btn primary"
                onClick={goNext}
                disabled={Boolean(pending.length)}
                title={pending.length ? 'Place the glowing pieces first' : undefined}
              >
                {stepIndex === lastStep ? (
                  <>
                    Finish tutorial <Check size={16} />
                  </>
                ) : (
                  <>
                    Next step <ChevronRight size={16} />
                  </>
                )}
              </button>
              <button className="btn ghost" onClick={restart} aria-label="Restart tutorial">
                <RotateCcw size={15} />
              </button>
            </div>
          </div>
        </div>
        <p className="small-print">
          Interactive tutorials use {TUTORIAL_STEPS} original BuildLego sample pieces across the guides — not
          official LEGO parts. Completed steps show up as you progress.
        </p>
      </section>

      <section className="section-block" aria-labelledby="video-title">
        <div className="section-head">
          <h2 className="section-title" id="video-title">
            <Clapperboard size={19} aria-hidden /> Video building tutorials
          </h2>
          <span className="section-note">Press play for a quick lesson you can follow along with.</span>
        </div>

        <div className="video-grid">
          {VIDEO_TUTORIALS.map((video) => (
            <article key={video.id} className="video-card">
              <div className="video-frame" style={{ background: video.posterAccent }}>
                <video
                  ref={(el) => {
                    videoRefs.current[video.id] = el;
                  }}
                  controls
                  playsInline
                  preload="metadata"
                  aria-label={`${video.title} video tutorial`}
                  src={video.src}
                />
              </div>
              <div className="video-body">
                <div className="badge-row">
                  <span className="pill soft">
                    <Clock size={12} aria-hidden /> {video.duration}
                  </span>
                  <span className="video-kicker">Video lesson</span>
                </div>
                <h3>{video.title}</h3>
                <p>{video.subtitle}</p>
                <div className="chapter-row">
                  {video.chapters.map((chapter) => (
                    <button
                      key={chapter.label}
                      className="chapter-btn"
                      onClick={() => {
                        const el = videoRefs.current[video.id];
                        if (!el) return;
                        el.currentTime = chapter.time;
                        void el.play().catch(() => undefined);
                      }}
                    >
                      <Play size={11} aria-hidden /> {chapter.label}
                    </button>
                  ))}
                </div>
                <ul className="takeaway-list">
                  {video.takeaways.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
