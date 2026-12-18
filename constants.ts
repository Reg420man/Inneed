export const APP_URL = process.env.EXPO_PUBLIC_APP_URL ?? 'https://inneedmarketplace.com';

export const COLORS = {
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  background: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  success: '#16A34A',
  warning: '#D97706',
  error: '#DC2626',
  white: '#FFFFFF',
} as const;

export const BOOST_PRICES = {
  standard: 2.99,
  featured: 6.99,
  urgent: 12.99,
} as const;

export const TRANSACTION_FEE = {
  percentage: 5,
  minimum: 0.5,
} as const;
