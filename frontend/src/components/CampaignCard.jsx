import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import {
  formatEth,
  getCampaignStatus,
  getDeadlineDisplay,
  getMilestoneAllocationStats,
  getProgressPercent,
} from '../utils/formatters';
import { CopyAddress } from './CopyAddress';
import { CategoryIcon } from './Icons';
import { StatusBadge } from './StatusBadge';

export function CampaignCard({ campaign }) {
  const { account, isConnected } = useWallet();
  const { isLiveContract, chainTimestamp } = useCampaigns();
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 30000);
    return () => clearInterval(timer);
  }, []);

  const effectiveNow = chainTimestamp ?? now;
  const status = getCampaignStatus(campaign, effectiveNow);
  const progress = getProgressPercent(campaign.amountCollected, campaign.goal);
  const goalExceeded = Number(campaign.goal) > 0 && Number(campaign.amountCollected) > Number(campaign.goal);
  const deadlineText = getDeadlineDisplay(campaign, effectiveNow);
  const isFailed = status === 'Failed';
  const isCompleted = status === 'Completed';
  const seg = getMilestoneAllocationStats(campaign);

  const lower = account ? account.toLowerCase() : '';
  const isCreator = isConnected && campaign.creator.toLowerCase() === lower;
  const myContribution = isConnected
    ? campaign.contributions
        .filter((c) => c.contributor.toLowerCase() === lower)
        .reduce((sum, c) => sum + Number(c.amount), 0)
    : 0;

  const pendingMilestone = (campaign.milestones || []).find((m) => m.status === 'Pending');
  const myVote =
    pendingMilestone && isConnected
      ? pendingMilestone.voters.find((v) => v.voter.toLowerCase() === lower)
      : null;

  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
      <div className="card-category-header">
        <span className="card-category-title">
          <CategoryIcon category={campaign.category} size={16} />
          <span>{campaign.category}</span>
        </span>
        <div className="flex-row" style={{ gap: '0.35rem' }}>
          <span
            className="badge"
            style={{
              fontSize: '0.68rem',
              padding: '0.16rem 0.48rem',
              background: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-muted)',
            }}
          >
            {isLiveContract ? 'On-Chain' : 'Simulated'}
          </span>
          <StatusBadge status={status} />
        </div>
      </div>

      <div>
        <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.08rem', lineHeight: 1.3 }}>
          {campaign.title}
        </h3>
        <p
          className="text-secondary"
          style={{
            margin: 0,
            fontSize: '0.87rem',
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {campaign.description}
        </p>
      </div>

      {/* Role-aware contribution & voting badges */}
      {(isCreator || myContribution > 0 || myVote) && (
        <div className="flex-row" style={{ gap: '0.35rem' }}>
          {isCreator && <span className="badge badge-funded">Your Campaign</span>}
          {myContribution > 0 && (
            <span className="badge badge-active">Backed: {formatEth(myContribution)} tETH</span>
          )}
          {myVote && (
            <span className={`badge ${myVote.support ? 'badge-completed' : 'badge-failed'}`}>
              Voted {myVote.support ? 'FOR' : 'AGAINST'}
            </span>
          )}
          {pendingMilestone && myContribution > 0 && !isCreator && !myVote && (
            <span className="badge badge-pending">Vote Open</span>
          )}
        </div>
      )}

      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
        <div>
          <div className="flex-between" style={{ fontSize: '0.84rem', marginBottom: '0.35rem' }}>
            <span>
              <strong>{formatEth(campaign.amountCollected)} tETH</strong>{' '}
              <span className="text-muted">of {formatEth(campaign.goal)} tETH</span>
            </span>
            <span className="flex-row" style={{ gap: '0.35rem' }}>
              {goalExceeded && (
                <span className="badge badge-completed" style={{ fontSize: '0.68rem', padding: '0.12rem 0.45rem' }}>
                  Goal Exceeded
                </span>
              )}
              <strong className="text-accent">{progress}%</strong>
            </span>
          </div>

          <div className="progress-track" aria-label={`Funding progress ${progress}%`}>
            <div
              className={`progress-fill ${
                isFailed ? 'progress-fill--danger' : isCompleted ? 'progress-fill--success' : ''
              }`}
              style={{ width: `${Math.min(100, progress)}%` }}
            />
          </div>
        </div>

        {/* Segmented Milestone Progress Indicator */}
        <div className="milestone-seg-wrap" aria-label="Milestone escrow breakdown">
          <div className="milestone-seg-track">
            {seg.releasedPct > 0 && (
              <div
                className="milestone-seg milestone-seg--released"
                style={{ width: `${seg.releasedPct}%` }}
                title={`Released: ${formatEth(seg.releasedAmount)} tETH`}
              />
            )}
            {seg.votingPct > 0 && (
              <div
                className="milestone-seg milestone-seg--voting"
                style={{ width: `${seg.votingPct}%` }}
                title={`Voting Open: ${formatEth(seg.votingAmount)} tETH`}
              />
            )}
            {seg.lockedPct > 0 && (
              <div
                className="milestone-seg milestone-seg--locked"
                style={{ width: `${seg.lockedPct}%` }}
                title={`Locked Escrow: ${formatEth(seg.lockedAmount)} tETH`}
              />
            )}
          </div>
          <div className="milestone-legend">
            <span className="legend-dot legend-dot--released">
              Released ({seg.releasedCount})
            </span>
            <span className="legend-dot legend-dot--voting">
              Voting ({seg.votingCount})
            </span>
            <span className="legend-dot legend-dot--locked">
              Locked ({formatEth(seg.lockedAmount)} tETH)
            </span>
          </div>
        </div>

        <div className="flex-between text-muted" style={{ fontSize: '0.78rem' }}>
          <span className="flex-row" style={{ gap: '0.3rem' }}>
            <span>Creator:</span>
            <CopyAddress address={campaign.creator} />
          </span>
          <span style={{ color: isFailed ? 'var(--danger)' : undefined, fontWeight: isFailed ? 700 : 500 }}>
            {deadlineText}
          </span>
        </div>
      </div>

      <div className="flex-between" style={{ paddingTop: '0.45rem', borderTop: '1px solid var(--border-subtle)' }}>
        <span className="text-muted" style={{ fontSize: '0.78rem' }}>
          {campaign.milestones.length} milestone{campaign.milestones.length === 1 ? '' : 's'}
        </span>
        <Link to={`/campaign/${campaign.id}`} className="btn btn-primary btn-sm">
          View Details
        </Link>
      </div>
    </article>
  );
}
