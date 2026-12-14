import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CopyAddress } from '../components/CopyAddress';
import { ExternalLinkIcon } from '../components/Icons';
import { StatusBadge } from '../components/StatusBadge';
import { WarningBanner } from '../components/WarningBanner';
import { getSepoliaTxUrl } from '../config/networks';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { computeStrictApprovalState } from '../services/contractService';
import {
  formatEth,
  formatTimeRemaining,
  formatTimestamp,
  getCampaignStatus,
  getDeadlineDisplay,
  getProgressPercent,
  shortenAddress,
} from '../utils/formatters';
import { validateContributionAmount } from '../utils/validators';

export function CampaignDetailsPage() {
  const { id } = useParams();
  const campaignId = Number(id);
  const {
    campaigns,
    transactions,
    isLiveContract,
    web3Loading,
    web3Error,
    chainTimestamp,
    txBusy,
    contribute,
    voteOnMilestone,
    finalizeMilestone,
    releaseFunds,
    claimRefund,
  } = useCampaigns();
  const { isConnected, isDemoMode, account, chainId } = useWallet();

  const [contribAmount, setContribAmount] = useState('0.25');
  const [contribError, setContribError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const idTimer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 15000);
    return () => clearInterval(idTimer);
  }, []);

  const effectiveNow = chainTimestamp ?? now;
  const campaign = campaigns.find((c) => c.id === campaignId);
  if (!campaign) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem' }}>
          <h2>{web3Loading ? 'Loading On-Chain Campaign...' : 'Campaign Not Found'}</h2>
          <p className="text-muted">
            {web3Loading
              ? 'Querying TrustFundX smart contract...'
              : web3Error || `No campaign matches ID #${id}.`}
          </p>
          <Link to="/explore" className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
            Back to Explore
          </Link>
        </div>
      </div>
    );
  }

  const status = getCampaignStatus(campaign, effectiveNow);
  const progress = getProgressPercent(campaign.amountCollected, campaign.goal);
  const reservedAmount = Number(campaign.reservedAmount || 0);
  const availableBalance =
    campaign.availableBalance ??
    Math.max(0, Number((campaign.amountCollected - campaign.totalReleased - reservedAmount).toFixed(6)));
  const isCreator = isConnected && account.toLowerCase() === campaign.creator.toLowerCase();
  const pastDeadline = effectiveNow > campaign.deadline;
  const isFailed = status === 'Failed';

  const myContribution = isConnected
    ? campaign.contributions
        .filter((c) => c.contributor.toLowerCase() === account.toLowerCase())
        .reduce((sum, c) => sum + Number(c.amount), 0)
    : 0;
  const hasClaimedRefund =
    isConnected &&
    (campaign.refundedAddresses || []).some((addr) => addr.toLowerCase() === account.toLowerCase());

  const campaignTxs = transactions.filter((tx) => tx.campaignId === campaignId);

  const handleContribute = async (e) => {
    e.preventDefault();
    const err = validateContributionAmount(contribAmount);
    if (err) {
      setContribError(err);
      return;
    }
    setContribError('');
    try {
      await contribute(campaign.id, Number(contribAmount));
    } catch {
      // Toast handled in CampaignContext
    }
  };

  return (
    <div className="container">
      <div className="flex-between" style={{ marginBottom: '1rem' }}>
        <Link to="/explore" className="btn btn-secondary btn-sm">
          ← Back to Explore
        </Link>
        <div className="flex-row">
          {isCreator && <span className="badge badge-funded">Your Campaign</span>}
          {myContribution > 0 && (
            <span className="badge badge-active">Your Backing: {formatEth(myContribution)} tETH</span>
          )}
          <span className="demo-pill">
            {isLiveContract ? 'VERIFIED ON-CHAIN STATE' : 'SIMULATED CONTRACT STATE — PHASE 2 PREVIEW'}
          </span>
        </div>
      </div>

      <div className="details-layout">
        {/* Left / Main 2 Columns */}
        <div className="details-main">
          <section className="card">
            <div className="flex-between" style={{ marginBottom: '0.75rem' }}>
              <span className="badge badge-funded">{campaign.category}</span>
              <StatusBadge status={status} />
            </div>

            <h1 className="page-title" style={{ marginBottom: '0.6rem' }}>{campaign.title}</h1>
            <p className="text-secondary" style={{ margin: '0 0 1rem' }}>{campaign.description}</p>

            {campaign.imageUrl && !imgFailed && (
              <div style={{ marginBottom: '1rem', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                <img
                  src={campaign.imageUrl}
                  alt={campaign.title}
                  onError={() => setImgFailed(true)}
                  style={{ width: '100%', maxHeight: '280px', objectFit: 'cover', display: 'block' }}
                />
              </div>
            )}

            <div className="grid grid-4" style={{ marginBottom: '1rem' }}>
              <div className="card-elevated">
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>Goal</span>
                <div style={{ fontWeight: 800 }}>{formatEth(campaign.goal)} tETH</div>
              </div>
              <div className="card-elevated">
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>Collected</span>
                <div style={{ fontWeight: 800 }} className="text-accent">{formatEth(campaign.amountCollected)} tETH</div>
              </div>
              <div className="card-elevated">
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>Released / Reserved</span>
                <div style={{ fontWeight: 800 }}>
                  {formatEth(campaign.totalReleased)} / {formatEth(reservedAmount)} tETH
                </div>
              </div>
              <div className="card-elevated">
                <span className="text-muted" style={{ fontSize: '0.78rem' }}>Available Escrow</span>
                <div style={{ fontWeight: 800 }}>{formatEth(availableBalance)} tETH</div>
              </div>
            </div>

            <div className="flex-between" style={{ fontSize: '0.86rem', marginBottom: '0.4rem' }}>
              <span className="flex-row" style={{ gap: '0.45rem' }}>
                <span>Funding Progress: <strong>{progress}%</strong></span>
                {Number(campaign.goal) > 0 && Number(campaign.amountCollected) > Number(campaign.goal) && (
                  <span className="badge badge-completed">Goal Exceeded</span>
                )}
              </span>
              <span style={{ color: isFailed ? 'var(--danger)' : 'var(--text-muted)', fontWeight: isFailed ? 700 : 500 }}>
                {getDeadlineDisplay(campaign, effectiveNow)}
              </span>
            </div>
            <div className="progress-track" style={{ marginBottom: '0.9rem' }}>
              <div
                className={`progress-fill ${isFailed ? 'progress-fill--danger' : ''}`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>

            <div className="flex-between text-muted" style={{ fontSize: '0.82rem' }}>
              <span className="flex-row" style={{ gap: '0.35rem' }}>
                <span>Creator:</span>
                <CopyAddress address={campaign.creator} />
              </span>
              <span>Deadline: {formatTimestamp(campaign.deadline)}</span>
            </div>
          </section>

          {/* Milestones & Voting */}
          <section className="card">
            <div className="flex-between" style={{ marginBottom: '1rem' }}>
              <div>
                <h2 className="section-title" style={{ margin: 0 }}>Milestones &amp; Strict &gt;50% Voting</h2>
                <span className="text-muted" style={{ fontSize: '0.82rem' }}>
                  Eligible Voting Base: {formatEth(campaign.amountCollected)} tETH · Approval requires &gt; {formatEth(campaign.amountCollected / 2)} tETH
                </span>
              </div>
              <Link to="/milestones" className="btn btn-outline btn-sm">
                Open Milestone Desk
              </Link>
            </div>

            {campaign.milestones.length === 0 ? (
              <p className="text-muted" style={{ margin: 0 }}>
                No milestone spending requests submitted yet.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {campaign.milestones.map((m) => {
                  const math = computeStrictApprovalState(m, campaign.amountCollected);
                  const myVote = isConnected
                    ? m.voters.find((v) => v.voter.toLowerCase() === account.toLowerCase())
                    : null;
                  const alreadyVoted = Boolean(myVote);
                  const canVote =
                    m.status === 'Pending' &&
                    isConnected &&
                    !isCreator &&
                    myContribution > 0 &&
                    !alreadyVoted &&
                    effectiveNow <= m.votingDeadline;
                  const canFinalize =
                    m.status === 'Pending' &&
                    (effectiveNow > m.votingDeadline || math.isStrictlyApproved || math.isMathematicallyRejected);

                  return (
                    <div key={m.id} className="card-elevated">
                      <div className="flex-between" style={{ marginBottom: '0.5rem' }}>
                        <strong>Milestone #{m.id}: {m.title}</strong>
                        <div className="flex-row" style={{ gap: '0.35rem' }}>
                          {myVote && (
                            <span className={`badge ${myVote.support ? 'badge-completed' : 'badge-failed'}`}>
                              You Voted {myVote.support ? 'FOR' : 'AGAINST'}
                            </span>
                          )}
                          <StatusBadge status={m.status} />
                        </div>
                      </div>
                      <p className="text-secondary" style={{ fontSize: '0.88rem', margin: '0 0 0.75rem' }}>
                        {m.description}
                      </p>

                      <div className="grid grid-3" style={{ marginBottom: '0.75rem', fontSize: '0.82rem' }}>
                        <div>
                          <span className="text-muted">Requested: </span>
                          <strong className="mono">{formatEth(m.requestedAmount)} tETH</strong>
                        </div>
                        <div>
                          <span className="text-muted">Yes / No: </span>
                          <strong className="mono">
                            {formatEth(m.yesWeight)} / {formatEth(m.noWeight)} tETH
                          </strong>
                        </div>
                        <div>
                          <span className="text-muted">Voting Deadline: </span>
                          <span>{formatTimeRemaining(m.votingDeadline, effectiveNow)}</span>
                        </div>
                      </div>

                      <div className="progress-track" style={{ marginBottom: '0.45rem' }}>
                        <div className="progress-fill progress-fill--success" style={{ width: `${Math.min(100, math.yesPct)}%` }} />
                      </div>
                      <div className="flex-between text-muted" style={{ fontSize: '0.78rem', marginBottom: '0.75rem' }}>
                        <span>Yes Approval: {math.yesPct.toFixed(1)}% of total eligible base</span>
                        <span>
                          {math.isStrictlyApproved
                            ? 'Strict >50% threshold achieved'
                            : `Needs strictly > ${formatEth(math.thresholdEth)} tETH`}
                        </span>
                      </div>

                      <div className="flex-row">
                        {m.status === 'Pending' && (
                          <>
                            <button
                              type="button"
                              className="btn btn-success btn-sm"
                              disabled={!canVote || txBusy}
                              onClick={() => voteOnMilestone(campaign.id, m.id, true)}
                            >
                              Vote For (Yes)
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={!canVote || txBusy}
                              onClick={() => voteOnMilestone(campaign.id, m.id, false)}
                            >
                              Vote Against (No)
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={!canFinalize || txBusy}
                              onClick={() => finalizeMilestone(campaign.id, m.id)}
                            >
                              Finalize Result
                            </button>
                          </>
                        )}

                        {m.status === 'Approved' && isCreator && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={txBusy}
                            onClick={() => releaseFunds(campaign.id, m.id)}
                          >
                            Release {formatEth(m.requestedAmount)} tETH
                          </button>
                        )}
                      </div>

                      {m.status === 'Pending' && alreadyVoted && (
                        <div className="text-muted" style={{ fontSize: '0.78rem', marginTop: '0.45rem' }}>
                          Your wallet ({shortenAddress(account)}) has already voted on this milestone.
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Contributions & Transaction Ledger */}
          <section className="card">
            <h2 className="section-title">Contributions &amp; Transaction History</h2>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Wallet</th>
                    <th>Amount</th>
                    <th>Time</th>
                    <th>Source / Tx Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {campaignTxs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-muted">No recorded transactions for this campaign yet.</td>
                    </tr>
                  ) : (
                    campaignTxs.map((tx) => {
                      const explorerTxUrl = getSepoliaTxUrl(tx.txHash, chainId, tx.simulated);
                      return (
                        <tr key={tx.id}>
                          <td><strong>{tx.type}</strong></td>
                          <td><CopyAddress address={tx.actor} /></td>
                          <td className="mono">{formatEth(tx.amount)} tETH</td>
                          <td>{formatTimestamp(tx.timestamp)}</td>
                          <td className="mono">
                            {explorerTxUrl ? (
                              <a
                                href={explorerTxUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-accent flex-row"
                                style={{ gap: '0.3rem' }}
                              >
                                <span>{tx.txHash.slice(0, 14)}...</span>
                                <ExternalLinkIcon size={12} />
                              </a>
                            ) : (
                              <span>
                                {tx.txHash.slice(0, 14)}...{' '}
                                <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                                  ({tx.simulated ? 'Simulated' : 'Local'})
                                </span>
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right Action Sidebar */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="card">
            <h2 className="section-title">Contribute Testnet Funds</h2>
            <WarningBanner inline />

            {isCreator ? (
              <div className="card-elevated text-muted" style={{ fontSize: '0.86rem' }}>
                <strong>Creator Restriction (Rule #3):</strong> You are the campaign creator and cannot contribute to
                your own campaign. Switch test roles above to test contributing as Alice, Bob, or Dave.
              </div>
            ) : pastDeadline ? (
              <div className="card-elevated text-muted" style={{ fontSize: '0.86rem' }}>
                Fundraising deadline has expired. New contributions are closed.
              </div>
            ) : (
              <form onSubmit={handleContribute}>
                <div className="flex-row" style={{ marginBottom: '0.75rem' }}>
                  {['0.1', '0.25', '0.5', '1.0'].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className={`btn btn-sm ${contribAmount === amt ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setContribAmount(amt)}
                    >
                      {amt} tETH
                    </button>
                  ))}
                </div>

                <div className="form-group">
                  <label htmlFor="contrib-input" className="form-label">Amount (tETH)</label>
                  <input
                    id="contrib-input"
                    type="number"
                    step="0.01"
                    min="0.001"
                    className="form-input"
                    value={contribAmount}
                    onChange={(e) => setContribAmount(e.target.value)}
                  />
                  {contribError && <span className="form-error">{contribError}</span>}
                </div>

                <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={txBusy || !isConnected}>
                  {txBusy
                    ? 'Processing Transaction...'
                    : isDemoMode
                      ? 'Contribute Test ETH (Simulated)'
                      : 'Contribute Test ETH On-Chain'}
                </button>
              </form>
            )}

            <hr className="divider" />
            <div style={{ fontSize: '0.85rem' }}>
              <div className="flex-between">
                <span className="text-muted">Your Contribution:</span>
                <strong className="mono">{formatEth(myContribution)} tETH</strong>
              </div>
              <div className="flex-between" style={{ marginTop: '0.35rem' }}>
                <span className="text-muted">Your Voting Share:</span>
                <strong className="mono">
                  {campaign.amountCollected > 0
                    ? `${((myContribution / campaign.amountCollected) * 100).toFixed(1)}%`
                    : '0%'}
                </strong>
              </div>
            </div>
          </section>

          {isFailed && (
            <section className="card" style={{ borderColor: 'var(--danger)' }}>
              <h2 className="section-title" style={{ color: 'var(--danger)' }}>
                Failed Campaign — 100% Refund
              </h2>
              <p className="text-secondary" style={{ fontSize: '0.86rem', margin: '0 0 0.85rem' }}>
                This campaign missed its funding target before the deadline. Eligible contributors can claim a 100%
                test-token refund (zero platform fee).
              </p>
              {myContribution <= 0 ? (
                <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                  No refundable balance for the current wallet. Switch to Alice or Bob to test refunds.
                </div>
              ) : hasClaimedRefund ? (
                <div className="badge badge-completed">Refund Already Claimed ({formatEth(myContribution)} tETH)</div>
              ) : (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ width: '100%' }}
                  disabled={txBusy}
                  onClick={() => claimRefund(campaign.id)}
                >
                  {txBusy ? 'Processing Refund...' : `Claim ${formatEth(myContribution)} tETH Refund`}
                </button>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
