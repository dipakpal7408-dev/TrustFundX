import { useState } from 'react';
import {
  SUPPORTED_NETWORKS,
  getContractAddressForChain,
  getSepoliaAddressUrl,
} from '../config/networks';
import { useCampaigns } from '../context/CampaignContext';
import { useWallet } from '../context/WalletContext';
import { formatEthFixed, shortenAddress } from '../utils/formatters';
import { CopyAddress } from './CopyAddress';
import { AlertTriangleIcon, CloseIcon, ExternalLinkIcon, SlidersIcon, WalletIcon } from './Icons';

export function WalletBanner() {
  const {
    isConnected,
    isDemoMode,
    network,
    isWrongNetwork,
    walletError,
    clearWalletError,
    contractReadState,
    connectMetaMask,
    switchToDemoMode,
    switchToLocalHardhatNetwork,
    refreshContractRead,
  } = useWallet();
  const { web3Error, refreshWeb3Data } = useCampaigns();

  return (
    <>
      {walletError && (
        <div
          className="card-elevated flex-between"
          style={{ marginBottom: '1rem', borderColor: 'var(--danger)' }}
          role="alert"
        >
          <div className="flex-row">
            <AlertTriangleIcon size={20} />
            <div>
              <strong>Wallet Notice</strong>
              <div className="text-muted" style={{ fontSize: '0.84rem' }}>{walletError}</div>
            </div>
          </div>
          <div className="flex-row">
            {!isDemoMode && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={switchToDemoMode}>
                Use Demo Mode
              </button>
            )}
            <button type="button" className="btn btn-secondary btn-sm" onClick={clearWalletError}>
              Dismiss
            </button>
          </div>
        </div>
      )}

      {!isConnected && (
        <div className="card-elevated flex-between" style={{ marginBottom: '1rem', borderColor: 'var(--warning)' }}>
          <div className="flex-row">
            <WalletIcon size={20} />
            <div>
              <strong>Wallet Disconnected</strong>
              <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                Connect MetaMask (Hardhat Local 31337) or switch to Phase 2 Demo Mode to preview workflows.
              </div>
            </div>
          </div>
          <div className="flex-row">
            <button type="button" className="btn btn-primary btn-sm" onClick={connectMetaMask}>
              Connect MetaMask
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={switchToDemoMode}>
              Use Demo Mode
            </button>
          </div>
        </div>
      )}

      {isWrongNetwork && (
        <div className="card-elevated flex-between" style={{ marginBottom: '1rem', borderColor: 'var(--danger)' }}>
          <div className="flex-row">
            <AlertTriangleIcon size={20} />
            <div>
              <strong>Wrong Network Detected ({network.name})</strong>
              <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                Switch to Hardhat Localhost (Chain ID 31337, RPC http://127.0.0.1:8545) or Sepolia Testnet.
              </div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={switchToLocalHardhatNetwork}
          >
            Switch / Add Hardhat (31337)
          </button>
        </div>
      )}

      {!isDemoMode && isConnected && !isWrongNetwork && (contractReadState.status === 'unavailable' || web3Error) && (
        <div className="card-elevated flex-between" style={{ marginBottom: '1rem', borderColor: 'var(--warning)' }}>
          <div className="flex-row">
            <AlertTriangleIcon size={20} />
            <div>
              <strong>Contract Unavailable on {network.shortName}</strong>
              <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                {web3Error || contractReadState.error}
              </div>
            </div>
          </div>
          <div className="flex-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                refreshContractRead();
                refreshWeb3Data();
              }}
            >
              Retry Sync
            </button>
            <button type="button" className="btn btn-outline btn-sm" onClick={switchToDemoMode}>
              Use Demo Mode
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function DemoControlsPill() {
  const [open, setOpen] = useState(false);
  const {
    isConnected,
    isDemoMode,
    hasMetaMask,
    account,
    balanceEth,
    network,
    chainId,
    contractReadState,
    refreshContractRead,
    demoAccounts,
    connectMetaMask,
    switchToDemoMode,
    disconnectWallet,
    switchDemoAccount,
    switchNetwork,
    switchToLocalHardhatNetwork,
  } = useWallet();
  const { refreshWeb3Data } = useCampaigns();

  const activeMeta = isDemoMode ? demoAccounts.find((a) => a.address === account) : null;
  const shortRole = !isConnected
    ? 'Disconnected'
    : isDemoMode
      ? activeMeta?.label.split('—')[1]?.trim() || 'Demo'
      : 'MetaMask';

  const activeContractAddr = getContractAddressForChain(chainId);
  const deployedContractUrl = getSepoliaAddressUrl(activeContractAddr, chainId);

  return (
    <aside className="demo-controls-dock" aria-label="Web3 and demo controls panel">
      {open && (
        <div className="demo-controls-panel">
          <div className="flex-between" style={{ marginBottom: '0.65rem' }}>
            <span className="demo-pill">
              {isDemoMode ? 'PHASE 2 DEMO MODE' : 'METAMASK WEB3 (LIVE CHAIN)'}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.2rem 0.45rem' }}
              onClick={() => setOpen(false)}
              aria-label="Collapse controls"
            >
              <CloseIcon size={14} />
            </button>
          </div>

          {/* Mode Toggle: MetaMask vs Phase 2 Demo */}
          <div className="grid grid-2" style={{ gap: '0.45rem', marginBottom: '0.75rem' }}>
            <button
              type="button"
              className={`btn btn-sm ${!isDemoMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={connectMetaMask}
            >
              MetaMask Web3
            </button>
            <button
              type="button"
              className={`btn btn-sm ${isDemoMode ? 'btn-primary' : 'btn-secondary'}`}
              onClick={switchToDemoMode}
            >
              Demo Preview
            </button>
          </div>

          <div style={{ fontSize: '0.82rem', marginBottom: '0.75rem' }}>
            {isConnected ? (
              <>
                <div className="text-muted" style={{ marginBottom: '0.2rem' }}>
                  {isDemoMode ? 'Simulated Wallet:' : 'MetaMask Connected:'}
                </div>
                <CopyAddress address={account} />
                <div className="text-secondary" style={{ marginTop: '0.25rem' }}>
                  Balance: <strong className="mono">{formatEthFixed(balanceEth, 4)} {network.currencySymbol}</strong>
                </div>
              </>
            ) : (
              <div className="text-muted">Wallet disconnected.</div>
            )}
          </div>

          {isDemoMode && (
            <>
              <div className="form-group" style={{ marginBottom: '0.6rem' }}>
                <label htmlFor="demo-role-select" className="form-label" style={{ fontSize: '0.78rem' }}>
                  Switch Demo Account Role
                </label>
                <select
                  id="demo-role-select"
                  className="form-select"
                  style={{ padding: '0.38rem 0.6rem', fontSize: '0.8rem' }}
                  value={activeMeta?.id || demoAccounts[0].id}
                  onChange={(e) => switchDemoAccount(e.target.value)}
                >
                  {demoAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '0.65rem' }}>
                <label htmlFor="demo-net-select" className="form-label" style={{ fontSize: '0.78rem' }}>
                  Simulated Network
                </label>
                <select
                  id="demo-net-select"
                  className="form-select"
                  style={{ padding: '0.38rem 0.6rem', fontSize: '0.8rem' }}
                  value={network.chainId}
                  onChange={(e) => switchNetwork(Number(e.target.value))}
                >
                  {Object.values(SUPPORTED_NETWORKS).map((net) => (
                    <option key={net.chainId} value={net.chainId}>
                      {net.name}
                    </option>
                  ))}
                  <option value={1}>Ethereum Mainnet (Test Wrong Network)</option>
                </select>
              </div>
            </>
          )}

          {/* Local Contract Read Verification Status */}
          <div
            className="card-elevated"
            style={{ padding: '0.6rem 0.7rem', fontSize: '0.75rem', marginBottom: '0.65rem' }}
          >
            <div className="flex-between" style={{ marginBottom: '0.3rem' }}>
              <strong>Contract Read Check</strong>
              <button
                type="button"
                className="copy-addr-btn"
                onClick={() => {
                  refreshContractRead();
                  if (!isDemoMode) refreshWeb3Data();
                }}
                disabled={contractReadState.status === 'loading'}
              >
                {contractReadState.status === 'loading' ? 'Checking...' : 'Sync / Verify'}
              </button>
            </div>
            {activeContractAddr ? (
              <div style={{ marginBottom: '0.25rem' }}>
                Addr: <CopyAddress address={activeContractAddr} />
              </div>
            ) : (
              <div className="text-muted">No deployed contract for Chain {chainId}.</div>
            )}

            {contractReadState.status === 'connected' ? (
              <div style={{ color: 'var(--success)', fontWeight: 600 }}>
                Read OK (Chain {contractReadState.chainId}) · Campaigns: {contractReadState.campaignCount}
              </div>
            ) : (
              <div className="text-muted">
                {contractReadState.error || 'Click Verify Read with Hardhat node running.'}
              </div>
            )}

            {deployedContractUrl && (
              <a
                href={deployedContractUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent flex-row"
                style={{ gap: '0.3rem', marginTop: '0.25rem' }}
              >
                <span>View on Sepolia Etherscan</span>
                <ExternalLinkIcon size={12} />
              </a>
            )}
          </div>

          {/* MetaMask Localhost Setup Info */}
          <div
            className="card-elevated"
            style={{ padding: '0.6rem 0.7rem', fontSize: '0.73rem', marginBottom: '0.65rem' }}
          >
            <strong>MetaMask Localhost Setup</strong>
            <div className="text-muted" style={{ marginTop: '0.25rem', lineHeight: 1.4 }}>
              RPC: <span className="mono">http://127.0.0.1:8545</span> · Chain ID: <span className="mono">31337</span> ·
              Symbol: <span className="mono">ETH</span>
            </div>
            {hasMetaMask && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ width: '100%', marginTop: '0.45rem', padding: '0.32rem 0.6rem', fontSize: '0.74rem' }}
                onClick={switchToLocalHardhatNetwork}
              >
                Add / Switch Hardhat (31337) in MetaMask
              </button>
            )}
          </div>

          <div className="flex-between">
            {isConnected ? (
              <button type="button" className="btn btn-secondary btn-sm" onClick={disconnectWallet}>
                Disconnect
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={connectMetaMask}>
                Connect MetaMask
              </button>
            )}
            <span className="text-muted mono" style={{ fontSize: '0.74rem' }}>
              {isConnected ? shortenAddress(account) : 'Offline'}
            </span>
          </div>
        </div>
      )}

      <button
        type="button"
        className="demo-controls-pill"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Toggle Web3 and demo controls"
      >
        <SlidersIcon size={15} />
        <span>{isDemoMode ? 'Demo Controls' : 'Web3 Connected'}</span>
        <span className="text-accent">· {shortRole}</span>
        <span className="text-muted">({network.shortName})</span>
      </button>
    </aside>
  );
}
