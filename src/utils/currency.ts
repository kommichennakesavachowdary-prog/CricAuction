import { LeagueId } from '../types';

export function formatCurrency(amount: number, league: LeagueId = 'IPL'): string {
  if (!amount || amount <= 0) {
    return league === 'HUNDRED' ? '£0' : '₹0';
  }
  if (league === 'HUNDRED') {
    if (amount >= 1000) {
      const m = amount / 1000;
      return `£${Number.isInteger(m) ? m : m.toFixed(2).replace(/\.?0+$/, '')}M`;
    }
    return `£${Math.round(amount)}k`;
  }
  // IPL: stored in Lakhs (100 = ₹1 Cr)
  if (amount >= 100) {
    const cr = amount / 100;
    return `₹${cr.toFixed(2).replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')} Cr`;
  }
  return `₹${Math.round(amount)} L`;
}

export function getBidIncrement(currentBid: number, league: LeagueId): number {
  if (league === 'HUNDRED') {
    return currentBid >= 100 ? 20 : 10; // +£20k at/above £100k, +£10k below
  }
  return currentBid >= 500 ? 25 : 20; // +₹25 L at/above ₹5 Cr, +₹20 L below
}

export function formatTimeAgo(timestamp: number): string {
  const diff = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
