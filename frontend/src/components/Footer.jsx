import { Link } from 'react-router-dom';
import { WarningBanner } from './WarningBanner';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <WarningBanner inline />

        <div className="footer-grid">
          <div>
            <h3 style={{ margin: '0 0 0.45rem' }}>TrustFundX</h3>
            <p className="text-secondary" style={{ fontSize: '0.88rem', maxWidth: '48ch' }}>
              Academic B.Tech CSE decentralized milestone-based crowdfunding prototype. Built with React, Vite,
              Solidity, Hardhat, and Ethers.js. Static frontend hosted on GitHub Pages (no backend server).
            </p>
          </div>

          <div>
            <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.92rem' }}>Platform</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.86rem' }}>
              <Link to="/explore" className="text-secondary">Explore Campaigns</Link>
              <Link to="/create" className="text-secondary">Create Campaign</Link>
              <Link to="/milestones" className="text-secondary">Milestone Voting</Link>
              <Link to="/dashboard" className="text-secondary">Dashboard</Link>
            </div>
          </div>

          <div>
            <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.92rem' }}>Resources</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.86rem' }}>
              <Link to="/themes" className="text-secondary">Theme Settings (6 Presets)</Link>
              <Link to="/profile" className="text-secondary">User Profile & History</Link>
              <Link to="/about" className="text-secondary">Architecture & Legal Notes</Link>
            </div>
          </div>
        </div>

        <hr className="divider" />
        <div className="flex-between text-muted" style={{ fontSize: '0.8rem' }}>
          <span>TrustFundX — Academic B.Tech CSE Prototype (Testnet Only)</span>
          <span>Not legally audited or approved for public real-money fundraising.</span>
        </div>
      </div>
    </footer>
  );
}
