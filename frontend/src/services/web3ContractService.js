import { Contract, Interface, formatEther, parseEther } from 'ethers';
import { CONTRACT_CONFIG, getContractAddressForChain, isValidEvmAddress } from '../config/networks';

const MILESTONE_STATUS_MAP = ['Pending', 'Approved', 'Rejected', 'Released'];

const CUSTOM_ERROR_MESSAGES = {
  CampaignDoesNotExist: 'Selected campaign does not exist on-chain.',
  MilestoneDoesNotExist: 'Selected milestone does not exist on-chain.',
  InvalidTitle: 'Title is empty or exceeds the maximum byte length (120 bytes).',
  InvalidDescription: 'Description is empty or exceeds the maximum byte length.',
  InvalidCategory: 'Category is empty or exceeds 40 bytes.',
  InvalidImageUrl: 'Image URL exceeds 300 bytes.',
  InvalidGoal: 'Funding goal must be greater than 0 ETH.',
  InvalidDeadline: 'Campaign deadline must be strictly in the future.',
  InvalidVotingDuration: 'Voting duration must be 0 (3-day default) or between 5 minutes and 30 days.',
  InvalidRequestedAmount: 'Requested amount must be > 0 and within the unreserved available balance.',
  ZeroContribution: 'Contribution amount must be greater than 0 ETH.',
  CreatorCannotContribute: 'Business Rule #3: Campaign creators cannot contribute to their own campaign.',
  CreatorCannotVote: 'Business Rule #3: Campaign creators cannot vote on their own milestones.',
  OnlyCampaignCreator: 'Only the campaign creator wallet can perform this action.',
  CampaignDeadlinePassed: 'Fundraising deadline has passed; contributions are closed.',
  CampaignStillInFundingPeriod: 'Campaign is still in its fundraising period (wait until deadline passes).',
  CampaignGoalNotReached: 'Campaign did not reach its funding goal.',
  CampaignGoalWasReached: 'Refunds are unavailable because the campaign reached its funding goal.',
  PendingMilestoneAlreadyExists: 'Business Rule #6: Only 1 pending milestone is allowed at a time.',
  InsufficientCampaignBalance: 'Insufficient unencumbered campaign balance.',
  NotAContributor: 'Only contributors to this campaign are eligible to vote.',
  MilestoneNotPending: 'This milestone is no longer pending.',
  MilestoneNotApproved: 'Funds can only be released for Approved milestones.',
  VotingDeadlinePassed: 'The milestone voting deadline has passed.',
  VotingStillOpen: 'Voting is still open and not yet mathematically decided.',
  AlreadyVoted: 'Duplicate votes are blocked: this wallet already voted on this milestone.',
  RefundAlreadyClaimed: 'This wallet has already claimed its refund.',
  NoContributionToRefund: 'No refundable contribution found for this wallet.',
  EthTransferFailed: 'ETH transfer failed at the recipient address.',
  DirectEthNotAllowed: 'Direct ETH transfers to the contract are rejected; use contribute().',
};

const iface = new Interface(CONTRACT_CONFIG.abi || []);

export function parseWeb3Error(err) {
  if (!err) return 'Unknown blockchain error.';

  if (err?.code === 4001 || err?.code === 'ACTION_REJECTED') {
    return 'Transaction rejected by user in MetaMask.';
  }
  if (err?.code === 'INSUFFICIENT_FUNDS') {
    return 'Insufficient test ETH in your wallet for this amount plus gas.';
  }
  if (err?.code === 'NETWORK_ERROR' || err?.code === 'TIMEOUT') {
    return 'RPC connection failed. Verify your local Hardhat node is running at http://127.0.0.1:8545.';
  }

  // Try decoding Solidity custom error bytes
  const rawData = err?.data || err?.info?.error?.data || err?.error?.data;
  if (typeof rawData === 'string' && rawData.startsWith('0x') && rawData.length >= 10) {
    try {
      const decoded = iface.parseError(rawData);
      if (decoded?.name && CUSTOM_ERROR_MESSAGES[decoded.name]) {
        return CUSTOM_ERROR_MESSAGES[decoded.name];
      }
      if (decoded?.name) return `Contract reverted: ${decoded.name}`;
    } catch {
      // Fallback to message inspection
    }
  }

  if (err?.revert?.name && CUSTOM_ERROR_MESSAGES[err.revert.name]) {
    return CUSTOM_ERROR_MESSAGES[err.revert.name];
  }

  const msg = err?.shortMessage || err?.reason || err?.message || 'Blockchain transaction failed.';
  if (msg.toLowerCase().includes('user rejected')) {
    return 'Transaction rejected by user in MetaMask.';
  }
  if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('could not coalesce')) {
    return 'RPC connection error. Check that Hardhat node (http://127.0.0.1:8545) is running.';
  }
  return msg;
}

function getValidatedContractAddress(chainId) {
  const addr = getContractAddressForChain(chainId);
  if (!isValidEvmAddress(addr)) {
    throw new Error(`No deployed TrustFundX contract configured for Chain ID ${chainId}.`);
  }
  return addr;
}

async function getBlockTimestampCached(provider, blockNumber, cache) {
  if (cache.has(blockNumber)) return cache.get(blockNumber);
  const block = await provider.getBlock(blockNumber);
  const ts = block ? Number(block.timestamp) : Math.floor(Date.now() / 1000);
  cache.set(blockNumber, ts);
  return ts;
}

export async function fetchAllOnChainState(provider, chainId) {
  const contractAddress = getValidatedContractAddress(chainId);
  const code = await provider.getCode(contractAddress);
  if (!code || code === '0x') {
    throw new Error(
      Number(chainId) === 31337
        ? 'TrustFundX bytecode not found at deployed address on localhost:8545. Ensure Hardhat node is running and contract is deployed.'
        : 'TrustFundX contract is not deployed on the connected network.'
    );
  }

  const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, provider);
  const latestBlock = await provider.getBlock('latest');
  const chainTimestamp = latestBlock ? Number(latestBlock.timestamp) : Math.floor(Date.now() / 1000);

  const [countRaw, minVotingRaw, defaultVotingRaw, maxVotingRaw] = await Promise.all([
    contract.campaignCount(),
    contract.MIN_VOTING_DURATION(),
    contract.DEFAULT_VOTING_DURATION(),
    contract.MAX_VOTING_DURATION(),
  ]);

  const count = Number(countRaw);
  const blockTsCache = new Map();

  const [
    createdLogs,
    contribLogs,
    msReqLogs,
    voteLogs,
    msAppLogs,
    msRejLogs,
    releasedLogs,
    refundLogs,
  ] = await Promise.all([
    contract.queryFilter(contract.filters.CampaignCreated(), 0, 'latest'),
    contract.queryFilter(contract.filters.ContributionReceived(), 0, 'latest'),
    contract.queryFilter(contract.filters.MilestoneRequested(), 0, 'latest'),
    contract.queryFilter(contract.filters.VoteSubmitted(), 0, 'latest'),
    contract.queryFilter(contract.filters.MilestoneApproved(), 0, 'latest'),
    contract.queryFilter(contract.filters.MilestoneRejected(), 0, 'latest'),
    contract.queryFilter(contract.filters.FundsReleased(), 0, 'latest'),
    contract.queryFilter(contract.filters.RefundClaimed(), 0, 'latest'),
  ]);

  const campaigns = [];

  for (let i = 1; i <= count; i += 1) {
    const [rawC, availableWei, contributorAddrs] = await Promise.all([
      contract.getCampaign(i),
      contract.getAvailableBalance(i),
      contract.getCampaignContributors(i),
    ]);

    const refundChecks = await Promise.all(
      contributorAddrs.map(async (addr) => ({
        addr,
        claimed: await contract.refundClaimed(i, addr),
      }))
    );
    const refundedAddresses = refundChecks.filter((r) => r.claimed).map((r) => r.addr);

    // Build contribution history from ContributionReceived events
    const campContribLogs = contribLogs.filter((log) => Number(log.args.campaignId) === i);
    const contributions = await Promise.all(
      campContribLogs.map(async (log) => ({
        contributor: log.args.contributor,
        amount: Number(formatEther(log.args.amount)),
        timestamp: await getBlockTimestampCached(provider, log.blockNumber, blockTsCache),
        txHash: log.transactionHash,
      }))
    );

    const milestoneCount = Number(rawC.milestoneCount);
    const milestones = [];

    for (let mId = 1; mId <= milestoneCount; mId += 1) {
      const rawM = await contract.getMilestone(i, mId);
      const msVotes = voteLogs.filter(
        (log) => Number(log.args.campaignId) === i && Number(log.args.milestoneId) === mId
      );
      const voters = await Promise.all(
        msVotes.map(async (log) => ({
          voter: log.args.voter,
          support: Boolean(log.args.support),
          weight: Number(formatEther(log.args.weight)),
          timestamp: await getBlockTimestampCached(provider, log.blockNumber, blockTsCache),
          txHash: log.transactionHash,
        }))
      );

      milestones.push({
        id: Number(rawM.id),
        title: rawM.title,
        description: rawM.description,
        requestedAmount: Number(formatEther(rawM.requestedAmount)),
        votingDeadline: Number(rawM.votingDeadline),
        createdAt: Number(rawM.createdAt),
        yesWeight: Number(formatEther(rawM.yesVotes)),
        noWeight: Number(formatEther(rawM.noVotes)),
        voters,
        status: MILESTONE_STATUS_MAP[Number(rawM.status)] || 'Pending',
      });
    }

    campaigns.push({
      id: Number(rawC.id),
      creator: rawC.creator,
      title: rawC.title,
      description: rawC.description,
      category: rawC.category,
      imageUrl: rawC.imageUrl,
      goal: Number(formatEther(rawC.goal)),
      deadline: Number(rawC.deadline),
      amountCollected: Number(formatEther(rawC.amountCollected)),
      totalReleased: Number(formatEther(rawC.totalReleased)),
      reservedAmount: Number(formatEther(rawC.reservedAmount)),
      availableBalance: Number(formatEther(availableWei)),
      createdAt: Number(rawC.createdAt),
      contributorCount: Number(rawC.contributorCount),
      hasPendingMilestone: Boolean(rawC.hasPendingMilestone),
      contributions,
      refundedAddresses,
      milestones,
    });
  }

  const campaignTitleMap = new Map(campaigns.map((c) => [c.id, c.title]));

  const rawTxEntries = [
    ...createdLogs.map((l) => ({
      log: l,
      type: 'CampaignCreated',
      campaignId: Number(l.args.campaignId),
      actor: l.args.creator,
      amount: Number(formatEther(l.args.goal)),
      detail: 'Created campaign on-chain',
    })),
    ...contribLogs.map((l) => ({
      log: l,
      type: 'ContributionReceived',
      campaignId: Number(l.args.campaignId),
      actor: l.args.contributor,
      amount: Number(formatEther(l.args.amount)),
      detail: 'Contributed test ETH on-chain',
    })),
    ...msReqLogs.map((l) => ({
      log: l,
      type: 'MilestoneRequested',
      campaignId: Number(l.args.campaignId),
      actor: campaigns.find((c) => c.id === Number(l.args.campaignId))?.creator || '',
      amount: Number(formatEther(l.args.requestedAmount)),
      detail: `Requested Milestone #${Number(l.args.milestoneId)}: ${l.args.title}`,
    })),
    ...voteLogs.map((l) => ({
      log: l,
      type: 'VoteSubmitted',
      campaignId: Number(l.args.campaignId),
      actor: l.args.voter,
      amount: Number(formatEther(l.args.weight)),
      detail: `Voted ${l.args.support ? 'FOR' : 'AGAINST'} Milestone #${Number(l.args.milestoneId)}`,
    })),
    ...msAppLogs.map((l) => ({
      log: l,
      type: 'MilestoneApproved',
      campaignId: Number(l.args.campaignId),
      actor: '',
      amount: 0,
      detail: `Approved Milestone #${Number(l.args.milestoneId)} (>50%)`,
    })),
    ...msRejLogs.map((l) => ({
      log: l,
      type: 'MilestoneRejected',
      campaignId: Number(l.args.campaignId),
      actor: '',
      amount: 0,
      detail: `Rejected Milestone #${Number(l.args.milestoneId)}`,
    })),
    ...releasedLogs.map((l) => ({
      log: l,
      type: 'FundsReleased',
      campaignId: Number(l.args.campaignId),
      actor: l.args.creator,
      amount: Number(formatEther(l.args.amount)),
      detail: `Released funds for Milestone #${Number(l.args.milestoneId)}`,
    })),
    ...refundLogs.map((l) => ({
      log: l,
      type: 'RefundClaimed',
      campaignId: Number(l.args.campaignId),
      actor: l.args.contributor,
      amount: Number(formatEther(l.args.amount)),
      detail: 'Claimed 100% failed-campaign refund',
    })),
  ];

  const transactions = await Promise.all(
    rawTxEntries.map(async (entry) => ({
      id: `${entry.log.transactionHash}-${entry.log.index}`,
      type: entry.type,
      campaignId: entry.campaignId,
      campaignTitle: campaignTitleMap.get(entry.campaignId) || `Campaign #${entry.campaignId}`,
      actor: entry.actor,
      amount: entry.amount,
      detail: entry.detail,
      txHash: entry.log.transactionHash,
      blockNumber: entry.log.blockNumber,
      timestamp: await getBlockTimestampCached(provider, entry.log.blockNumber, blockTsCache),
      simulated: false,
    }))
  );

  // Order campaigns newest first and transactions newest first
  campaigns.sort((a, b) => b.id - a.id);
  transactions.sort((a, b) => b.blockNumber - a.blockNumber || b.timestamp - a.timestamp);

  return {
    contractAddress,
    chainTimestamp,
    votingConfig: {
      minVotingSeconds: Number(minVotingRaw),
      defaultVotingSeconds: Number(defaultVotingRaw),
      maxVotingSeconds: Number(maxVotingRaw),
    },
    campaigns,
    transactions,
  };
}

async function executeContractTx(label, txCallFn, onStage) {
  try {
    onStage?.({
      active: true,
      stage: 'wallet',
      label,
      txHash: '',
      message: 'Waiting for wallet confirmation in MetaMask...',
    });

    const tx = await txCallFn();

    onStage?.({
      active: true,
      stage: 'submitted',
      label,
      txHash: tx.hash,
      message: 'Transaction submitted. Waiting for block confirmation...',
    });

    const receipt = await tx.wait();
    if (!receipt || receipt.status !== 1) {
      throw new Error('Transaction reverted on-chain.');
    }

    onStage?.({
      active: true,
      stage: 'confirmed',
      label,
      txHash: receipt.hash,
      message: 'Transaction confirmed on-chain!',
    });

    return { txHash: receipt.hash, receipt };
  } catch (err) {
    const friendlyMsg = parseWeb3Error(err);
    onStage?.({
      active: false,
      stage: 'failed',
      label,
      txHash: err?.transactionHash || '',
      message: friendlyMsg,
    });
    throw new Error(friendlyMsg);
  }
}

export const web3ContractService = {
  async createCampaign(signer, chainId, payload, onStage) {
    const contractAddress = getValidatedContractAddress(chainId);
    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, signer);

    const latestBlock = await signer.provider.getBlock('latest');
    const wallClockTs = Math.floor(Date.now() / 1000);
    const baseTs = Math.max(latestBlock ? Number(latestBlock.timestamp) : 0, wallClockTs);
    const deadline = BigInt(baseTs + Math.round(Number(payload.deadlineMinutes) * 60));
    const goalWei = parseEther(String(payload.goal));

    const { txHash, receipt } = await executeContractTx(
      'Create Campaign',
      () =>
        contract.createCampaign(
          payload.title.trim(),
          payload.description.trim(),
          payload.category,
          (payload.imageUrl || '').trim(),
          goalWei,
          deadline
        ),
      onStage
    );

    let createdId = null;
    for (const log of receipt.logs || []) {
      try {
        const parsed = iface.parseLog(log);
        if (parsed?.name === 'CampaignCreated') {
          createdId = Number(parsed.args.campaignId);
          break;
        }
      } catch {
        // Skip unrelated logs
      }
    }
    if (!createdId) {
      createdId = Number(await contract.campaignCount());
    }

    return { txHash, campaign: { id: createdId } };
  },

  async contribute(signer, chainId, campaignId, amountEth, onStage) {
    const contractAddress = getValidatedContractAddress(chainId);
    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, signer);
    const valueWei = parseEther(String(amountEth));

    return executeContractTx(
      'Contribute Test ETH',
      () => contract.contribute(BigInt(campaignId), { value: valueWei }),
      onStage
    );
  },

  async requestMilestone(signer, chainId, campaignId, payload, onStage) {
    const contractAddress = getValidatedContractAddress(chainId);
    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, signer);
    const amountWei = parseEther(String(payload.requestedAmount));
    const duration = BigInt(payload.votingDurationSeconds || 0);

    return executeContractTx(
      'Request Milestone',
      () =>
        contract.requestMilestone(
          BigInt(campaignId),
          payload.title.trim(),
          payload.description.trim(),
          amountWei,
          duration
        ),
      onStage
    );
  },

  async voteOnMilestone(signer, chainId, campaignId, milestoneId, support, onStage) {
    const contractAddress = getValidatedContractAddress(chainId);
    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, signer);

    return executeContractTx(
      'Submit Milestone Vote',
      () => contract.voteOnMilestone(BigInt(campaignId), BigInt(milestoneId), Boolean(support)),
      onStage
    );
  },

  async finalizeMilestone(signer, chainId, campaignId, milestoneId, onStage) {
    const contractAddress = getValidatedContractAddress(chainId);
    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, signer);

    return executeContractTx(
      'Finalize Milestone',
      () => contract.finalizeMilestone(BigInt(campaignId), BigInt(milestoneId)),
      onStage
    );
  },

  async releaseFunds(signer, chainId, campaignId, milestoneId, onStage) {
    const contractAddress = getValidatedContractAddress(chainId);
    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, signer);

    return executeContractTx(
      'Release Milestone Funds',
      () => contract.releaseFunds(BigInt(campaignId), BigInt(milestoneId)),
      onStage
    );
  },

  async claimRefund(signer, chainId, campaignId, onStage) {
    const contractAddress = getValidatedContractAddress(chainId);
    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, signer);

    return executeContractTx(
      'Claim 100% Refund',
      () => contract.claimRefund(BigInt(campaignId)),
      onStage
    );
  },
};
