export const THEME_STORAGE_KEY = 'trustfundx_theme_config_v1';

export const THEME_PRESETS = [
  {
    id: 'dark-premium',
    name: 'Dark Premium',
    subtitle: 'Black & Gold (Default)',
    description: 'Deep charcoal surfaces with signature TrustFundX gold highlights.',
    swatches: ['#0b0c10', '#171a22', '#e5b84b', '#f8fafc'],
    defaultPrimary: '#e5b84b',
    defaultSecondary: '#f8fafc',
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    subtitle: 'White & Slate Grey',
    description: 'High-clarity daylight palette tailored for classroom projectors & reports.',
    swatches: ['#f8fafc', '#ffffff', '#1e293b', '#b45309'],
    defaultPrimary: '#1e293b',
    defaultSecondary: '#b45309',
  },
  {
    id: 'modern-blue',
    name: 'Modern Blue',
    subtitle: 'Navy & Sky Blue',
    description: 'Institutional fintech navy background with vibrant cyan-blue accents.',
    swatches: ['#091124', '#132245', '#38bdf8', '#93c5fd'],
    defaultPrimary: '#38bdf8',
    defaultSecondary: '#93c5fd',
  },
  {
    id: 'royal-purple',
    name: 'Royal Purple',
    subtitle: 'Deep Plum & Violet',
    description: 'Web3-inspired violet studio theme with luminous lavender buttons.',
    swatches: ['#110b1f', '#21173b', '#c084fc', '#f0abfc'],
    defaultPrimary: '#c084fc',
    defaultSecondary: '#f0abfc',
  },
  {
    id: 'emerald',
    name: 'Emerald',
    subtitle: 'Forest & Emerald Green',
    description: 'Clean sustainability-focused dark green palette with emerald controls.',
    swatches: ['#061510', '#102a21', '#10b981', '#a7f3d0'],
    defaultPrimary: '#10b981',
    defaultSecondary: '#a7f3d0',
  },
  {
    id: 'system',
    name: 'System Default',
    subtitle: 'Follows OS Dark / Light Mode',
    description: 'Automatically tracks your operating system preference (Dark Premium or Clean Light).',
    swatches: ['#0b0c10', '#f8fafc', '#e5b84b', '#1e293b'],
    defaultPrimary: '#e5b84b',
    defaultSecondary: '#f8fafc',
  },
];

export const DEFAULT_THEME_CONFIG = {
  themeId: 'dark-premium',
  customPrimary: '',
  customSecondary: '',
};
