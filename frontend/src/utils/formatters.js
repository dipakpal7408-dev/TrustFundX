export function shortenAddress(address) {
  if (!address || typeof address !== 'string') return 'Not Connected';
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function formatEth(amount, decimals = 3) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return '0.000';
  return num.toFixed(decimals).replace(/\.?0+$/, (match) => (match.startsWith('.') ? '' : match));
}

export function formatEthFixed(amount, decimals = 3) {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return '0.000';
  return num.toFixed(decimals);
}

export function formatTimestamp(unixSeconds) {
  if (!unixSeconds) return '—';
  return new Date(unixSeconds * 1000).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTimeRemaining(unixSeconds, nowSeconds = Math.floor(Date.now() / 1000)) {
  const diff = unixSeconds - nowSeconds;
  if (diff <= 0) return 'Deadline Passed';

  const days = Math.floor(diff / 86400);
  const hours = Math.floor((diff % 86400) / 3600);
  const minutes = Math.floor((diff % 3600) / 60);
  const seconds = diff % 60;

  if (days > 0) return `${days}d ${hours}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  if (minutes > 0) return `${minutes}m ${seconds}s left`;
  return `${seconds}s left`;
}

export function getCampaignStatus(campaign, nowSeconds = Math.floor(Date.now() / 1000)) {
  const collected = Number(campaign.amountCollected || 0);
  const goal = Number(campaign.goal || 0);
  const released = Number(campaign.totalReleased || 0);
  const pastDeadline = nowSeconds > campaign.deadline;

  if (pastDeadline && collected < goal) {
    return 'Failed';
  }
  if (pastDeadline && collected >= goal && released >= collected && collected > 0) {
    return 'Completed';
  }
  if (pastDeadline && collected >= goal) {
    return 'Funded';
  }
  if (!pastDeadline && collected >= goal) {
    return 'Goal Met (Funding Open)';
  }
  return 'Active';
}

export function getDeadlineDisplay(campaign, nowSeconds = Math.floor(Date.now() / 1000)) {
  const status = getCampaignStatus(campaign, nowSeconds);
  if (status === 'Failed') {
    return 'Deadline Passed — Refundable';
  }
  if (nowSeconds > campaign.deadline) {
    return 'Deadline Passed';
  }
  return formatTimeRemaining(campaign.deadline, nowSeconds);
}

export function getMilestoneAllocationStats(campaign) {
  const baseTotal = Math.max(Number(campaign.amountCollected || 0), Number(campaign.goal || 0), 0.0001);
  const collected = Number(campaign.amountCollected || 0);
  const releasedAmount = Number(campaign.totalReleased || 0);
  const votingMilestones = (campaign.milestones || []).filter((m) => m.status === 'Pending');
  const releasedMilestones = (campaign.milestones || []).filter(
    (m) => m.status === 'Released' || m.status === 'Approved'
  );
  const votingAmount = votingMilestones.reduce((sum, m) => sum + Number(m.requestedAmount || 0), 0);
  const lockedAmount = Math.max(0, Number((collected - releasedAmount - votingAmount).toFixed(6)));

  const scaleDenom = collected > 0 ? collected : baseTotal;
  const releasedPct = Math.min(100, (releasedAmount / scaleDenom) * 100);
  const votingPct = Math.min(100 - releasedPct, (votingAmount / scaleDenom) * 100);
  const lockedPct = Math.max(0, 100 - releasedPct - votingPct);

  return {
    releasedAmount,
    votingAmount,
    lockedAmount,
    releasedPct,
    votingPct,
    lockedPct,
    releasedCount: releasedMilestones.length,
    votingCount: votingMilestones.length,
    totalMilestones: (campaign.milestones || []).length,
  };
}

export function getProgressPercent(collected, goal) {
  if (!goal || Number(goal) <= 0) return 0;
  const pct = (Number(collected) / Number(goal)) * 100;
  return Math.max(0, Math.round(pct * 10) / 10);
}

export function getContrastTextColor(hexColor) {
  if (!hexColor || !/^#[0-9a-fA-F]{6}$/.test(hexColor)) return '#0b0c10';
  const r = parseInt(hexColor.slice(1, 3), 16);
  const g = parseInt(hexColor.slice(3, 5), 16);
  const b = parseInt(hexColor.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#0b0c10' : '#ffffff';
}
