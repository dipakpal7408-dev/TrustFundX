import { Link } from 'react-router-dom';
import { CampaignCard } from '../components/CampaignCard';
import { StatusBadge } from '../components/StatusBadge';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { formatEth, getCampaignStatus, shortenAddress } from '../utils/formatters';

export function DashboardPage() {
  const { campaigns, isLiveContract, chainTimestamp, web3Loading, web3Error } = useCampaigns();
  const { isConnected, isDemoMode, account } = useWallet();

  const totalCampaigns = campaigns.length;
  const activeCampaigns = campaigns.filter((c) => {
    const s = getCampaignStatus(c, chainTimestamp ?? undefined);
    return s === 'Active' || s === 'Goal Met (Funding Open)';
  }).length;
  const completedCampaigns = campaigns.filter((c) => {
    const s = getCampaignStatus(c, chainTimestamp ?? undefined);
    return s === 'Completed' || s === 'Funded';
  }).length;
  const totalContributions = campaigns.reduce((sum, c) => sum + Number(c.amountCollected || 0), 0);

  const createdByMe = isConnected
    ? campaigns.filter((c) => c.creator.toLowerCase() === account.toLowerCase())
    : [];
  const contributedByMe = isConnected
    ? campaigns.filter((c) =>
        c.contributions.some((entry) => entry.contributor.toLowerCase() === account.toLowerCase())
      )
    : [];

  const pendingMilestones = campaigns.flatMap((c) =>
    c.milestones
      .filter((m) => m.status === 'Pending')
      .map((m) => ({ campaign: c, milestone: m }))
  );

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="demo-pill">
            {isLiveContract ? 'LIVE CONTRACT DATA' : 'DEMO PREVIEW DATA — NOT LIVE MAINNET STATS'}
          </span>
          <h1 className="page-title" style={{ marginTop: '0.45rem' }}>
            Platform Dashboard
          </h1>
          <p className="page-subtitle">
            Real-time overview of campaigns, test contributions, wallet activity, and pending milestone votes.
          </p>
        </div>

        <div className="flex-row">
          <Link to="/create" className="btn btn-primary">
            + Create Campaign
          </Link>
          <Link to="/milestones" className="btn btn-secondary">
            Manage Milestones
          </Link>
        </div>
      </div>

      <section className="grid grid-4" style={{ marginBottom: '1.75rem' }}>
        <div className="card">
          <span className="text-muted" style={{ fontSize: '0.82rem' }}>
            {isLiveContract ? 'Total Campaigns (On-Chain)' : 'Total Campaigns (Demo)'}
          </span>
          <div className="stat-value">{totalCampaigns}</div>
          <span className="text-secondary" style={{ fontSize: '0.8rem' }}>Across all categories</span>
        </div>

        <div className="card">
          <span className="text-muted" style={{ fontSize: '0.82rem' }}>Active Fundraising</span>
          <div className="stat-value text-accent">{activeCampaigns}</div>
          <span className="text-secondary" style={{ fontSize: '0.8rem' }}>Open for test contributions</span>
        </div>

        <div className="card">
          <span className="text-muted" style={{ fontSize: '0.82rem' }}>Funded / Completed</span>
          <div className="stat-value">{completedCampaigns}</div>
          <span className="text-secondary" style={{ fontSize: '0.8rem' }}>Met goal by deadline</span>
        </div>

        <div className="card">
          <span className="text-muted" style={{ fontSize: '0.82rem' }}>Total Test Volume</span>
          <div className="stat-value">{formatEth(totalContributions)} tETH</div>
          <span className="text-secondary" style={{ fontSize: '0.8rem' }}>
            Wallet: <span className="mono">{isConnected ? shortenAddress(account) : 'Disconnected'}</span>
          </span>
        </div>
      </section>

      <section className="card" style={{ marginBottom: '1.75rem' }}>
        {!isDemoMode && web3Loading && (
          <p className="text-muted" style={{ marginBottom: '0.75rem' }}>
            Syncing live contract data from Hardhat blockchain...
          </p>
        )}
        {!isDemoMode && web3Error && (
          <p style={{ color: 'var(--danger)', marginBottom: '0.75rem' }}>{web3Error}</p>
        )}
        <div className="flex-between" style={{ marginBottom: '0.85rem' }}>
          <h2 className="section-title" style={{ margin: 0 }}>Pending Milestone Requests ({pendingMilestones.length})</h2>
          <Link to="/milestones" className="btn btn-outline btn-sm">Open Voting Desk</Link>
        </div>

        {pendingMilestones.length === 0 ? (
          <p className="text-muted" style={{ margin: 0 }}>No pending milestone requests right now.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Milestone</th>
                  <th>Requested</th>
                  <th>Yes / Eligible</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingMilestones.map(({ campaign, milestone }) => (
                  <tr key={`${campaign.id}-${milestone.id}`}>
                    <td>{campaign.title}</td>
                    <td>{milestone.title}</td>
                    <td className="mono">{formatEth(milestone.requestedAmount)} tETH</td>
                    <td className="mono">
                      {formatEth(milestone.yesWeight)} / {formatEth(campaign.amountCollected)} tETH
                    </td>
                    <td><StatusBadge status={milestone.status} /></td>
                    <td>
                      <Link to={`/campaign/${campaign.id}`} className="btn btn-primary btn-sm">
                        Inspect / Vote
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={{ marginBottom: '1.75rem' }}>
        <h2 className="section-title">Your Contributed Campaigns ({contributedByMe.length})</h2>
        {!isConnected ? (
          <div className="card text-muted">Connect a wallet to inspect campaigns you have backed.</div>
        ) : contributedByMe.length === 0 ? (
          <div className="card text-muted">This wallet has not contributed to any campaigns yet.</div>
        ) : (
          <div className="grid grid-3">
            {contributedByMe.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="section-title">Your Created Campaigns ({createdByMe.length})</h2>
        {!isConnected ? (
          <div className="card text-muted">Connect a wallet to inspect campaigns you created.</div>
        ) : createdByMe.length === 0 ? (
          <div className="card text-muted">This wallet has not created any campaigns yet.</div>
        ) : (
          <div className="grid grid-3">
            {createdByMe.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
