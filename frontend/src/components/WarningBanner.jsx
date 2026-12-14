import { SAFETY_WARNING_TEXT } from '../config/networks';
import { AlertTriangleIcon } from './Icons';

export function WarningBanner({ inline = false }) {
  return (
    <div
      className={inline ? 'safety-banner safety-banner--inline' : 'safety-banner'}
      role="status"
      aria-label="Academic testnet safety disclaimer"
    >
      <AlertTriangleIcon size={16} />
      <span>{SAFETY_WARNING_TEXT}</span>
    </div>
  );
}
