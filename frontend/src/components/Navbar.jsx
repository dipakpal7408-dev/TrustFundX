import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useWallet } from '../context/WalletContext';
import { shortenAddress } from '../utils/formatters';
import { CloseIcon, MenuIcon, PaletteIcon, ShieldIcon, WalletIcon } from './Icons';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/dashboard', label: 'Dashboard' },
  { to: '/explore', label: 'Explore' },
  { to: '/create', label: 'Create Campaign' },
  { to: '/milestones', label: 'Milestones' },
  { to: '/profile', label: 'Profile' },
  { to: '/themes', label: 'Themes' },
  { to: '/about', label: 'About' },
];

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const {
    isConnected,
    isDemoMode,
    account,
    network,
    isWrongNetwork,
    connectMetaMask,
    disconnectWallet,
  } = useWallet();

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark">
            <ShieldIcon size={20} />
          </span>
          <span>
            TrustFundX
            <span className="brand-sub">Testnet Milestone Escrow</span>
          </span>
        </Link>

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-actions">
          <Link to="/themes" className="btn btn-secondary btn-sm" title="Theme Settings" aria-label="Theme Settings">
            <PaletteIcon size={16} />
          </Link>

          {!isDemoMode && isConnected ? (
            <button
              type="button"
              className={`btn btn-sm ${isWrongNetwork ? 'btn-danger' : 'btn-outline'}`}
              onClick={disconnectWallet}
              title="Connected via MetaMask (click to disconnect)"
            >
              <WalletIcon size={15} />
              <span className="mono">{shortenAddress(account)}</span>
              <span className="text-muted" style={{ fontSize: '0.72rem' }}>
                ({network.shortName})
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={connectMetaMask}
              title="Connect MetaMask via Ethers.js v6"
            >
              <WalletIcon size={15} />
              <span>{isDemoMode ? 'Connect MetaMask' : 'Connect Wallet'}</span>
            </button>
          )}

          <button
            type="button"
            className="mobile-menu-btn"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}
