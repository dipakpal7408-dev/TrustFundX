import { Fragment, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CampaignCard } from '../components/CampaignCard';
import { CampaignFilterBar } from '../components/CampaignFilterBar';
import { ArrowRightIcon, ShieldIcon, WalletIcon } from '../components/Icons';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { getCampaignStatus } from '../utils/formatters';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Launch Campaign',
    desc: 'Creator defines a funding goal, deadline, category, and project overview stored transparently on-chain.',
  },
  {
    step: '02',
    title: 'Contribute Test ETH',
    desc: 'Backers connect MetaMask on Sepolia or Hardhat local network. Funds lock inside the smart contract escrow.',
  },
  {
    step: '03',
    title: 'Submit Milestone & Vote',
    desc: 'After funding succeeds, the creator requests 1 milestone at a time. Contributors vote with contribution-weighted power.',
  },
  {
    step: '04',
    title: 'Strict >50% Release or Refund',
    desc: 'Only >50% of the entire eligible voting base unlocks milestone funds. Missed goals unlock 100% contributor refunds.',
  },
];

export function HomePage() {
  const { campaigns, isLiveContract, chainTimestamp, web3Loading, web3Error } = useCampaigns();
  const { isConnected, isDemoMode, connectWallet } = useWallet();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const scrollToEscrow = () => {
    document.getElementById('how-escrow-works')?.scrollIntoView({ behavior: 'smooth' });
  };

  const countsByStatus = useMemo(() => {
    const counts = { All: campaigns.length };
    campaigns.forEach((c) => {
      const s = getCampaignStatus(c, chainTimestamp ?? undefined);
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [campaigns, chainTimestamp]);

  const visibleCampaigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      const s = getCampaignStatus(c, chainTimestamp ?? undefined);
      if (statusFilter !== 'All' && s !== statusFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.creator.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [campaigns, search, statusFilter, chainTimestamp]);

  return (
    <div className="container">
      <section className="hero-box" style={{ marginBottom: '2rem' }}>
        <span className="demo-pill">
          {isLiveContract ? 'VERIFIED ON-CHAIN PROTOTYPE' : 'ACADEMIC B.TECH CSE PROTOTYPE — SIMULATED PREVIEW'}
        </span>
        <h1 className="hero-title">
          Transparent Crowdfunding Governed by{' '}
          <span className="text-accent">Milestone Smart Contracts</span>
        </h1>
        <p className="text-secondary" style={{ maxWidth: '64ch', fontSize: '1.03rem', marginBottom: '1.5rem' }}>
          TrustFundX replaces blind upfront payouts with programmable Ethereum escrow. Contributors hold verifiable
          voting control over every milestone release and claim automatic 100% refunds if a campaign misses its target.
        </p>

        <div className="flex-row">
          {!isConnected ? (
            <button type="button" className="btn btn-primary" onClick={connectWallet}>
              <WalletIcon size={18} />
              Connect Wallet
            </button>
          ) : (
            <Link to="/explore" className="btn btn-primary">
              Explore Campaigns
            </Link>
          )}
          <button type="button" className="btn btn-outline" onClick={scrollToEscrow}>
            How Escrow Works
          </button>
          <Link to="/create" className="btn btn-secondary">
            Create Campaign
          </Link>
        </div>

        <div className="grid grid-3" style={{ marginTop: '1.5rem' }}>
          <div className="card-elevated">
            <strong className="text-accent">Strict &gt; 50% Rule</strong>
            <p className="text-secondary" style={{ margin: '0.25rem 0 0', fontSize: '0.86rem' }}>
              Exact integer check (<span className="mono">yes * 2 &gt; totalEligible</span>). Exact 50.00% approval fails.
            </p>
          </div>
          <div className="card-elevated">
            <strong className="text-accent">1 Pending Milestone Cap</strong>
            <p className="text-secondary" style={{ margin: '0.25rem 0 0', fontSize: '0.86rem' }}>
              Creators cannot stack overlapping requests or request more than available escrow balance.
            </p>
          </div>
          <div className="card-elevated">
            <strong className="text-accent">Pull-Based 100% Refunds</strong>
            <p className="text-secondary" style={{ margin: '0.25rem 0 0', fontSize: '0.86rem' }}>
              Zero platform fee. Missed deadline + unmet goal enables direct per-wallet refund claims.
            </p>
          </div>
        </div>
      </section>

      <section id="how-escrow-works" style={{ marginBottom: '2.25rem', scrollMarginTop: '84px' }}>
        <div className="page-header" style={{ marginBottom: '1rem' }}>
          <div>
            <h2 className="section-title">How Escrow Works</h2>
            <p className="text-secondary" style={{ margin: 0, fontSize: '0.92rem' }}>
              End-to-end decentralized escrow lifecycle enforced by Solidity rules.
            </p>
          </div>
        </div>

        <div className="workflow-row">
          {WORKFLOW_STEPS.map((item, idx) => (
            <Fragment key={item.step}>
              <div className="card workflow-step">
                <span className="badge badge-funded mono" style={{ marginBottom: '0.65rem' }}>
                  STEP {item.step}
                </span>
                <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.02rem' }}>{item.title}</h3>
                <p className="text-secondary" style={{ margin: 0, fontSize: '0.87rem' }}>
                  {item.desc}
                </p>
              </div>
              {idx < WORKFLOW_STEPS.length - 1 && (
                <div className="workflow-arrow" aria-hidden="true">
                  <ArrowRightIcon size={20} />
                </div>
              )}
            </Fragment>
          ))}
        </div>
      </section>

      <section className="grid grid-2" style={{ marginBottom: '2.25rem' }}>
        <div className="card">
          <div className="flex-row" style={{ marginBottom: '0.5rem' }}>
            <ShieldIcon size={20} />
            <h2 className="section-title" style={{ margin: 0 }}>Platform Features</h2>
          </div>
          <ul className="text-secondary" style={{ paddingLeft: '1.2rem', margin: '0.65rem 0 0', display: 'grid', gap: '0.45rem', fontSize: '0.9rem' }}>
            <li>Contribution-weighted voting (<span className="mono">1 wei = 1 vote</span>) preventing Sybil wallet splitting.</li>
            <li>Creator conflict-of-interest lock: creators cannot contribute to or vote on own campaigns.</li>
            <li>Full on-chain event audit trail for contributions, votes, releases, and refunds.</li>
            <li>Customizable UI with 6 built-in themes (Dark Premium Black &amp; Gold default) saved locally.</li>
          </ul>
        </div>

        <div className="card">
          <h2 className="section-title">Blockchain Transparency Architecture</h2>
          <p className="text-secondary" style={{ fontSize: '0.9rem', margin: '0 0 0.65rem' }}>
            Essential campaign goals, deadlines, balances, milestone approvals, and contributor weights live on the
            Ethereum testnet smart contract—never hidden inside a private database.
          </p>
          <p className="text-muted" style={{ fontSize: '0.85rem', margin: 0 }}>
            In Phase 2, campaigns below use simulated preview data (labeled clearly on every card) so you can test
            all governance workflows via the bottom-right Demo Controls pill before Phase 5–6 live blockchain wiring.
          </p>
        </div>
      </section>

      <section>
        <div className="flex-between" style={{ marginBottom: '0.85rem' }}>
          <div>
            <h2 className="section-title" style={{ margin: 0 }}>
              {isLiveContract ? 'Live Testnet Campaigns' : 'Campaigns (Simulated Demo Preview)'}
            </h2>
            <p className="text-muted" style={{ margin: '0.2rem 0 0', fontSize: '0.86rem' }}>
              Filter by escrow status or switch test roles in the bottom-right Demo Controls pill.
            </p>
          </div>
          <Link to="/explore" className="btn btn-secondary btn-sm">
            Full Explore View
          </Link>
        </div>

        <CampaignFilterBar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusChange={setStatusFilter}
          countsByStatus={countsByStatus}
        />

        {!isDemoMode && web3Loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <p className="text-muted" style={{ margin: 0 }}>Loading campaigns from Hardhat smart contract...</p>
          </div>
        ) : !isDemoMode && web3Error ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem', borderColor: 'var(--danger)' }}>
            <p style={{ color: 'var(--danger)', margin: 0 }}>{web3Error}</p>
          </div>
        ) : visibleCampaigns.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
            <p className="text-muted" style={{ margin: '0 0 0.75rem' }}>
              No campaigns match the selected filter or search.
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-3">
            {visibleCampaigns.map((campaign) => (
              <CampaignCard key={campaign.id} campaign={campaign} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
