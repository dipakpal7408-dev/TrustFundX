import { useTheme } from '../context/ThemeContext';

export function ThemeSettingsPage() {
  const {
    savedConfig,
    activeConfig,
    resolvedThemeId,
    isPreviewing,
    presets,
    applyTheme,
    startPreview,
    commitPreview,
    cancelPreview,
    setCustomColors,
    resetTheme,
  } = useTheme();

  const activePreset = presets.find((p) => p.id === activeConfig.themeId) || presets[0];
  const primaryValue = activeConfig.customPrimary || activePreset.defaultPrimary;
  const secondaryValue = activeConfig.customSecondary || activePreset.defaultSecondary;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Theme &amp; Appearance Settings</h1>
          <p className="page-subtitle">
            Choose from 6 accessible presets, preview live before applying, or customize primary and secondary accents.
            Preferences persist in <span className="mono">localStorage</span> without affecting wallet or contract state.
          </p>
        </div>

        <button type="button" className="btn btn-secondary" onClick={resetTheme}>
          Reset to Default (Black &amp; Gold)
        </button>
      </div>

      {isPreviewing && (
        <div
          className="card-elevated flex-between"
          style={{ marginBottom: '1.5rem', borderColor: 'var(--accent-primary)' }}
          role="status"
        >
          <div>
            <strong>Live Theme Preview Active: {activePreset.name}</strong>
            <div className="text-muted" style={{ fontSize: '0.84rem' }}>
              Inspect the page and sample card below. Click Apply to save to localStorage, or Cancel to revert to{' '}
              <strong>{presets.find((p) => p.id === savedConfig.themeId)?.name}</strong>.
            </div>
          </div>
          <div className="flex-row">
            <button type="button" className="btn btn-primary btn-sm" onClick={commitPreview}>
              Apply Previewed Theme
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={cancelPreview}>
              Cancel Preview
            </button>
          </div>
        </div>
      )}

      <section style={{ marginBottom: '2rem' }}>
        <h2 className="section-title">6 Theme Presets</h2>
        <div className="grid grid-3">
          {presets.map((preset) => {
            const isSaved = savedConfig.themeId === preset.id && !isPreviewing;
            const isActivePreview = isPreviewing && activeConfig.themeId === preset.id;

            return (
              <div
                key={preset.id}
                className="card"
                style={{
                  borderColor:
                    isSaved || isActivePreview ? 'var(--accent-primary)' : 'var(--border-color)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.8rem',
                }}
              >
                <div className="flex-between">
                  <div>
                    <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{preset.name}</h3>
                    <span className="text-muted" style={{ fontSize: '0.8rem' }}>{preset.subtitle}</span>
                  </div>
                  {isSaved && <span className="badge badge-completed">Saved</span>}
                  {isActivePreview && <span className="badge badge-pending">Previewing</span>}
                </div>

                <div className="flex-row" aria-label={`${preset.name} color palette`}>
                  {preset.swatches.map((hex, i) => (
                    <span
                      key={`${preset.id}-${i}`}
                      title={hex}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '8px',
                        backgroundColor: hex,
                        border: '1px solid var(--border-color)',
                      }}
                    />
                  ))}
                </div>

                <p className="text-secondary" style={{ margin: 0, fontSize: '0.85rem', flex: 1 }}>
                  {preset.description}
                </p>

                <div className="flex-row">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => applyTheme(preset.id)}
                  >
                    Select &amp; Save
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      startPreview({
                        themeId: preset.id,
                        customPrimary: '',
                        customSecondary: '',
                      })
                    }
                  >
                    Preview
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="grid grid-2">
        <div className="card">
          <h2 className="section-title">Custom Accent Colors</h2>
          <p className="text-secondary" style={{ fontSize: '0.88rem', marginBottom: '1rem' }}>
            Override primary button/highlight and secondary accent colors while keeping base surfaces from{' '}
            <strong>{activePreset.name}</strong> (resolved as <span className="mono">{resolvedThemeId}</span>).
          </p>

          <div className="grid grid-2">
            <div className="form-group">
              <label htmlFor="primary-color-picker" className="form-label">Primary Accent Color</label>
              <div className="flex-row">
                <input
                  id="primary-color-picker"
                  type="color"
                  value={primaryValue}
                  onChange={(e) => setCustomColors(e.target.value, undefined)}
                  style={{ width: '48px', height: '38px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <span className="mono">{primaryValue}</span>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="secondary-color-picker" className="form-label">Secondary Accent Color</label>
              <div className="flex-row">
                <input
                  id="secondary-color-picker"
                  type="color"
                  value={secondaryValue}
                  onChange={(e) => setCustomColors(undefined, e.target.value)}
                  style={{ width: '48px', height: '38px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                />
                <span className="mono">{secondaryValue}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setCustomColors('', '')}
          >
            Clear Custom Color Overrides
          </button>
        </div>

        {/* Live Component Contrast Preview Box */}
        <div className="card">
          <h2 className="section-title">Interactive Component Preview</h2>
          <p className="text-muted" style={{ fontSize: '0.84rem', marginBottom: '1rem' }}>
            Verify contrast and legibility across buttons, badges, cards, and progress meters.
          </p>

          <div className="card-elevated">
            <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
              <span className="badge badge-funded">Sample Category</span>
              <span className="badge badge-completed">Approved &gt;50%</span>
            </div>
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem' }}>Sample Milestone Escrow Card</h3>
            <p className="text-secondary" style={{ fontSize: '0.84rem', margin: '0 0 0.75rem' }}>
              Demonstrates automatic text contrast on primary buttons and accent highlights.
            </p>
            <div className="progress-track" style={{ marginBottom: '0.85rem' }}>
              <div className="progress-fill" style={{ width: '72%' }} />
            </div>
            <div className="flex-row">
              <button type="button" className="btn btn-primary btn-sm">Primary Action</button>
              <button type="button" className="btn btn-outline btn-sm">Outline Action</button>
              <button type="button" className="btn btn-secondary btn-sm">Secondary</button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
