import { BrowserProvider, formatEther } from 'ethers';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_TARGET_CHAIN_ID, SUPPORTED_NETWORKS } from '../config/networks';
import { DEMO_ACCOUNTS } from '../data/demoSeedData';
import { verifyContractReadAccess } from '../services/web3ReadService';

const WalletContext = createContext(null);

export function WalletProvider({ children }) {
  const [walletMode, setWalletMode] = useState('demo'); // 'demo' | 'metamask'
  const [isDemoConnected, setIsDemoConnected] = useState(true);
  const [selectedAccountId, setSelectedAccountId] = useState(DEMO_ACCOUNTS[1].id);
  const [demoChainId, setDemoChainId] = useState(DEFAULT_TARGET_CHAIN_ID);
  const [demoBalances, setDemoBalances] = useState(() => {
    const map = {};
    DEMO_ACCOUNTS.forEach((acc) => {
      map[acc.address] = acc.balanceEth;
    });
    return map;
  });

  const [mmAccount, setMmAccount] = useState('');
  const [mmChainId, setMmChainId] = useState(DEFAULT_TARGET_CHAIN_ID);
  const [mmBalanceEth, setMmBalanceEth] = useState(0);
  const [walletError, setWalletError] = useState('');
  const [contractReadState, setContractReadState] = useState({
    status: 'idle',
    address: '',
    chainId: DEFAULT_TARGET_CHAIN_ID,
    campaignCount: null,
    error: '',
  });

  const hasMetaMask = typeof window !== 'undefined' && Boolean(window.ethereum);

  const syncMetaMaskState = useCallback(async (explicitAccounts) => {
    if (typeof window === 'undefined' || !window.ethereum) return false;
    const provider = new BrowserProvider(window.ethereum);
    const accounts = explicitAccounts || (await provider.send('eth_accounts', []));

    if (!accounts || accounts.length === 0) {
      setMmAccount('');
      setMmBalanceEth(0);
      return false;
    }

    const activeAddr = accounts[0];
    const [net, rawBalance] = await Promise.all([
      provider.getNetwork(),
      provider.getBalance(activeAddr),
    ]);
    const numericChainId = Number(net.chainId);

    setMmAccount(activeAddr);
    setMmChainId(numericChainId);
    setMmBalanceEth(Number(formatEther(rawBalance)));
    setWalletError('');
    return { address: activeAddr, chainId: numericChainId };
  }, []);

  const refreshContractRead = useCallback(async (targetChainId, useMetaMask) => {
    setContractReadState((prev) => ({ ...prev, status: 'loading', error: '' }));
    const result = await verifyContractReadAccess(targetChainId, useMetaMask);
    setContractReadState(result);
    return result;
  }, []);

  const refreshWalletBalance = useCallback(async () => {
    if (walletMode !== 'metamask' || !hasMetaMask || !mmAccount) return;
    try {
      const provider = new BrowserProvider(window.ethereum);
      const rawBalance = await provider.getBalance(mmAccount);
      setMmBalanceEth(Number(formatEther(rawBalance)));
    } catch {
      // Ignore transient balance refresh failure
    }
  }, [walletMode, hasMetaMask, mmAccount]);

  const getReadProvider = useCallback(() => {
    if (walletMode !== 'metamask' || !hasMetaMask) return null;
    return new BrowserProvider(window.ethereum);
  }, [walletMode, hasMetaMask]);

  const getSigner = useCallback(async () => {
    if (walletMode !== 'metamask') {
      throw new Error('Switch to MetaMask Web3 Mode to send on-chain transactions.');
    }
    if (!hasMetaMask) {
      throw new Error('MetaMask extension not detected.');
    }
    const provider = new BrowserProvider(window.ethereum);
    return provider.getSigner();
  }, [walletMode, hasMetaMask]);

  const connectMetaMask = useCallback(async () => {
    setWalletError('');
    if (!hasMetaMask) {
      setWalletError(
        'MetaMask was not detected in this browser. Install MetaMask or continue using Phase 2 Demo Mode.'
      );
      return false;
    }

    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send('eth_requestAccounts', []);
      const synced = await syncMetaMaskState(accounts);
      if (synced) {
        setWalletMode('metamask');
        await refreshContractRead(synced.chainId, true);
        return true;
      }
      return false;
    } catch (err) {
      if (err?.code === 4001 || err?.code === 'ACTION_REJECTED') {
        setWalletError('MetaMask connection request was rejected.');
      } else {
        setWalletError(err?.shortMessage || err?.message || 'Failed to connect MetaMask.');
      }
      return false;
    }
  }, [hasMetaMask, syncMetaMaskState, refreshContractRead]);

  const switchToLocalHardhatNetwork = useCallback(async () => {
    if (walletMode !== 'metamask') {
      setDemoChainId(31337);
      return true;
    }
    if (!hasMetaMask) {
      setWalletError('MetaMask is required to switch networks.');
      return false;
    }

    const hardhat = SUPPORTED_NETWORKS[31337];
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: hardhat.hexChainId }],
      });
      const synced = await syncMetaMaskState();
      if (synced) await refreshContractRead(synced.chainId, true);
      return true;
    } catch (err) {
      if (err?.code === 4902) {
        try {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: hardhat.hexChainId,
                chainName: hardhat.name,
                rpcUrls: [hardhat.rpcUrl],
                nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
              },
            ],
          });
          const synced = await syncMetaMaskState();
          if (synced) await refreshContractRead(synced.chainId, true);
          return true;
        } catch (addErr) {
          setWalletError(addErr?.message || 'Could not add Hardhat Localhost (31337) to MetaMask.');
          return false;
        }
      }
      setWalletError(err?.message || 'Failed to switch network in MetaMask.');
      return false;
    }
  }, [walletMode, hasMetaMask, syncMetaMaskState, refreshContractRead]);

  const switchToSepoliaNetwork = useCallback(async () => {
    if (walletMode !== 'metamask') {
      setDemoChainId(11155111);
      return true;
    }
    if (!hasMetaMask) return false;
    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: SUPPORTED_NETWORKS[11155111].hexChainId }],
      });
      const synced = await syncMetaMaskState();
      if (synced) await refreshContractRead(synced.chainId, true);
      return true;
    } catch (err) {
      setWalletError(err?.message || 'Failed to switch to Sepolia in MetaMask.');
      return false;
    }
  }, [walletMode, hasMetaMask, syncMetaMaskState, refreshContractRead]);

  useEffect(() => {
    if (walletMode !== 'metamask' || !hasMetaMask) return undefined;

    const handleAccountsChanged = async (accounts) => {
      if (!accounts || accounts.length === 0) {
        setMmAccount('');
        setMmBalanceEth(0);
        setWalletError('MetaMask account disconnected.');
      } else {
        const synced = await syncMetaMaskState(accounts);
        if (synced) await refreshContractRead(synced.chainId, true);
      }
    };

    const handleChainChanged = async () => {
      const synced = await syncMetaMaskState();
      if (synced) await refreshContractRead(synced.chainId, true);
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    window.ethereum.on('chainChanged', handleChainChanged);
    return () => {
      window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
      window.ethereum.removeListener('chainChanged', handleChainChanged);
    };
  }, [walletMode, hasMetaMask, syncMetaMaskState, refreshContractRead]);

  // Initial lightweight local contract read verification on Hardhat Localhost (31337)
  useEffect(() => {
    let active = true;
    verifyContractReadAccess(DEFAULT_TARGET_CHAIN_ID, false).then((result) => {
      if (active) setContractReadState(result);
    });
    return () => {
      active = false;
    };
  }, []);

  const isDemoMode = walletMode === 'demo';
  const activeDemoAccount =
    DEMO_ACCOUNTS.find((a) => a.id === selectedAccountId) || DEMO_ACCOUNTS[0];

  const isConnected = isDemoMode ? isDemoConnected : Boolean(mmAccount);
  const account = isDemoMode ? (isDemoConnected ? activeDemoAccount.address : '') : mmAccount;
  const balanceEth = isDemoMode
    ? isDemoConnected
      ? demoBalances[activeDemoAccount.address] ?? activeDemoAccount.balanceEth
      : 0
    : mmBalanceEth;
  const chainId = isDemoMode ? demoChainId : mmChainId;

  const network = useMemo(
    () =>
      SUPPORTED_NETWORKS[chainId] || {
        chainId,
        name: `Unsupported Network (Chain ${chainId})`,
        shortName: `Chain ${chainId}`,
        currencySymbol: 'ETH',
        isTestnet: false,
      },
    [chainId]
  );

  const isWrongNetwork = isConnected && !SUPPORTED_NETWORKS[chainId];

  const value = useMemo(
    () => ({
      walletMode,
      isDemoMode,
      hasMetaMask,
      isConnected,
      account,
      activeAccountMeta: isDemoMode && isDemoConnected ? activeDemoAccount : null,
      balanceEth,
      chainId,
      network,
      isWrongNetwork,
      walletError,
      clearWalletError: () => setWalletError(''),
      contractReadState,
      refreshContractRead: () => refreshContractRead(chainId, !isDemoMode && isConnected),
      refreshWalletBalance,
      getReadProvider,
      getSigner,
      demoAccounts: DEMO_ACCOUNTS,
      connectWallet: () => {
        if (isDemoMode) {
          setIsDemoConnected(true);
          setWalletError('');
        } else {
          connectMetaMask();
        }
      },
      connectMetaMask,
      switchToDemoMode: () => {
        setWalletMode('demo');
        setIsDemoConnected(true);
        setWalletError('');
      },
      disconnectWallet: () => {
        if (isDemoMode) {
          setIsDemoConnected(false);
        } else {
          setMmAccount('');
          setMmBalanceEth(0);
          setWalletMode('demo');
          setIsDemoConnected(false);
        }
      },
      switchDemoAccount: (accountId) => {
        setWalletMode('demo');
        setSelectedAccountId(accountId);
        setIsDemoConnected(true);
        setWalletError('');
      },
      switchNetwork: (nextChainId) => {
        const target = Number(nextChainId);
        if (!isDemoMode) {
          if (target === 31337) switchToLocalHardhatNetwork();
          else if (target === 11155111) switchToSepoliaNetwork();
          return;
        }
        setDemoChainId(target);
      },
      switchToLocalHardhatNetwork,
      switchToSepoliaNetwork,
      adjustDemoBalance: (address, deltaEth) => {
        setDemoBalances((prev) => ({
          ...prev,
          [address]: Math.max(0, Number(((prev[address] ?? 0) + deltaEth).toFixed(6))),
        }));
      },
    }),
    [
      walletMode,
      isDemoMode,
      hasMetaMask,
      isConnected,
      isDemoConnected,
      account,
      activeDemoAccount,
      balanceEth,
      chainId,
      network,
      isWrongNetwork,
      walletError,
      contractReadState,
      refreshContractRead,
      refreshWalletBalance,
      getReadProvider,
      getSigner,
      connectMetaMask,
      switchToLocalHardhatNetwork,
      switchToSepoliaNetwork,
    ]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error('useWallet must be used within WalletProvider');
  return ctx;
}
