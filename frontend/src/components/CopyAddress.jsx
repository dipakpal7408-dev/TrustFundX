import { useEffect, useRef, useState } from 'react';
import { getSepoliaAddressUrl } from '../config/networks';
import { useWallet } from '../context/WalletContext';
import { shortenAddress } from '../utils/formatters';
import { CheckIcon, CopyIcon, ExternalLinkIcon } from './Icons';

export function CopyAddress({ address, showFull = false }) {
  const [copyStatus, setCopyStatus] = useState('idle');
  const timerRef = useRef(null);
  const { chainId } = useWallet();
  const explorerUrl = getSepoliaAddressUrl(address, chainId);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (!address) return <span className="text-muted">Not Connected</span>;

  const scheduleReset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopyStatus('idle'), 2000);
  };

  const handleCopy = async () => {
    let success = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = address;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    setCopyStatus(success ? 'copied' : 'error');
    scheduleReset();
  };

  const btnClass =
    copyStatus === 'copied'
      ? 'copy-addr-btn copy-addr-btn--copied'
      : copyStatus === 'error'
        ? 'copy-addr-btn copy-addr-btn--error'
        : 'copy-addr-btn';

  return (
    <span className="copy-addr-wrap">
      <span className="mono">{showFull ? address : shortenAddress(address)}</span>
      <button
        type="button"
        className={btnClass}
        onClick={handleCopy}
        aria-label={`Copy address ${address}`}
        title="Copy full address"
      >
        {copyStatus === 'copied' ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
        <span>
          {copyStatus === 'copied' ? 'Copied!' : copyStatus === 'error' ? 'Copy failed' : 'Copy'}
        </span>
      </button>
      {explorerUrl && (
        <a
          href={explorerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="copy-addr-btn"
          title="View on Sepolia Etherscan"
          aria-label="View on Sepolia Etherscan"
        >
          <ExternalLinkIcon size={12} />
        </a>
      )}
    </span>
  );
}
