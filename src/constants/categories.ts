import type { CurrencyCode } from '../types/budget';

export const DEFAULT_CATEGORIES: readonly string[] = [
  'Alimentation',
  'Transport',
  'Logement',
  'Santé',
  'Communication',
  'Loisirs',
  'Famille',
  'Shopping',
  'Études',
  'Factures',
  'Autres',
] as const;

export interface CurrencyOption {
  code: CurrencyCode;
  label: string;
  symbol: string;
}

export const CURRENCIES: readonly CurrencyOption[] = [
  { code: 'FCFA', label: 'Franc CFA (FCFA / XOF)', symbol: 'FCFA' },
  { code: 'EUR', label: 'Euro (EUR)', symbol: '€' },
  { code: 'USD', label: 'Dollar US (USD)', symbol: '$' },
  { code: 'CAD', label: 'Dollar canadien (CAD)', symbol: 'CAD' },
  { code: 'CHF', label: 'Franc suisse (CHF)', symbol: 'CHF' },
  { code: 'GBP', label: 'Livre sterling (GBP)', symbol: '£' },
] as const;

export function getCurrencySymbol(code: CurrencyCode): string {
  return CURRENCIES.find((c) => c.code === code)?.symbol ?? 'FCFA';
}
