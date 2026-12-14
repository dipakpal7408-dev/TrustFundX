import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { createInitialDemoState } from '../data/demoSeedData';
import { contractService } from '../services/contractService';
import {
  fetchAllOnChainState,
  parseWeb3Error,
  web3ContractService,
} from '../services/web3ContractService';
import { useWallet } from './WalletContext';

const CampaignContext = createContext(null);

export function CampaignProvider({ children }) {
  const {
    account,
    chainId,
    isConnected,
    isWrongNetwork,
    isDemoMode,
    getReadProvider,
    getSigner,
    refreshWalletBalance,
    refreshContractRead,
    adjustDemoBalance,
  } = useWallet();

  const [demoState, setDemoState] = useState(createInitialDemoState);
  const [web3State, setWeb3State] = useState({
    campaigns: [],
    transactions: [],
    chainTimestamp: null,
    votingConfig: null,
    loading: false,
    error: '',
  });
  const [txBusy, setTxBusy] = useState(false);
  const [txStatus, setTxStatus] = useState({
    active: false,
    stage: 'idle', // 'idle' | 'wallet' | 'submitted' | 'confirmed' | 'failed'
    label: '',
    txHash: '',
    message: '',
  });
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 7000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const clearTxStatus = useCallback(() => {
    setTxStatus({ active: false, stage: 'idle', label: '', txHash: '', message: '' });
  }, []);

  const refreshWeb3Data = useCallback(async () => {
    if (isDemoMode) return null;

    if (!isConnected || !account) {
      setWeb3State({
        campaigns: [],
        transactions: [],
        chainTimestamp: null,
        votingConfig: null,
        loading: false,
        error: 'Connect MetaMask to load live blockchain campaigns.',
      });
      return null;
    }

    if (isWrongNetwork) {
      setWeb3State({
        campaigns: [],
        transactions: [],
        chainTimestamp: null,
        votingConfig: null,
        loading: false,
        error: 'Wrong network selected. Switch MetaMask to Hardhat Localhost (31337).',
      });
      return null;
    }

    const provider = getReadProvider();
    if (!provider) {
      setWeb3State((prev) => ({
        ...prev,
        loading: false,
        error: 'MetaMask provider unavailable.',
      }));
      return null;
    }

    setWeb3State((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const liveData = await fetchAllOnChainState(provider, chainId);
      setWeb3State({
        campaigns: liveData.campaigns,
        transactions: liveData.transactions,
        chainTimestamp: liveData.chainTimestamp,
        votingConfig: liveData.votingConfig,
        loading: false,
        error: '',
      });
      return liveData;
    } catch (err) {
      setWeb3State({
        campaigns: [],
        transactions: [],
        chainTimestamp: null,
        votingConfig: null,
        loading: false,
        error: parseWeb3Error(err),
      });
      return null;
    }
  }, [isDemoMode, isConnected, account, isWrongNetwork, getReadProvider, chainId]);

  useEffect(() => {
    if (isDemoMode) return undefined;
    let active = true;
    Promise.resolve().then(() => {
      if (active) refreshWeb3Data();
    });
    return () => {
      active = false;
    };
  }, [isDemoMode, refreshWeb3Data]);

  const guardAction = useCallback(() => {
    if (txBusy) {
      throw new Error('Another transaction is already pending. Please wait for confirmation.');
    }
    if (!isConnected || !account) {
      throw new Error('Wallet is disconnected. Connect your wallet before submitting transactions.');
    }
    if (isWrongNetwork) {
      throw new Error('Wrong network selected. Switch to Hardhat Local (31337) or Sepolia Testnet.');
    }
  }, [txBusy, isConnected, account, isWrongNetwork]);

  const runAction = useCallback(
    async (label, demoOperation, web3Operation, onDemoSuccess) => {
      setTxBusy(true);
      try {
        guardAction();

        if (isDemoMode) {
          const result = await demoOperation();
          setDemoState(result.nextState);
          if (onDemoSuccess) onDemoSuccess(result);
          addToast({
            type: 'success',
            title: `${label} (Simulated Tx)`,
            message: `Simulated hash: ${result.txHash.slice(0, 18)}...`,
            txHash: result.txHash,
            simulated: true,
          });
          return result;
        }

        const signer = await getSigner();
        const result = await web3Operation(signer, (statusUpdate) => {
          setTxStatus(statusUpdate);
        });

        await Promise.all([refreshWeb3Data(), refreshWalletBalance(), refreshContractRead()]);

        addToast({
          type: 'success',
          title: `${label} Confirmed`,
          message: 'Transaction confirmed on Hardhat local blockchain.',
          txHash: result.txHash,
          simulated: false,
        });
        return result;
      } catch (err) {
        const msg = err?.message || 'Transaction failed.';
        addToast({
          type: 'error',
          title: `${label} Failed`,
          message: msg,
        });
        throw err;
      } finally {
        setTxBusy(false);
      }
    },
    [
      guardAction,
      isDemoMode,
      getSigner,
      refreshWeb3Data,
      refreshWalletBalance,
      refreshContractRead,
      addToast,
    ]
  );

  const campaigns = isDemoMode ? demoState.campaigns : web3State.campaigns;
  const transactions = isDemoMode ? demoState.transactions : web3State.transactions;
  const isLiveContract = !isDemoMode && isConnected && !isWrongNetwork && !web3State.error;

  const value = useMemo(
    () => ({
      campaigns,
      transactions,
      isLiveContract,
      web3Loading: !isDemoMode && web3State.loading,
      web3Error: !isDemoMode ? web3State.error : '',
      chainTimestamp: !isDemoMode ? web3State.chainTimestamp : null,
      votingConfig: !isDemoMode ? web3State.votingConfig : null,
      refreshWeb3Data,
      txBusy,
      txStatus,
      clearTxStatus,
      toasts,
      dismissToast,
      addToast,
      createCampaign: (payload) =>
        runAction(
          'Create Campaign',
          () => contractService.createCampaign(demoState, payload, account),
          (signer, onStage) => web3ContractService.createCampaign(signer, chainId, payload, onStage)
        ),
      contribute: (campaignId, amountEth) =>
        runAction(
          'Contribute Test ETH',
          () => contractService.contribute(demoState, campaignId, amountEth, account),
          (signer, onStage) =>
            web3ContractService.contribute(signer, chainId, campaignId, amountEth, onStage),
          () => adjustDemoBalance(account, -Number(amountEth))
        ),
      requestMilestone: (campaignId, payload) =>
        runAction(
          'Request Milestone',
          () => contractService.requestMilestone(demoState, campaignId, payload, account),
          (signer, onStage) =>
            web3ContractService.requestMilestone(signer, chainId, campaignId, payload, onStage)
        ),
      voteOnMilestone: (campaignId, milestoneId, support) =>
        runAction(
          'Submit Vote',
          () =>
            contractService.voteOnMilestone(demoState, campaignId, milestoneId, support, account),
          (signer, onStage) =>
            web3ContractService.voteOnMilestone(
              signer,
              chainId,
              campaignId,
              milestoneId,
              support,
              onStage
            )
        ),
      finalizeMilestone: (campaignId, milestoneId) =>
        runAction(
          'Finalize Milestone',
          () => contractService.finalizeMilestone(demoState, campaignId, milestoneId, account),
          (signer, onStage) =>
            web3ContractService.finalizeMilestone(signer, chainId, campaignId, milestoneId, onStage)
        ),
      releaseFunds: (campaignId, milestoneId) =>
        runAction(
          'Release Funds',
          () => contractService.releaseFunds(demoState, campaignId, milestoneId, account),
          (signer, onStage) =>
            web3ContractService.releaseFunds(signer, chainId, campaignId, milestoneId, onStage)
        ),
      claimRefund: (campaignId) =>
        runAction(
          'Claim Refund',
          () => contractService.claimRefund(demoState, campaignId, account),
          (signer, onStage) => web3ContractService.claimRefund(signer, chainId, campaignId, onStage),
          (res) => adjustDemoBalance(account, res.refundAmount)
        ),
    }),
    [
      campaigns,
      transactions,
      isLiveContract,
      isDemoMode,
      web3State.loading,
      web3State.error,
      web3State.chainTimestamp,
      web3State.votingConfig,
      refreshWeb3Data,
      txBusy,
      txStatus,
      clearTxStatus,
      toasts,
      dismissToast,
      addToast,
      runAction,
      demoState,
      account,
      chainId,
      adjustDemoBalance,
    ]
  );

  return <CampaignContext.Provider value={value}>{children}</CampaignContext.Provider>;
}

export function useCampaigns() {
  const ctx = useContext(CampaignContext);
  if (!ctx) throw new Error('useCampaigns must be used within CampaignProvider');
  return ctx;
}
