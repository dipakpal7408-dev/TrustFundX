import contractArtifact from './contractArtifact.json';

export const SAFETY_WARNING_TEXT =
  'ACADEMIC TESTNET DEMO — TEST TOKENS ONLY — NO REAL FUNDS — NOT A PUBLIC FUNDRAISING SERVICE.';

export const SUPPORTED_NETWORKS = {
  31337: {
    chainId: 31337,
    hexChainId: '0x7a69',
    name: 'Hardhat Localhost (31337)',
    shortName: 'Hardhat Local',
    currencySymbol: 'ETH',
    rpcUrl: 'http://127.0.0.1:8545',
    explorerUrl: '',
    isTestnet: true,
  },
  11155111: {
    chainId: 11155111,
    hexChainId: '0xaa36a7',
    name: 'Ethereum Sepolia Testnet',
    shortName: 'Sepolia',
    currencySymbol: 'SepoliaETH',
    rpcUrl: '',
    explorerUrl: 'https://sepolia.etherscan.io',
    isTestnet: true,
  },
};

export const DEFAULT_TARGET_CHAIN_ID = 31337;

export function isValidEvmAddress(address) {
  return typeof address === 'string' && /^0x[0-9a-fA-F]{40}$/.test(address);
}

export function isValidTxHash(txHash) {
  return typeof txHash === 'string' && /^0x[0-9a-fA-F]{64}$/.test(txHash);
}

export function getContractAddressForChain(chainId) {
  const envAddress = import.meta.env.VITE_CONTRACT_ADDRESS;
  if (isValidEvmAddress(envAddress) && Number(chainId) === 11155111) {
    return envAddress;
  }
  const byChain = contractArtifact?.addressesByChain?.[String(chainId)];
  return isValidEvmAddress(byChain) ? byChain : '';
}

export const CONTRACT_CONFIG = {
  contractName: contractArtifact?.contractName || 'TrustFundX',
  address: import.meta.env.VITE_CONTRACT_ADDRESS || contractArtifact?.address || '',
  chainId: contractArtifact?.chainId || DEFAULT_TARGET_CHAIN_ID,
  addressesByChain: contractArtifact?.addressesByChain || {},
  abi: contractArtifact?.abi || [],
  mode: import.meta.env.VITE_CONTRACT_ADDRESS ? 'sepolia' : 'local-hardhat',
};

export function hasDeployedSepoliaContract(chainId) {
  return Number(chainId) === 11155111 && isValidEvmAddress(getContractAddressForChain(11155111));
}

export function getSepoliaAddressUrl(address, chainId) {
  if (!hasDeployedSepoliaContract(chainId) || !isValidEvmAddress(address)) return '';
  return `${SUPPORTED_NETWORKS[11155111].explorerUrl}/address/${address}`;
}

export function getSepoliaTxUrl(txHash, chainId, isSimulated = true) {
  if (isSimulated || !hasDeployedSepoliaContract(chainId) || !isValidTxHash(txHash)) return '';
  return `${SUPPORTED_NETWORKS[11155111].explorerUrl}/tx/${txHash}`;
}

export const CAMPAIGN_CATEGORIES = [
  'Education',
  'Healthcare',
  'Open Source',
  'Clean Energy',
  'Community',
  'Research',
];

export const VOTING_DURATION_PRESETS = [
  { label: 'Demo (5 mins)', seconds: 5 * 60 },
  { label: '1 Day', seconds: 24 * 60 * 60 },
  { label: '3 Days (Default)', seconds: 3 * 24 * 60 * 60 },
  { label: '7 Days', seconds: 7 * 24 * 60 * 60 },
];
