import { Link } from 'react-router-dom';
import { CampaignCard } from '../components/CampaignCard';
import { CopyAddress } from '../components/CopyAddress';
import { WalletIcon } from '../components/Icons';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { formatEth, formatEthFixed, formatTimestamp, shortenAddress } from '../utils/formatters';

export function ProfilePage() {
  const { campaigns, transactions, isLiveContract } = useCampaigns();
  const { isConnected, isDemoMode, account, balanceEth, network, activeAccountMeta, connectWallet, connectMetaMask } = useWallet();

  if (!isConnected) {
    return (
      <div className="container">
        <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <WalletIcon size={36} />
          <h1 className="page-title" style={{ marginTop: '0.75rem' }}>Connect Wallet to View Profile</h1>
          <p className="text-muted" style={{ maxWidth: '48ch', margin: '0.5rem auto 1.25rem' }}>
            Your created campaigns, supported projects, voting weight, and transaction history will load once a wallet
            is connected.
          </p>
          <button type="button" className="btn btn-primary" onClick={isDemoMode ? connectWallet : connectMetaMask}>
            {isDemoMode ? 'Connect Demo Wallet' : 'Connect MetaMask'}
          </button>
        </div>
      </div>
    );
  }

  const lower = account.toLowerCase();
  const createdCampaigns = campaigns.filter((c) => c.creator.toLowerCase() === lower);
  const supportedCampaigns = campaigns.filter((c) =>
    c.contributions.some((entry) => entry.contributor.toLowerCase() === lower)
  );

  const myContributions = campaigns.flatMap((c) =>
    c.contributions
      .filter((entry) => entry.contributor.toLowerCase() === lower)
      .map((entry) => ({ campaign: c, ...entry }))
  );

  const myVotes = campaigns.flatMap((c) =>
    c.milestones.flatMap((m) =>
      m.voters
        .filter((v) => v.voter.toLowerCase() === lower)
        .map((v) => ({ campaign: c, milestone: m, ...v }))
    )
  );

  const myTxs = transactions.filter((tx) => tx.actor.toLowerCase() === lower);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="demo-pill">
            {isLiveContract ? 'ON-CHAIN WALLET PROFILE' : 'SIMULATED WALLET PROFILE (PHASE 2)'}
          </span>
          <h1 className="page-title" style={{ marginTop: '0.45rem' }}>User Profile &amp; History</h1>
          <p className="page-subtitle">
            {activeAccountMeta?.roleHint || 'Connected testnet participant overview.'}
          </p>
        </div>
      </div>

      <section className="card" style={{ marginBottom: '1.75rem' }}>
        <div className="grid grid-4">
          <div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Wallet Address</span>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', wordBreak: 'break-all' }}>
              <CopyAddress address={account} showFull />
            </div>
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Test Balance</span>
            <div style={{ fontWeight: 800, fontSize: '1.2rem' }} className="text-accent">
              {formatEthFixed(balanceEth, 3)} {network.currencySymbol}
            </div>
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Campaigns Created</span>
            <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>{createdCampaigns.length}</div>
          </div>
          <div>
            <span className="text-muted" style={{ fontSize: '0.8rem' }}>Campaigns Supported</span>
            <div style={{ fontWeight: 800, fontSize: '1.2rem' }}>{supportedCampaigns.length}</div>
          </div>
        </div>
      </section>

      <section className="grid grid-2" style={{ marginBottom: '1.75rem' }}>
        <div className="card">
          <h2 className="section-title">Contribution History ({myContributions.length})</h2>
          {myContributions.length === 0 ? (
            <p className="text-muted">No contributions recorded for this wallet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Campaign</th>
                    <th>Amount</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {myContributions.map((item, idx) => (
                    <tr key={`${item.txHash}-${idx}`}>
                      <td>
                        <Link to={`/campaign/${item.campaign.id}`} className="text-accent">
                          {item.campaign.title}
                        </Link>
                      </td>
                      <td className="mono">{formatEth(item.amount)} tETH</td>
                      <td>{formatTimestamp(item.timestamp)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="section-title">Voting History ({myVotes.length})</h2>
          {myVotes.length === 0 ? (
            <p className="text-muted">No milestone votes recorded for this wallet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Milestone</th>
                    <th>Choice</th>
                    <th>Weight</th>
                  </tr>
                </thead>
                <tbody>
                  {myVotes.map((v, idx) => (
                    <tr key={`${v.campaign.id}-${v.milestone.id}-${idx}`}>
                      <td>
                        <Link to={`/campaign/${v.campaign.id}`} className="text-accent">
                          #{v.campaign.id} M{v.milestone.id}: {v.milestone.title}
                        </Link>
                      </td>
                      <td>
                        <span className={`badge ${v.support ? 'badge-completed' : 'badge-failed'}`}>
                          {v.support ? 'FOR' : 'AGAINST'}
                        </span>
                      </td>
                      <td className="mono">{formatEth(v.weight)} tETH</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className="card" style={{ marginBottom: '1.75rem' }}>
        <h2 className="section-title">Wallet Transaction History ({myTxs.length})</h2>
        {myTxs.length === 0 ? (
          <p className="text-muted">No recent transactions recorded for {shortenAddress(account)}.</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Campaign</th>
                  <th>Amount</th>
                  <th>Timestamp</th>
                  <th>Hash (Simulated)</th>
                </tr>
              </thead>
              <tbody>
                {myTxs.map((tx) => (
                  <tr key={tx.id}>
                    <td><strong>{tx.type}</strong></td>
                    <td>{tx.campaignTitle}</td>
                    <td className="mono">{formatEth(tx.amount)} tETH</td>
                    <td>{formatTimestamp(tx.timestamp)}</td>
                    <td className="mono">{tx.txHash.slice(0, 18)}...</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={{ marginBottom: '1.75rem' }}>
        <h2 className="section-title">Campaigns Created by Wallet</h2>
        {createdCampaigns.length === 0 ? (
          <div className="card text-muted">No campaigns created by this wallet.</div>
        ) : (
          <div className="grid grid-3">
            {createdCampaigns.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="section-title">Campaigns Supported by Wallet</h2>
        {supportedCampaigns.length === 0 ? (
          <div className="card text-muted">No supported campaigns for this wallet.</div>
        ) : (
          <div className="grid grid-3">
            {supportedCampaigns.map((c) => (
              <CampaignCard key={c.id} campaign={c} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
