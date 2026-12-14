import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../components/StatusBadge';
import { VOTING_DURATION_PRESETS } from '../config/networks';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { computeStrictApprovalState } from '../services/contractService';
import {
  formatEth,
  formatTimeRemaining,
  getCampaignStatus,
  shortenAddress,
} from '../utils/formatters';
import { validateMilestoneForm } from '../utils/validators';

export function MilestonesPage() {
  const {
    campaigns,
    isLiveContract,
    web3Loading,
    web3Error,
    chainTimestamp,
    txBusy,
    requestMilestone,
    voteOnMilestone,
    finalizeMilestone,
    releaseFunds,
  } = useCampaigns();
  const { isConnected, isDemoMode, account } = useWallet();

  const [selectedCampaignId, setSelectedCampaignId] = useState(() => campaigns[0]?.id || 1);
  const [form, setForm] = useState({
    title: '',
    description: '',
    requestedAmount: '0.5',
    votingDurationSeconds: String(VOTING_DURATION_PRESETS[2].seconds),
  });
  const [errors, setErrors] = useState({});
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const idTimer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 15000);
    return () => clearInterval(idTimer);
  }, []);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === Number(selectedCampaignId)) || campaigns[0],
    [campaigns, selectedCampaignId]
  );

  const effectiveNow = chainTimestamp ?? now;
  const selectedStatus = selectedCampaign ? getCampaignStatus(selectedCampaign, effectiveNow) : '';
  const availableBalance = selectedCampaign
    ? selectedCampaign.availableBalance ??
      Math.max(
        0,
        Number(
          (
            selectedCampaign.amountCollected -
            selectedCampaign.totalReleased -
            Number(selectedCampaign.reservedAmount || 0)
          ).toFixed(6)
        )
      )
    : 0;
  const hasPendingMilestone = selectedCampaign
    ? selectedCampaign.milestones.some((m) => m.status === 'Pending')
    : false;
  const isCreatorOfSelected =
    isConnected &&
    selectedCampaign &&
    selectedCampaign.creator.toLowerCase() === account.toLowerCase();

  const canCreateMilestone =
    isConnected &&
    isCreatorOfSelected &&
    effectiveNow > (selectedCampaign?.deadline || 0) &&
    selectedCampaign?.amountCollected >= selectedCampaign?.goal &&
    !hasPendingMilestone &&
    availableBalance > 0;

  const handleRequestSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCampaign) return;
    const valErrors = validateMilestoneForm(form, availableBalance);
    if (Object.keys(valErrors).length > 0) {
      setErrors(valErrors);
      return;
    }
    setErrors({});
    try {
      await requestMilestone(selectedCampaign.id, form);
      setForm((prev) => ({ ...prev, title: '', description: '' }));
    } catch {
      // Toast handled in CampaignContext
    }
  };

  const allMilestones = campaigns.flatMap((campaign) =>
    campaign.milestones.map((milestone) => ({ campaign, milestone }))
  );

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="demo-pill">
            {isLiveContract
              ? 'ON-CHAIN GOVERNANCE & ESCROW DESK'
              : 'GOVERNANCE & ESCROW RELEASE DESK (SIMULATED PHASE 2)'}
          </span>
          <h1 className="page-title" style={{ marginTop: '0.45rem' }}>
            Milestone Management &amp; Voting
          </h1>
          <p className="page-subtitle">
            Creators request up to 1 active milestone at a time after funding succeeds. Contributors vote with
            contribution-weighted power under the strict &gt; 50% approval rule.
          </p>
        </div>
      </div>

      {!isDemoMode && web3Loading && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          Loading live milestones from TrustFundX smart contract...
        </div>
      )}
      {!isDemoMode && web3Error && (
        <div className="card" style={{ marginBottom: '1.25rem', borderColor: 'var(--danger)', color: 'var(--danger)' }}>
          {web3Error}
        </div>
      )}

      <div className="grid grid-2" style={{ marginBottom: '2rem', alignItems: 'start' }}>
        {/* Creator Milestone Submission Form */}
        <section className="card">
          <h2 className="section-title">Submit Milestone Spending Request (Creator)</h2>

          <div className="form-group">
            <label htmlFor="ms-campaign" className="form-label">Target Campaign</label>
            <select
              id="ms-campaign"
              className="form-select"
              value={selectedCampaign?.id || ''}
              onChange={(e) => setSelectedCampaignId(Number(e.target.value))}
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  #{c.id} — {c.title} ({getCampaignStatus(c, effectiveNow)})
                </option>
              ))}
            </select>
          </div>

          {selectedCampaign && (
            <div className="card-elevated" style={{ marginBottom: '1rem', fontSize: '0.84rem' }}>
              <div className="flex-between">
                <span>Status: <StatusBadge status={selectedStatus} /></span>
                <span>Available Balance: <strong className="mono">{formatEth(availableBalance)} tETH</strong></span>
              </div>
              <div className="text-muted" style={{ marginTop: '0.35rem' }}>
                Creator: <span className="mono">{shortenAddress(selectedCampaign.creator)}</span>
                {!isCreatorOfSelected && ' (Switch to Account 1 to test creating milestones on Campaigns #1/#2)'}
              </div>
              {hasPendingMilestone && (
                <div style={{ color: 'var(--warning)', marginTop: '0.35rem', fontWeight: 600 }}>
                  Rule #6 Active: A pending milestone already exists on this campaign. Finalize it before requesting another.
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleRequestSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="ms-title" className="form-label">Milestone Title *</label>
              <input
                id="ms-title"
                type="text"
                className="form-input"
                placeholder="e.g., Phase 3: Field Testing & Enclosure Assembly"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              />
              {errors.title && <span className="form-error">{errors.title}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="ms-desc" className="form-label">Spending Justification *</label>
              <textarea
                id="ms-desc"
                rows={3}
                className="form-textarea"
                placeholder="Itemize vendor quotes, hardware, or verifiable deliverables..."
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
              {errors.description && <span className="form-error">{errors.description}</span>}
            </div>

            <div className="grid grid-2">
              <div className="form-group">
                <label htmlFor="ms-amount" className="form-label">Requested Amount (tETH) *</label>
                <input
                  id="ms-amount"
                  type="number"
                  step="0.01"
                  min="0.001"
                  className="form-input"
                  value={form.requestedAmount}
                  onChange={(e) => setForm((p) => ({ ...p, requestedAmount: e.target.value }))}
                />
                {errors.requestedAmount && <span className="form-error">{errors.requestedAmount}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="ms-duration" className="form-label">Voting Window *</label>
                <select
                  id="ms-duration"
                  className="form-select"
                  value={form.votingDurationSeconds}
                  onChange={(e) => setForm((p) => ({ ...p, votingDurationSeconds: e.target.value }))}
                >
                  {VOTING_DURATION_PRESETS.map((preset) => (
                    <option key={preset.label} value={preset.seconds}>{preset.label}</option>
                  ))}
                </select>
                {errors.votingDurationSeconds && <span className="form-error">{errors.votingDurationSeconds}</span>}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={!canCreateMilestone || txBusy}>
              {txBusy
                ? 'Processing Request...'
                : isDemoMode
                  ? 'Submit Milestone Request (Simulated)'
                  : 'Submit Milestone Request On-Chain'}
            </button>
          </form>
        </section>

        {/* Voting Rules Quick Explainer */}
        <section className="card">
          <h2 className="section-title">Approved Governance Rules (Phase 1)</h2>
          <ul className="text-secondary" style={{ paddingLeft: '1.15rem', display: 'grid', gap: '0.55rem', fontSize: '0.9rem' }}>
            <li>
              <strong>All-Eligible Denominator (Rule #1):</strong> Votes are measured against the <em>entire</em>{' '}
              campaign eligible pool, not just wallets that show up to vote.
            </li>
            <li>
              <strong>Contribution-Weighted (Rule #2 / Decision A1):</strong> Each contributor&apos;s voting power
              equals their total contributed wei (<span className="mono">1 wei = 1 vote</span>).
            </li>
            <li>
              <strong>Strict &gt; 50% Math:</strong> Solidity enforces{' '}
              <span className="mono">yesWeight * 2 &gt; totalEligibleWeight</span>. An exact 50% split fails.
            </li>
            <li>
              <strong>Creator Excluded (Rule #3):</strong> Campaign creators cannot vote on their own milestones.
            </li>
            <li>
              <strong>One Pending Request (Rule #6):</strong> Only one active milestone vote can run per campaign.
            </li>
            <li>
              <strong>Early or Post-Deadline Finalization (Decision C1):</strong> Finalize once voting deadline passes,
              or early if strictly &gt;50% Yes or &ge;50% No is mathematically locked.
            </li>
          </ul>
        </section>
      </div>

      {/* All Milestone Requests Feed */}
      <section>
        <h2 className="section-title">All Milestone Requests ({allMilestones.length})</h2>
        <div className="grid grid-2">
          {allMilestones.map(({ campaign, milestone }) => {
            const math = computeStrictApprovalState(milestone, campaign.amountCollected);
            const myContribution = isConnected
              ? campaign.contributions
                  .filter((c) => c.contributor.toLowerCase() === account.toLowerCase())
                  .reduce((sum, c) => sum + Number(c.amount), 0)
              : 0;
            const isCreator = isConnected && campaign.creator.toLowerCase() === account.toLowerCase();
            const alreadyVoted =
              isConnected && milestone.voters.some((v) => v.voter.toLowerCase() === account.toLowerCase());
            const canVote =
              milestone.status === 'Pending' &&
              isConnected &&
              !isCreator &&
              myContribution > 0 &&
              !alreadyVoted &&
              effectiveNow <= milestone.votingDeadline;
            const canFinalize =
              milestone.status === 'Pending' &&
              (effectiveNow > milestone.votingDeadline || math.isStrictlyApproved || math.isMathematicallyRejected);

            return (
              <article key={`${campaign.id}-${milestone.id}`} className="card">
                <div className="flex-between" style={{ marginBottom: '0.45rem' }}>
                  <Link to={`/campaign/${campaign.id}`} className="text-accent" style={{ fontSize: '0.84rem', fontWeight: 600 }}>
                    Campaign #{campaign.id}: {campaign.title}
                  </Link>
                  <StatusBadge status={milestone.status} />
                </div>

                <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.05rem' }}>
                  Milestone #{milestone.id}: {milestone.title}
                </h3>
                <p className="text-secondary" style={{ fontSize: '0.86rem', margin: '0 0 0.85rem' }}>
                  {milestone.description}
                </p>

                <div className="grid grid-3" style={{ fontSize: '0.82rem', marginBottom: '0.7rem' }}>
                  <div>
                    <span className="text-muted">Amount:</span>{' '}
                    <strong className="mono">{formatEth(milestone.requestedAmount)} tETH</strong>
                  </div>
                  <div>
                    <span className="text-muted">Yes / No:</span>{' '}
                    <strong className="mono">{formatEth(milestone.yesWeight)} / {formatEth(milestone.noWeight)}</strong>
                  </div>
                  <div>
                    <span className="text-muted">Window:</span>{' '}
                    <span>{formatTimeRemaining(milestone.votingDeadline, effectiveNow)}</span>
                  </div>
                </div>

                <div className="progress-track" style={{ marginBottom: '0.4rem' }}>
                  <div className="progress-fill progress-fill--success" style={{ width: `${Math.min(100, math.yesPct)}%` }} />
                </div>

                <div className="flex-between text-muted" style={{ fontSize: '0.78rem', marginBottom: '0.8rem' }}>
                  <span>{math.yesPct.toFixed(1)}% Yes of {formatEth(campaign.amountCollected)} tETH pool</span>
                  <span>Needs &gt; {formatEth(math.thresholdEth)} tETH</span>
                </div>

                <div className="flex-row">
                  {milestone.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-success btn-sm"
                        disabled={!canVote || txBusy}
                        onClick={() => voteOnMilestone(campaign.id, milestone.id, true)}
                      >
                        Vote For ({formatEth(myContribution)} tETH)
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={!canVote || txBusy}
                        onClick={() => voteOnMilestone(campaign.id, milestone.id, false)}
                      >
                        Vote Against
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={!canFinalize || txBusy}
                        onClick={() => finalizeMilestone(campaign.id, milestone.id)}
                      >
                        Finalize
                      </button>
                    </>
                  )}

                  {milestone.status === 'Approved' && isCreator && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={txBusy}
                      onClick={() => releaseFunds(campaign.id, milestone.id)}
                    >
                      Release {formatEth(milestone.requestedAmount)} tETH
                    </button>
                  )}

                  <Link to={`/campaign/${campaign.id}`} className="btn btn-outline btn-sm">
                    Open Campaign
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
