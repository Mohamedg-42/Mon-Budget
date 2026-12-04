import type { AppDataSnapshot, CurrencyCode, Expense } from '../types/budget';
import { formatDateFR } from './calculations';

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(';') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildExpensesCSV(expenses: Expense[], currency: CurrencyCode): string {
  const headers = ['Date', 'Nom', 'Description', 'Catégorie', `Montant (${currency})`];
  const rows = expenses.map((e) => [
    formatDateFR(e.date),
    e.name,
    e.description,
    e.category,
    e.amount,
  ]);
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(';'));
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseBackupJSON(raw: string): AppDataSnapshot {
  const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.settings ||
    !Array.isArray(parsed.periods) ||
    !Array.isArray(parsed.expenses) ||
    !Array.isArray(parsed.savingsMovements)
  ) {
    throw new Error('Format de sauvegarde JSON invalide.');
  }
  return {
    version: parsed.version ?? 1,
    exportedAt: parsed.exportedAt ?? new Date().toISOString(),
    settings: parsed.settings,
    periods: parsed.periods,
    expenses: parsed.expenses,
    savingsMovements: parsed.savingsMovements,
  };
}
