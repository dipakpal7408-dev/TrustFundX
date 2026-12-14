import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CampaignCard } from '../components/CampaignCard';
import { CampaignFilterBar } from '../components/CampaignFilterBar';
import { CAMPAIGN_CATEGORIES } from '../config/networks';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { getCampaignStatus } from '../utils/formatters';

export function ExplorePage() {
  const { campaigns, isLiveContract, chainTimestamp, web3Loading, web3Error } = useCampaigns();
  const { isDemoMode } = useWallet();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');

  const countsByStatus = useMemo(() => {
    const counts = { All: campaigns.length };
    campaigns.forEach((c) => {
      const s = getCampaignStatus(c, chainTimestamp ?? undefined);
      counts[s] = (counts[s] || 0) + 1;
    });
    return counts;
  }, [campaigns, chainTimestamp]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return campaigns
      .filter((c) => {
        const status = getCampaignStatus(c, chainTimestamp ?? undefined);
        if (statusFilter !== 'All' && status !== statusFilter) return false;
        if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          c.title.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.creator.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'deadline') return a.deadline - b.deadline;
        if (sortBy === 'most-funded') return b.amountCollected - a.amountCollected;
        if (sortBy === 'highest-goal') return b.goal - a.goal;
        return b.createdAt - a.createdAt;
      });
  }, [campaigns, search, statusFilter, categoryFilter, sortBy, chainTimestamp]);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <span className="demo-pill">
            {isLiveContract ? 'ON-CHAIN VERIFIED CAMPAIGNS' : 'SIMULATED DEMO CAMPAIGNS (PHASE 2)'}
          </span>
          <h1 className="page-title" style={{ marginTop: '0.4rem' }}>Explore Campaigns</h1>
          <p className="page-subtitle">
            Browse testnet campaigns, inspect milestone escrow segments, vote on spending requests, or claim failed refunds.
          </p>
        </div>
        <Link to="/create" className="btn btn-primary">
          + New Campaign
        </Link>
      </div>

      <CampaignFilterBar
        search={search}
        onSearchChange={setSearch}
        statusFilter={statusFilter}
        onStatusChange={setStatusFilter}
        countsByStatus={countsByStatus}
      />

      <div className="flex-between" style={{ marginBottom: '1.15rem' }}>
        <span className="text-muted" style={{ fontSize: '0.84rem' }}>
          Showing <strong>{filtered.length}</strong> of {campaigns.length} campaigns
        </span>

        <div className="flex-row">
          <select
            aria-label="Filter by category"
            className="form-select"
            style={{ width: 'auto', padding: '0.4rem 0.7rem', fontSize: '0.84rem' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {CAMPAIGN_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            aria-label="Sort campaigns"
            className="form-select"
            style={{ width: 'auto', padding: '0.4rem 0.7rem', fontSize: '0.84rem' }}
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
          >
            <option value="newest">Newest First</option>
            <option value="deadline">Deadline Soonest</option>
            <option value="most-funded">Most Funded</option>
            <option value="highest-goal">Highest Goal</option>
          </select>
        </div>
      </div>

      {!isDemoMode && web3Loading ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <p className="text-muted" style={{ margin: 0 }}>Loading live campaigns from TrustFundX smart contract...</p>
        </div>
      ) : !isDemoMode && web3Error ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem', borderColor: 'var(--danger)' }}>
          <p style={{ color: 'var(--danger)', margin: 0 }}>{web3Error}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
          <h3 style={{ margin: '0 0 0.4rem' }}>No matching campaigns found</h3>
          <p className="text-muted" style={{ marginBottom: '1rem' }}>
            Adjust your search, status tab, or category filter, or create a new demo campaign.
          </p>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setSearch('');
              setStatusFilter('All');
              setCategoryFilter('All');
              setSortBy('newest');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-3">
          {filtered.map((campaign) => (
            <CampaignCard key={campaign.id} campaign={campaign} />
          ))}
        </div>
      )}
    </div>
  );
}
