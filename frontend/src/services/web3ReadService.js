import { BrowserProvider, Contract, JsonRpcProvider } from 'ethers';
import {
  CONTRACT_CONFIG,
  SUPPORTED_NETWORKS,
  getContractAddressForChain,
  isValidEvmAddress,
} from '../config/networks';

/**
 * Verifies read-only contract access against the deployed TrustFundX contract
 * using Ethers.js v6 (BrowserProvider when MetaMask is active, or Hardhat local RPC).
 */
export async function verifyContractReadAccess(chainId, useMetaMaskProvider = false) {
  const targetChainId = Number(chainId);
  const contractAddress = getContractAddressForChain(targetChainId);

  if (!isValidEvmAddress(contractAddress)) {
    return {
      status: 'unavailable',
      address: '',
      chainId: targetChainId,
      error: `No deployed TrustFundX contract address configured for Chain ID ${targetChainId}.`,
    };
  }

  let provider;
  try {
    if (useMetaMaskProvider && typeof window !== 'undefined' && window.ethereum) {
      provider = new BrowserProvider(window.ethereum);
    } else if (SUPPORTED_NETWORKS[targetChainId]?.rpcUrl) {
      provider = new JsonRpcProvider(SUPPORTED_NETWORKS[targetChainId].rpcUrl);
    } else {
      return {
        status: 'unavailable',
        address: contractAddress,
        chainId: targetChainId,
        error: 'Connect MetaMask to query this network.',
      };
    }

    const code = await provider.getCode(contractAddress);
    if (!code || code === '0x') {
      return {
        status: 'unavailable',
        address: contractAddress,
        chainId: targetChainId,
        error:
          targetChainId === 31337
            ? 'No contract bytecode found at address on localhost:8545. Ensure Hardhat node is running and contract is deployed.'
            : 'No contract bytecode found on this network.',
      };
    }

    const contract = new Contract(contractAddress, CONTRACT_CONFIG.abi, provider);
    const [count, minVoting, defaultVoting, maxVoting] = await Promise.all([
      contract.campaignCount(),
      contract.MIN_VOTING_DURATION(),
      contract.DEFAULT_VOTING_DURATION(),
      contract.MAX_VOTING_DURATION(),
    ]);

    return {
      status: 'connected',
      address: contractAddress,
      chainId: targetChainId,
      campaignCount: Number(count),
      minVotingSeconds: Number(minVoting),
      defaultVotingSeconds: Number(defaultVoting),
      maxVotingSeconds: Number(maxVoting),
      error: '',
    };
  } catch (err) {
    return {
      status: 'unavailable',
      address: contractAddress,
      chainId: targetChainId,
      error:
        targetChainId === 31337
          ? 'Could not reach Hardhat local node at http://127.0.0.1:8545.'
          : err?.shortMessage || err?.message || 'Contract read failed.',
    };
  }
}
