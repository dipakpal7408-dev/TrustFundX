import { useState } from 'react';
import { useCampaigns } from '../context/CampaignContext';
import { CheckIcon, CloseIcon, CopyIcon } from './Icons';

function CopyHashButton({ txHash }) {
  const [copied, setCopied] = useState(false);
  if (!txHash) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(txHash);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <button
      type="button"
      className={`copy-addr-btn ${copied ? 'copy-addr-btn--copied' : ''}`}
      onClick={handleCopy}
      title="Copy transaction hash"
      style={{ marginTop: '0.3rem' }}
    >
      {copied ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
      <span>{copied ? 'Hash Copied!' : `${txHash.slice(0, 12)}... Copy Hash`}</span>
    </button>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast, txStatus, clearTxStatus } = useCampaigns();

  if (!toasts.length && !txStatus.active) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {txStatus.active && (
        <div
          className={`toast ${
            txStatus.stage === 'confirmed'
              ? 'toast--success'
              : txStatus.stage === 'failed'
                ? 'toast--error'
                : 'toast--warning'
          }`}
        >
          <div>
            <strong style={{ display: 'block', fontSize: '0.88rem' }}>
              {txStatus.label} —{' '}
              {txStatus.stage === 'wallet'
                ? 'Confirm in MetaMask'
                : txStatus.stage === 'submitted'
                  ? 'Pending Block'
                  : txStatus.stage === 'confirmed'
                    ? 'Confirmed'
                    : 'Failed'}
            </strong>
            <span className="text-secondary" style={{ fontSize: '0.82rem', display: 'block' }}>
              {txStatus.message}
            </span>
            {txStatus.txHash && <CopyHashButton txHash={txStatus.txHash} />}
          </div>
          {txStatus.stage !== 'wallet' && txStatus.stage !== 'submitted' && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.2rem 0.35rem' }}
              onClick={clearTxStatus}
              aria-label="Close transaction status"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>
      )}

      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast--${toast.type || 'info'}`}>
          <div>
            <strong style={{ display: 'block', fontSize: '0.88rem' }}>{toast.title}</strong>
            <span className="text-secondary" style={{ fontSize: '0.82rem', display: 'block' }}>
              {toast.message}
            </span>
            {toast.txHash && <CopyHashButton txHash={toast.txHash} />}
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ padding: '0.2rem 0.35rem' }}
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
          >
            <CloseIcon size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
