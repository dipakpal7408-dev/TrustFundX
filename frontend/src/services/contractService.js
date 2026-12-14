/**
 * TrustFundX Contract Service (Phase 2: Business-Rule-Accurate Local Simulator)
 *
 * Designed with clean async boundaries so Phase 5 replaces these handlers
 * with Ethers.js v6 + TrustFundX.sol calls without altering UI components.
 */

const ETH_TO_WEI = 1_000_000_000_000_000_000n;

function toWei(amountEth) {
  const fixed = Number(amountEth || 0).toFixed(9);
  const [whole, frac = ''] = fixed.split('.');
  const padded = (frac + '000000000').slice(0, 9);
  return BigInt(whole) * ETH_TO_WEI + BigInt(padded) * 1_000_000_000n;
}

function makeSimulatedTxHash() {
  const chars = '0123456789abcdef';
  let out = '0xsim';
  for (let i = 0; i < 61; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function delay(ms = 350) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getContributorAmount(campaign, address) {
  if (!address) return 0;
  return campaign.contributions
    .filter((c) => c.contributor.toLowerCase() === address.toLowerCase())
    .reduce((sum, c) => sum + Number(c.amount), 0);
}

export function computeStrictApprovalState(milestone, totalEligibleEth) {
  const yesWei = toWei(milestone.yesWeight);
  const noWei = toWei(milestone.noWeight);
  const totalWei = toWei(totalEligibleEth);

  const isStrictlyApproved = totalWei > 0n && yesWei * 2n > totalWei;
  const maxPossibleYesWei = totalWei - noWei;
  const isMathematicallyRejected = totalWei > 0n && maxPossibleYesWei * 2n <= totalWei;
  const thresholdEth = Number(totalEligibleEth) / 2;
  const yesPct = totalEligibleEth > 0 ? (milestone.yesWeight / totalEligibleEth) * 100 : 0;

  return {
    isStrictlyApproved,
    isMathematicallyRejected,
    thresholdEth,
    yesPct,
  };
}

export const contractService = {
  isLiveContract: false,

  async createCampaign(state, payload, signerAddress) {
    await delay();
    if (!signerAddress) throw new Error('Connect a wallet before creating a campaign.');

    const now = Math.floor(Date.now() / 1000);
    const deadline = now + Math.round(Number(payload.deadlineMinutes) * 60);
    const newId = state.nextCampaignId;
    const txHash = makeSimulatedTxHash();

    const newCampaign = {
      id: newId,
      creator: signerAddress,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      imageUrl: (payload.imageUrl || '').trim(),
      goal: Number(payload.goal),
      deadline,
      amountCollected: 0,
      totalReleased: 0,
      createdAt: now,
      contributions: [],
      refundedAddresses: [],
      milestones: [],
    };

    const txRecord = {
      id: `tx-${Date.now()}`,
      type: 'CampaignCreated',
      campaignId: newId,
      campaignTitle: newCampaign.title,
      actor: signerAddress,
      amount: Number(payload.goal),
      detail: 'Created campaign (simulated)',
      txHash,
      timestamp: now,
      simulated: true,
    };

    return {
      txHash,
      campaign: newCampaign,
      nextState: {
        ...state,
        nextCampaignId: newId + 1,
        campaigns: [newCampaign, ...state.campaigns],
        transactions: [txRecord, ...state.transactions],
      },
    };
  },

  async contribute(state, campaignId, amountEth, signerAddress) {
    await delay();
    if (!signerAddress) throw new Error('Connect a wallet to contribute test funds.');

    const now = Math.floor(Date.now() / 1000);
    const amount = Number(amountEth);
    const campaign = state.campaigns.find((c) => c.id === campaignId);
    if (!campaign) throw new Error('Campaign not found.');
    if (campaign.creator.toLowerCase() === signerAddress.toLowerCase()) {
      throw new Error('Business Rule #3: Campaign creators cannot contribute to their own campaign.');
    }
    if (now > campaign.deadline) {
      throw new Error('Campaign funding deadline has passed.');
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Contribution amount must be greater than 0.');
    }

    const txHash = makeSimulatedTxHash();
    const updatedCampaign = {
      ...campaign,
      amountCollected: Number((campaign.amountCollected + amount).toFixed(6)),
      contributions: [
        ...campaign.contributions,
        {
          contributor: signerAddress,
          amount,
          timestamp: now,
          txHash,
        },
      ],
    };

    const txRecord = {
      id: `tx-${Date.now()}`,
      type: 'ContributionReceived',
      campaignId,
      campaignTitle: campaign.title,
      actor: signerAddress,
      amount,
      detail: 'Contributed test ETH (simulated)',
      txHash,
      timestamp: now,
      simulated: true,
    };

    return {
      txHash,
      nextState: {
        ...state,
        campaigns: state.campaigns.map((c) => (c.id === campaignId ? updatedCampaign : c)),
        transactions: [txRecord, ...state.transactions],
      },
    };
  },

  async requestMilestone(state, campaignId, payload, signerAddress) {
    await delay();
    if (!signerAddress) throw new Error('Connect the creator wallet first.');

    const now = Math.floor(Date.now() / 1000);
    const campaign = state.campaigns.find((c) => c.id === campaignId);
    if (!campaign) throw new Error('Campaign not found.');
    if (campaign.creator.toLowerCase() !== signerAddress.toLowerCase()) {
      throw new Error('Only the campaign creator can submit milestone requests.');
    }
    if (now <= campaign.deadline) {
      throw new Error('Decision B1: Milestones can only be requested after the campaign funding deadline.');
    }
    if (campaign.amountCollected < campaign.goal) {
      throw new Error('Campaign did not meet its funding goal.');
    }
    const hasPending = campaign.milestones.some((m) => m.status === 'Pending');
    if (hasPending) {
      throw new Error('Business Rule #6: Only 1 active/pending milestone request is allowed at a time.');
    }

    const available = Number((campaign.amountCollected - campaign.totalReleased).toFixed(6));
    const reqAmount = Number(payload.requestedAmount);
    if (reqAmount <= 0 || reqAmount > available + 1e-12) {
      throw new Error(`Business Rule #7: Requested amount exceeds available balance (${available} tETH).`);
    }

    const txHash = makeSimulatedTxHash();
    const newMilestone = {
      id: campaign.milestones.length + 1,
      title: payload.title.trim(),
      description: payload.description.trim(),
      requestedAmount: reqAmount,
      votingDeadline: now + Number(payload.votingDurationSeconds),
      createdAt: now,
      yesWeight: 0,
      noWeight: 0,
      voters: [],
      status: 'Pending',
    };

    const updatedCampaign = {
      ...campaign,
      milestones: [...campaign.milestones, newMilestone],
    };

    const txRecord = {
      id: `tx-${Date.now()}`,
      type: 'MilestoneRequested',
      campaignId,
      campaignTitle: campaign.title,
      actor: signerAddress,
      amount: reqAmount,
      detail: `Requested Milestone #${newMilestone.id}: ${newMilestone.title}`,
      txHash,
      timestamp: now,
      simulated: true,
    };

    return {
      txHash,
      nextState: {
        ...state,
        campaigns: state.campaigns.map((c) => (c.id === campaignId ? updatedCampaign : c)),
        transactions: [txRecord, ...state.transactions],
      },
    };
  },

  async voteOnMilestone(state, campaignId, milestoneId, support, signerAddress) {
    await delay();
    if (!signerAddress) throw new Error('Connect a contributor wallet to vote.');

    const now = Math.floor(Date.now() / 1000);
    const campaign = state.campaigns.find((c) => c.id === campaignId);
    if (!campaign) throw new Error('Campaign not found.');
    if (campaign.creator.toLowerCase() === signerAddress.toLowerCase()) {
      throw new Error('Business Rule #3: Campaign creators are prohibited from voting.');
    }

    const weight = getContributorAmount(campaign, signerAddress);
    if (weight <= 0) {
      throw new Error('Only contributors to this campaign are eligible to vote.');
    }

    const milestone = campaign.milestones.find((m) => m.id === milestoneId);
    if (!milestone) throw new Error('Milestone not found.');
    if (milestone.status !== 'Pending') {
      throw new Error('Voting is closed because this milestone is already finalized.');
    }
    if (now > milestone.votingDeadline) {
      throw new Error('Voting deadline has expired for this milestone.');
    }
    const alreadyVoted = milestone.voters.some(
      (v) => v.voter.toLowerCase() === signerAddress.toLowerCase()
    );
    if (alreadyVoted) {
      throw new Error('Duplicate votes are blocked: this wallet already voted on this milestone.');
    }

    const txHash = makeSimulatedTxHash();
    const updatedMilestone = {
      ...milestone,
      yesWeight: support ? Number((milestone.yesWeight + weight).toFixed(6)) : milestone.yesWeight,
      noWeight: !support ? Number((milestone.noWeight + weight).toFixed(6)) : milestone.noWeight,
      voters: [
        ...milestone.voters,
        { voter: signerAddress, support: Boolean(support), weight, timestamp: now },
      ],
    };

    const updatedCampaign = {
      ...campaign,
      milestones: campaign.milestones.map((m) => (m.id === milestoneId ? updatedMilestone : m)),
    };

    const txRecord = {
      id: `tx-${Date.now()}`,
      type: 'VoteSubmitted',
      campaignId,
      campaignTitle: campaign.title,
      actor: signerAddress,
      amount: weight,
      detail: `Voted ${support ? 'FOR' : 'AGAINST'} Milestone #${milestoneId}`,
      txHash,
      timestamp: now,
      simulated: true,
    };

    return {
      txHash,
      nextState: {
        ...state,
        campaigns: state.campaigns.map((c) => (c.id === campaignId ? updatedCampaign : c)),
        transactions: [txRecord, ...state.transactions],
      },
    };
  },

  async finalizeMilestone(state, campaignId, milestoneId, signerAddress) {
    await delay();
    if (!signerAddress) throw new Error('Connect any wallet to finalize this milestone.');

    const now = Math.floor(Date.now() / 1000);
    const campaign = state.campaigns.find((c) => c.id === campaignId);
    if (!campaign) throw new Error('Campaign not found.');
    const milestone = campaign.milestones.find((m) => m.id === milestoneId);
    if (!milestone) throw new Error('Milestone not found.');
    if (milestone.status !== 'Pending') {
      throw new Error('Milestone is already finalized.');
    }

    const { isStrictlyApproved, isMathematicallyRejected } = computeStrictApprovalState(
      milestone,
      campaign.amountCollected
    );

    const deadlinePassed = now > milestone.votingDeadline;
    if (!deadlinePassed && !isStrictlyApproved && !isMathematicallyRejected) {
      throw new Error(
        'Decision C1: Voting is still open and not yet mathematically decided. Wait until voting deadline or strictly >50% Yes / >=50% No.'
      );
    }

    const newStatus = isStrictlyApproved ? 'Approved' : 'Rejected';
    const txHash = makeSimulatedTxHash();
    const updatedMilestone = { ...milestone, status: newStatus };
    const updatedCampaign = {
      ...campaign,
      milestones: campaign.milestones.map((m) => (m.id === milestoneId ? updatedMilestone : m)),
    };

    const txRecord = {
      id: `tx-${Date.now()}`,
      type: isStrictlyApproved ? 'MilestoneApproved' : 'MilestoneRejected',
      campaignId,
      campaignTitle: campaign.title,
      actor: signerAddress,
      amount: milestone.requestedAmount,
      detail: `Finalized Milestone #${milestoneId} as ${newStatus}`,
      txHash,
      timestamp: now,
      simulated: true,
    };

    return {
      txHash,
      status: newStatus,
      nextState: {
        ...state,
        campaigns: state.campaigns.map((c) => (c.id === campaignId ? updatedCampaign : c)),
        transactions: [txRecord, ...state.transactions],
      },
    };
  },

  async releaseFunds(state, campaignId, milestoneId, signerAddress) {
    await delay();
    if (!signerAddress) throw new Error('Connect the creator wallet first.');

    const now = Math.floor(Date.now() / 1000);
    const campaign = state.campaigns.find((c) => c.id === campaignId);
    if (!campaign) throw new Error('Campaign not found.');
    if (campaign.creator.toLowerCase() !== signerAddress.toLowerCase()) {
      throw new Error('Only the campaign creator can release approved milestone funds.');
    }
    const milestone = campaign.milestones.find((m) => m.id === milestoneId);
    if (!milestone) throw new Error('Milestone not found.');
    if (milestone.status !== 'Approved') {
      throw new Error('Only Approved milestones (with unreleased funds) can be released.');
    }

    const txHash = makeSimulatedTxHash();
    const updatedMilestone = { ...milestone, status: 'Released' };
    const updatedCampaign = {
      ...campaign,
      totalReleased: Number((campaign.totalReleased + milestone.requestedAmount).toFixed(6)),
      milestones: campaign.milestones.map((m) => (m.id === milestoneId ? updatedMilestone : m)),
    };

    const txRecord = {
      id: `tx-${Date.now()}`,
      type: 'FundsReleased',
      campaignId,
      campaignTitle: campaign.title,
      actor: signerAddress,
      amount: milestone.requestedAmount,
      detail: `Released funds for Milestone #${milestoneId}`,
      txHash,
      timestamp: now,
      simulated: true,
    };

    return {
      txHash,
      nextState: {
        ...state,
        campaigns: state.campaigns.map((c) => (c.id === campaignId ? updatedCampaign : c)),
        transactions: [txRecord, ...state.transactions],
      },
    };
  },

  async claimRefund(state, campaignId, signerAddress) {
    await delay();
    if (!signerAddress) throw new Error('Connect a contributor wallet to claim refund.');

    const now = Math.floor(Date.now() / 1000);
    const campaign = state.campaigns.find((c) => c.id === campaignId);
    if (!campaign) throw new Error('Campaign not found.');
    if (now <= campaign.deadline || campaign.amountCollected >= campaign.goal) {
      throw new Error('Refunds are only eligible after deadline if funding goal was not met.');
    }

    const refunded = campaign.refundedAddresses || [];
    if (refunded.some((a) => a.toLowerCase() === signerAddress.toLowerCase())) {
      throw new Error('Refund already claimed for this wallet.');
    }

    const refundAmount = getContributorAmount(campaign, signerAddress);
    if (refundAmount <= 0) {
      throw new Error('No refundable contribution found for this wallet.');
    }

    const txHash = makeSimulatedTxHash();
    const updatedCampaign = {
      ...campaign,
      refundedAddresses: [...refunded, signerAddress],
    };

    const txRecord = {
      id: `tx-${Date.now()}`,
      type: 'RefundClaimed',
      campaignId,
      campaignTitle: campaign.title,
      actor: signerAddress,
      amount: refundAmount,
      detail: 'Claimed 100% failed-campaign refund (simulated)',
      txHash,
      timestamp: now,
      simulated: true,
    };

    return {
      txHash,
      refundAmount,
      nextState: {
        ...state,
        campaigns: state.campaigns.map((c) => (c.id === campaignId ? updatedCampaign : c)),
        transactions: [txRecord, ...state.transactions],
      },
    };
  },
};
