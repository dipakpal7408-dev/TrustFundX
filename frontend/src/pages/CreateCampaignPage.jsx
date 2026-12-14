import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CAMPAIGN_CATEGORIES } from '../config/networks';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { validateCampaignForm } from '../utils/validators';

const DEADLINE_PRESETS = [
  { label: '5 mins (Demo)', minutes: 5 },
  { label: '1 Day', minutes: 1440 },
  { label: '7 Days', minutes: 10080 },
  { label: '14 Days', minutes: 20160 },
];

export function CreateCampaignPage() {
  const navigate = useNavigate();
  const { createCampaign, txBusy } = useCampaigns();
  const { isConnected, isDemoMode, account } = useWallet();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: CAMPAIGN_CATEGORIES[0],
    goal: '1.5',
    deadlineMinutes: '10080',
    imageUrl: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const validation = validateCampaignForm(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    try {
      const res = await createCampaign(form);
      navigate(`/campaign/${res.campaign.id}`);
    } catch (err) {
      setSubmitError(err.message || 'Unable to create campaign.');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '860px' }}>
      <div className="page-header">
        <div>
          <span className="demo-pill">
            {isDemoMode ? 'SIMULATED DEMO CREATION' : 'ON-CHAIN METAMASK TRANSACTION'}
          </span>
          <h1 className="page-title" style={{ marginTop: '0.45rem' }}>
            Create Testnet Campaign
          </h1>
          <p className="page-subtitle">
            Define your crowdfunding target and deadline. Funds remain locked until milestones pass &gt;50% approval.
          </p>
        </div>
      </div>

      <form className="card" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <div className="card-elevated" style={{ borderColor: 'var(--danger)', color: 'var(--danger)', marginBottom: '1rem' }}>
            {submitError}
          </div>
        )}

        <div className="form-group">
          <label htmlFor="camp-title" className="form-label">Campaign Title *</label>
          <input
            id="camp-title"
            type="text"
            className="form-input"
            placeholder="e.g., Campus Open-Source Weather Station"
            value={form.title}
            onChange={(e) => handleChange('title', e.target.value)}
            maxLength={100}
          />
          {errors.title && <span className="form-error">{errors.title}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="camp-desc" className="form-label">Project Description *</label>
          <textarea
            id="camp-desc"
            rows={4}
            className="form-textarea"
            placeholder="Explain project objectives, deliverables, and planned milestone breakdown..."
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            maxLength={1000}
          />
          <div className="flex-between">
            {errors.description ? (
              <span className="form-error">{errors.description}</span>
            ) : (
              <span className="form-hint">Minimum 20 characters; stored transparently for backers.</span>
            )}
            <span className="form-hint">{form.description.length}/1000</span>
          </div>
        </div>

        <div className="grid grid-2">
          <div className="form-group">
            <label htmlFor="camp-category" className="form-label">Category *</label>
            <select
              id="camp-category"
              className="form-select"
              value={form.category}
              onChange={(e) => handleChange('category', e.target.value)}
            >
              {CAMPAIGN_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            {errors.category && <span className="form-error">{errors.category}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="camp-goal" className="form-label">Funding Goal (Test ETH) *</label>
            <input
              id="camp-goal"
              type="number"
              step="0.01"
              min="0.001"
              className="form-input"
              value={form.goal}
              onChange={(e) => handleChange('goal', e.target.value)}
            />
            {errors.goal && <span className="form-error">{errors.goal}</span>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="camp-deadline" className="form-label">Fundraising Duration (Minutes from Now) *</label>
          <div className="flex-row" style={{ marginBottom: '0.5rem' }}>
            {DEADLINE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={`btn btn-sm ${
                  Number(form.deadlineMinutes) === preset.minutes ? 'btn-primary' : 'btn-secondary'
                }`}
                onClick={() => handleChange('deadlineMinutes', String(preset.minutes))}
              >
                {preset.label}
              </button>
            ))}
          </div>
          <input
            id="camp-deadline"
            type="number"
            min="5"
            className="form-input"
            value={form.deadlineMinutes}
            onChange={(e) => handleChange('deadlineMinutes', e.target.value)}
          />
          {errors.deadlineMinutes && <span className="form-error">{errors.deadlineMinutes}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="camp-image" className="form-label">Optional Cover Image URL (HTTPS or IPFS)</label>
          <input
            id="camp-image"
            type="url"
            className="form-input"
            placeholder="https://... or ipfs://... (optional)"
            value={form.imageUrl}
            onChange={(e) => handleChange('imageUrl', e.target.value)}
          />
          {errors.imageUrl && <span className="form-error">{errors.imageUrl}</span>}
          <span className="form-hint">
            Binary images are never stored on-chain; only an optional external URL reference is saved.
          </span>
        </div>

        <div className="card-elevated" style={{ marginBottom: '1.25rem', fontSize: '0.85rem' }}>
          <strong>Business Rule Reminders:</strong>
          <ul style={{ margin: '0.4rem 0 0', paddingLeft: '1.15rem' }} className="text-secondary">
            <li>Creators cannot contribute to or vote on their own campaign (Rule #3).</li>
            <li>Milestone spending requests unlock after the campaign deadline passes and funding goal is met (Decision B1).</li>
            <li>Active Creator Wallet: <span className="mono">{isConnected ? account : 'Disconnected'}</span></li>
          </ul>
        </div>

        <div className="flex-between">
          <button type="button" className="btn btn-secondary" onClick={() => navigate('/explore')}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={txBusy || !isConnected}>
            {txBusy
              ? 'Processing Transaction...'
              : isDemoMode
                ? 'Create Campaign (Simulated)'
                : 'Create Campaign On-Chain'}
          </button>
        </div>
      </form>
    </div>
  );
}
