/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Candlestick {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export type AssetType = 'equity' | 'forex';

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  currentPrice: number;
  previousPrice: number;
  changePercent: number;
  history: Candlestick[];
  iv: number; // Implied Volatility (annualized, e.g. 0.35 = 35%)
  riskFreeRate: number; // Risk-free rate (e.g. 0.045 = 4.5%)
}

export interface Greeks {
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
}

export interface OptionContract {
  id: string;
  assetId: string;
  type: 'CALL' | 'PUT';
  strike: number;
  expirationDaysRemaining: number;
  initialExpiryDays: number;
  purchasePremium: number; // premium paid/received per share
  contractsCount: number; // 1 contract = 100 shares representation
  currentPremium: number;
  greeks: Greeks;
  openPriceAtPurchase: number;
  openTime: string;
  status: 'OPEN' | 'CLOSED' | 'EXPIRED';
  closeTime?: string;
  closePremium?: string | number;
  pnl: number;
}

export interface ForexPosition {
  id: string;
  assetId: string;
  type: 'LONG' | 'SHORT';
  entryPrice: number;
  leverage: number;
  margin: number; // Collateral allocated in USD
  sizeUnits: number; // Position size in units of base currency
  currentPrice: number;
  liquidationPrice: number;
  takeProfit?: number;
  stopLoss?: number;
  openTime: string;
  status: 'OPEN' | 'CLOSED' | 'LIQUIDATED';
  closeTime?: string;
  closePrice?: number;
  pnl: number;
}

export interface TradeLog {
  id: string;
  assetId: string;
  type: 'OPTION_BUY' | 'OPTION_CLOSE' | 'OPTION_EXPIRY' | 'FOREX_OPEN' | 'FOREX_CLOSE' | 'FOREX_LIQUIDATE';
  details: string;
  pnl: number;
  timestamp: string;
}

export interface OptionStrategyLeg {
  type: 'CALL' | 'PUT';
  direction: 'BUY' | 'SELL';
  strike: number;
  contracts: number;
}

export interface Portfolio {
  cash: number; // Available purchasing cash
  initialCash: number; // Default baseline e.g. $100k
  marginLocked: number; // Cash allocated to active forex margins / options premiums
}
