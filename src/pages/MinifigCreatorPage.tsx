import { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Footprints,
  ImageUp,
  Info,
  Plus,
  RotateCw,
  Scissors,
  Shirt,
  Smile,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { COLORS } from '../data/catalog';
import {
  ACCESSORIES,
  EXPRESSIONS,
  HAIR_COLORS,
  HAIR_STYLES,
  SKIN_TONES,
  TORSO_STYLES,
} from '../three/MiniFigure';
import { MiniFigureStage } from '../three/StudioScene';
import { DEFAULT_MINIFIG } from '../utils/storage';
import type { MinifigDesign } from '../types';

type TabId = 'head' | 'hair' | 'torso' | 'legs' | 'accessory' | 'portrait';

const TABS: { id: TabId; label: string; icon: typeof Smile }[] = [
  { id: 'head', label: 'Head & Face', icon: Smile },
  { id: 'hair', label: 'Hair & Hat', icon: Scissors },
  { id: 'torso', label: 'Torso', icon: Shirt },
  { id: 'legs', label: 'Legs', icon: Footprints },
  { id: 'accessory', label: 'Accessory', icon: Sparkles },
  { id: 'portrait', label: 'Portrait', icon: Camera },
];

const MAX_PHOTO_BYTES = 8 * 1024 * 1024;

function freshDesign(): MinifigDesign {
  return { ...DEFAULT_MINIFIG };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('That photo could not be read. Please try another image.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

/**
 * Privacy-first portrait processing: the photo never leaves the browser.
 * It is center-cropped to a square, scaled down, and re-encoded as JPEG.
 */
async function processPortraitLocally(file: File): Promise<string> {
  const dataUrl = await readAsDataUrl(file);
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onerror = () => reject(new Error('That file does not look like a readable image.'));
    image.onload = () => {
      try {
        const size = 320;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Image processing is unavailable in this browser.');
        const side = Math.min(image.naturalWidth, image.naturalHeight);
        if (!side) throw new Error('That image appears to be empty.');
        const sx = (image.naturalWidth - side) / 2;
        const sy = (image.naturalHeight - side) / 2;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      } catch (error) {
        reject(error instanceof Error ? error : new Error('That photo could not be processed.'));
      }
    };
    image.src = dataUrl;
  });
}

export default function MinifigCreatorPage() {
  const {
    minifigs,
    editingMinifigId,
    saveMinifig,
    startEditMinifig,
    deleteMinifig,
    placeMinifigInEditor,
    navigate,
    showToast,
  } = useApp();

  const existingOnMount = editingMinifigId
    ? minifigs.find((item) => item.id === editingMinifigId) ?? null
    : null;

  const [name, setName] = useState(existingOnMount?.name ?? 'My Minifigure');
  const [design, setDesign] = useState<MinifigDesign>(() =>
    existingOnMount ? { ...existingOnMount.design } : freshDesign(),
  );
  const [tab, setTab] = useState<TabId>('head');
  const [autoRotate, setAutoRotate] = useState(true);

  const [consent, setConsent] = useState(false);
  const [pendingPortrait, setPendingPortrait] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const editingExisting =
    editingMinifigId && minifigs.some((item) => item.id === editingMinifigId)
      ? minifigs.find((item) => item.id === editingMinifigId) ?? null
      : null;

  const patch = (partial: Partial<MinifigDesign>) => setDesign((prev) => ({ ...prev, ...partial }));

  const resetForNew = () => {
    setDesign(freshDesign());
    setName('My Minifigure');
    setPendingPortrait(null);
    setPhotoError(null);
    setConsent(false);
    setTab('head');
    startEditMinifig(null);
  };

  const handleNew = () => {
    if (editingExisting && !window.confirm('Start a new minifigure? Unsaved edits to this one will be lost.')) {
      return;
    }
    resetForNew();
    showToast('Started a new minifigure.', 'info');
  };

  const handleSave = () => {
    const saved = saveMinifig(name, design);
    if (saved) setName(saved.name);
  };

  const handleDelete = () => {
    if (!editingExisting) return;
    if (!window.confirm(`Delete “${editingExisting.name}” and its approved portrait permanently?`)) return;
    deleteMinifig(editingExisting.id);
    resetForNew();
  };

  const handleConsentChange = (checked: boolean) => {
    setConsent(checked);
    if (!checked) {
      // Revoking permission discards any unapproved photo and removes an applied portrait.
      setPendingPortrait(null);
      setPhotoError(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (design.portrait) {
        patch({ portrait: null });
        showToast('Permission revoked — the portrait was removed.', 'info');
      }
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    if (!consent) {
      setPhotoError('Please confirm you have permission to use this photo first.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setPhotoError('Please choose an image file (PNG, JPEG or WebP).');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      setPhotoError('That photo is larger than 8 MB. Please choose a smaller image.');
      return;
    }
    setPhotoBusy(true);
    setPhotoError(null);
    try {
      const processed = await processPortraitLocally(file);
      setPendingPortrait(processed);
    } catch (error) {
      setPendingPortrait(null);
      setPhotoError(error instanceof Error ? error.message : 'That photo could not be processed.');
    } finally {
      setPhotoBusy(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const approvePortrait = () => {
    if (!pendingPortrait || !consent) return;
    patch({ portrait: pendingPortrait });
    setPendingPortrait(null);
    showToast('Portrait approved and applied to your minifigure.', 'success');
  };

  const discardPortrait = () => {
    setPendingPortrait(null);
    setPhotoError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast('Photo discarded. Nothing was saved.', 'info');
  };

  const removePortrait = () => {
    patch({ portrait: null });
    setPendingPortrait(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast(editingExisting ? 'Portrait removed — save changes to keep it deleted.' : 'Portrait removed.', 'info');
  };

  const currentColorName = (hex: string) => COLORS.find((c) => c.hex === hex)?.name ?? hex;
  const hairColorName = HAIR_COLORS.find((c) => c.hex === design.hairColor)?.name ?? design.hairColor;

  return (
    <div className="page creator-page">
      <header className="page-header">
        <div>
          <span className="page-eyebrow">Custom character studio</span>
          <h1 className="page-title">Minifigure Creator</h1>
          <p className="page-sub">
            Pick a head, expression, hair, torso, legs and accessory — then preview your character live in 3D.
            Add an optional portrait with explicit permission, previewed and approved before use.
          </p>
        </div>
        <div className="page-actions">
          <button
            className="btn ghost"
            onClick={() => {
              startEditMinifig(null);
              navigate('minifig-gallery');
            }}
          >
            <UserRound size={15} /> Open private gallery
          </button>
          <button className="btn ghost" onClick={handleNew}>
            <Plus size={15} /> New minifigure
          </button>
        </div>
      </header>

      <div className="creator-layout">
        <section className="panel creator-preview" aria-label="Minifigure 3D preview">
          <div className="creator-preview-head">
            <span className="inspector-title">
              <Sparkles size={16} aria-hidden /> 3D preview
            </span>
            <button
              className="btn ghost small"
              onClick={() => setAutoRotate((v) => !v)}
              aria-pressed={autoRotate}
            >
              <RotateCw size={13} /> {autoRotate ? 'Spin on' : 'Spin off'}
            </button>
          </div>
          <div className="creator-stage-wrap">
            <MiniFigureStage design={design} autoRotate={autoRotate} interactive />
            {design.portrait ? <span className="portrait-flag">Portrait applied</span> : null}
          </div>

          <div className="creator-name">
            <label htmlFor="minifig-name" className="option-label">
              Minifigure name
            </label>
            <input
              id="minifig-name"
              className="text-input"
              value={name}
              maxLength={60}
              placeholder="My Minifigure"
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="creator-actions">
            <button className="btn primary" onClick={handleSave}>
              <Check size={16} /> {editingExisting ? 'Save changes' : 'Save to gallery'}
            </button>
            <button
              className="btn blue"
              onClick={() => placeMinifigInEditor(design, name.trim() || 'My Minifigure')}
            >
              <Footprints size={15} /> Place in build
            </button>
          </div>
          {editingExisting ? (
            <div className="creator-secondary-actions">
              <span className="editing-note">Editing saved design: {editingExisting.name}</span>
              <button className="btn danger small" onClick={handleDelete}>
                <Trash2 size={13} /> Delete design
              </button>
            </div>
          ) : null}
          <div className="privacy-chip">
            <Info size={14} aria-hidden />
            <span>
              Private to this device. Saved designs and approved portraits stay in this browser and are never
              uploaded.
            </span>
          </div>
        </section>

        <section className="panel creator-options" aria-label="Minifigure options">
          <div className="tab-row" role="tablist" aria-label="Customise minifigure">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                className={`tab-btn ${tab === id ? 'active' : ''}`}
                onClick={() => setTab(id)}
              >
                <Icon size={14} aria-hidden /> {label}
              </button>
            ))}
          </div>

          <div className="option-scroll" role="tabpanel">
            {tab === 'head' ? (
              <>
                <div className="option-group">
                  <span className="option-label">Head colour · {SKIN_TONES.find((t) => t.id === design.headColor)?.name}</span>
                  <div className="swatch-row">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone.id}
                        className={`swatch ${design.headColor === tone.id ? 'active' : ''}`}
                        style={{ background: tone.hex }}
                        aria-label={`Head colour ${tone.name}`}
                        aria-pressed={design.headColor === tone.id}
                        title={tone.name}
                        onClick={() => patch({ headColor: tone.id })}
                      />
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <span className="option-label">Expression</span>
                  <div className="option-grid">
                    {EXPRESSIONS.map((expression) => (
                      <button
                        key={expression.id}
                        className={`option-btn ${design.expression === expression.id ? 'active' : ''}`}
                        aria-pressed={design.expression === expression.id}
                        onClick={() => patch({ expression: expression.id })}
                      >
                        {expression.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="option-hint">
                  {design.portrait
                    ? 'An approved portrait is applied to the head. Remove it in the Portrait tab to use painted expressions.'
                    : 'Classic painted expressions are printed on the minifigure head. Add a portrait in the Portrait tab if you prefer.'}
                </div>
              </>
            ) : null}

            {tab === 'hair' ? (
              <>
                <div className="option-group">
                  <span className="option-label">Hair or headwear</span>
                  <div className="option-grid">
                    {HAIR_STYLES.map((style) => (
                      <button
                        key={style.id}
                        className={`option-btn ${design.hairStyle === style.id ? 'active' : ''}`}
                        aria-pressed={design.hairStyle === style.id}
                        onClick={() => patch({ hairStyle: style.id })}
                      >
                        {style.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <span className="option-label">
                    {design.hairStyle === 'none' ? 'Hair colour (pick a style first)' : `Hair colour · ${hairColorName}`}
                  </span>
                  <div className={`swatch-row ${design.hairStyle === 'none' ? 'dimmed' : ''}`}>
                    {HAIR_COLORS.map((color) => (
                      <button
                        key={color.id}
                        className={`swatch ${design.hairColor === color.hex ? 'active' : ''}`}
                        style={{ background: color.hex }}
                        aria-label={`Hair colour ${color.name}`}
                        aria-pressed={design.hairColor === color.hex}
                        title={color.name}
                        onClick={() => patch({ hairColor: color.hex, hairStyle: design.hairStyle === 'none' ? 'short' : design.hairStyle })}
                      />
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            {tab === 'torso' ? (
              <>
                <div className="option-group">
                  <span className="option-label">Torso print</span>
                  <div className="option-grid">
                    {TORSO_STYLES.map((style) => (
                      <button
                        key={style.id}
                        className={`option-btn ${design.torsoStyle === style.id ? 'active' : ''}`}
                        aria-pressed={design.torsoStyle === style.id}
                        onClick={() => patch({ torsoStyle: style.id })}
                      >
                        {style.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <span className="option-label">Torso colour · {currentColorName(design.torsoColor)}</span>
                  <div className="swatch-row">
                    {COLORS.map((color) => (
                      <button
                        key={color.id}
                        className={`swatch ${design.torsoColor === color.hex ? 'active' : ''}`}
                        style={{ background: color.hex }}
                        aria-label={`Torso colour ${color.name}`}
                        aria-pressed={design.torsoColor === color.hex}
                        title={color.name}
                        onClick={() => patch({ torsoColor: color.hex })}
                      />
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            {tab === 'legs' ? (
              <div className="option-group">
                <span className="option-label">Leg colour · {currentColorName(design.legColor)}</span>
                <div className="swatch-row">
                  {COLORS.map((color) => (
                    <button
                      key={color.id}
                      className={`swatch ${design.legColor === color.hex ? 'active' : ''}`}
                      style={{ background: color.hex }}
                      aria-label={`Leg colour ${color.name}`}
                      aria-pressed={design.legColor === color.hex}
                      title={color.name}
                      onClick={() => patch({ legColor: color.hex })}
                    />
                  ))}
                </div>
                <div className="option-hint">Classic minifigure hips and legs — colour them to match any outfit.</div>
              </div>
            ) : null}

            {tab === 'accessory' ? (
              <>
                <div className="option-group">
                  <span className="option-label">Accessory</span>
                  <div className="option-grid">
                    {ACCESSORIES.map((item) => (
                      <button
                        key={item.id}
                        className={`option-btn ${design.accessory === item.id ? 'active' : ''}`}
                        aria-pressed={design.accessory === item.id}
                        onClick={() => patch({ accessory: item.id })}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="option-group">
                  <span className="option-label">
                    {design.accessory === 'none'
                      ? 'Accessory colour (pick an accessory first)'
                      : `Accessory colour · ${currentColorName(design.accessoryColor)}`}
                  </span>
                  <div className={`swatch-row ${design.accessory === 'none' ? 'dimmed' : ''}`}>
                    {COLORS.map((color) => (
                      <button
                        key={color.id}
                        className={`swatch ${design.accessoryColor === color.hex ? 'active' : ''}`}
                        style={{ background: color.hex }}
                        aria-label={`Accessory colour ${color.name}`}
                        aria-pressed={design.accessoryColor === color.hex}
                        title={color.name}
                        onClick={() => patch({ accessoryColor: color.hex })}
                      />
                    ))}
                  </div>
                </div>
              </>
            ) : null}

            {tab === 'portrait' ? (
              <>
                <div className="portrait-box">
                  <div className="portrait-title">
                    <ImageUp size={17} aria-hidden />
                    <span>Add a face portrait</span>
                  </div>
                  <p className="portrait-copy">
                    Optional. Upload a photo only if you have permission to use it. Processing happens privately
                    in your browser: the image is center-cropped into a small square and re-encoded on this
                    device. Nothing is uploaded, and nothing is used until you approve the preview.
                  </p>
                  <label className="consent-row">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(event) => handleConsentChange(event.target.checked)}
                    />
                    <span>
                      I have permission to use this photo. It is processed privately on this device and never
                      uploaded.
                    </span>
                  </label>

                  <input
                    ref={fileInputRef}
                    id="portrait-upload"
                    className="visually-hidden"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label="Upload portrait photo"
                    disabled={!consent || photoBusy}
                    onChange={(event) => void handleFile(event.target.files?.[0])}
                  />
                  <div className="portrait-actions">
                    <label
                      htmlFor="portrait-upload"
                      className={`btn ghost upload-btn ${!consent || photoBusy ? 'is-disabled' : ''}`}
                      aria-disabled={!consent || photoBusy}
                    >
                      <Upload size={15} /> {photoBusy ? 'Processing privately…' : 'Choose photo'}
                    </label>
                    {!consent ? (
                      <span className="upload-hint">Confirm permission to enable uploads.</span>
                    ) : null}
                  </div>
                  {photoError ? (
                    <div className="photo-error" role="alert">
                      {photoError}
                    </div>
                  ) : null}
                  <div className="portrait-previews">
                    {pendingPortrait ? (
                      <figure className="portrait-figure">
                        <div className="portrait-thumb pending">
                          <img src={pendingPortrait} alt="Processed portrait awaiting approval" />
                        </div>
                        <figcaption>Pending your approval</figcaption>
                      </figure>
                    ) : null}
                    {design.portrait ? (
                      <figure className="portrait-figure">
                        <div className="portrait-thumb approved">
                          <img src={design.portrait} alt="Approved portrait in use" />
                        </div>
                        <figcaption>
                          <Check size={12} aria-hidden /> Approved & in use
                        </figcaption>
                      </figure>
                    ) : null}
                  </div>
                  {pendingPortrait ? (
                    <div className="portrait-actions">
                      <button className="btn primary small" onClick={approvePortrait}>
                        <Check size={14} /> Approve & use portrait
                      </button>
                      <button className="btn danger small" onClick={discardPortrait}>
                        <Trash2 size={14} /> Discard photo
                      </button>
                    </div>
                  ) : null}
                  {design.portrait ? (
                    <div className="portrait-actions">
                      <button className="btn ghost small" onClick={removePortrait}>
                        <Trash2 size={14} /> Remove portrait
                      </button>
                    </div>
                  ) : null}
                  {!pendingPortrait && !design.portrait ? (
                    <p className="small-print">No portrait added. Painted expressions from the Head & Face tab are used.</p>
                  ) : null}
                </div>
                <ul className="privacy-list">
                  <li>Photos are processed privately on this device and never leave the browser.</li>
                  <li>Your photo appears only after you preview and approve it.</li>
                  <li>Discarding deletes the pending photo; Remove or revoking permission deletes an applied one.</li>
                  <li>Delete a saved design from the gallery or here to erase its approved portrait too.</li>
                </ul>
              </>
            ) : null}
          </div>
        </section>
      </div>

      <p className="small-print">
        BuildLego minifigures are original sample designs inspired by classic building figures — not official LEGO
        products. Saved designs and portraits remain private to this browser.
      </p>
    </div>
  );
}
