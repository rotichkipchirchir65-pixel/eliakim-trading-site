/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Asset, Candlestick } from '../types';

/**
 * Generates initial random-walk candlestick history for an asset
 */
export function generateCandlestickHistory(
  basePrice: number,
  count: number,
  iv: number,
  isForex: boolean
): Candlestick[] {
  const history: Candlestick[] = [];
  let currentPrice = basePrice;
  const now = new Date();

  // Multiplier for tick adjustments
  const volFactor = isForex ? iv / 60.0 : iv / 30.0;

  for (let i = count - 1; i >= 0; i--) {
    const prevTime = new Date(now.getTime() - i * 60000); // 1-minute increments
    const minutes = prevTime.getMinutes();
    const minStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
    const timestamp = `${prevTime.getHours()}:${minStr}`;

    const open = currentPrice;
    const priceChange = currentPrice * (Math.random() - 0.49) * volFactor; // dynamic drift
    const close = Math.max(isForex ? 0.0001 : 0.5, currentPrice + priceChange);

    const high = Math.max(open, close) * (1.0 + Math.random() * (volFactor * 0.4));
    const low = Math.max(isForex ? 0.0001 : 0.1, Math.min(open, close) * (1.0 - Math.random() * (volFactor * 0.4)));

    const rawVolume = isForex
      ? Math.floor(Math.random() * 1500) + 200
      : Math.floor(Math.random() * 80000) + 10000;

    history.push({
      timestamp,
      open: Number(open.toFixed(isForex ? 4 : 2)),
      high: Number(high.toFixed(isForex ? 4 : 2)),
      low: Number(low.toFixed(isForex ? 4 : 2)),
      close: Number(close.toFixed(isForex ? 4 : 2)),
      volume: rawVolume,
    });

    currentPrice = close;
  }

  return history;
}

export const INITIAL_ASSETS: Asset[] = [
  {
    id: 'SPY',
    name: 'SPDR S&P 500 ETF Trust',
    type: 'equity',
    currentPrice: 524.30,
    previousPrice: 522.10,
    changePercent: 0.42,
    history: [], // populated on setup
    iv: 0.16, // 16% IV
    riskFreeRate: 0.045 // 4.5% risk-free yield
  },
  {
    id: 'AAPL',
    name: 'Apple Inc.',
    type: 'equity',
    currentPrice: 182.40,
    previousPrice: 183.90,
    changePercent: -0.82,
    history: [],
    iv: 0.22,
    riskFreeRate: 0.045
  },
  {
    id: 'NVDA',
    name: 'NVIDIA Corporation',
    type: 'equity',
    currentPrice: 124.60,
    previousPrice: 120.10,
    changePercent: 3.75,
    history: [],
    iv: 0.48,
    riskFreeRate: 0.045
  },
  {
    id: 'TSLA',
    name: 'Tesla, Inc.',
    type: 'equity',
    currentPrice: 178.50,
    previousPrice: 181.20,
    changePercent: -1.49,
    history: [],
    iv: 0.42,
    riskFreeRate: 0.045
  },
  {
    id: 'EURUSD',
    name: 'EUR / USD',
    type: 'forex',
    currentPrice: 1.0845,
    previousPrice: 1.0832,
    changePercent: 0.12,
    history: [],
    iv: 0.065, // 6.5% standard forex volatility
    riskFreeRate: 0.040
  },
  {
    id: 'GBPUSD',
    name: 'GBP / USD',
    type: 'forex',
    currentPrice: 1.2672,
    previousPrice: 1.2698,
    changePercent: -0.21,
    history: [],
    iv: 0.072,
    riskFreeRate: 0.045
  },
  {
    id: 'USDJPY',
    name: 'USD / JPY',
    type: 'forex',
    currentPrice: 155.85,
    previousPrice: 155.40,
    changePercent: 0.29,
    history: [],
    iv: 0.095,
    riskFreeRate: 0.048
  },
  {
    id: 'AUDUSD',
    name: 'AUD / USD',
    type: 'forex',
    currentPrice: 0.6624,
    previousPrice: 0.6610,
    changePercent: 0.21,
    history: [],
    iv: 0.085,
    riskFreeRate: 0.040
  }
];

/**
 * Initializes the full asset catalog with ready history
 */
export function getInitializedAssets(): Asset[] {
  return INITIAL_ASSETS.map((asset) => {
    const candles = generateCandlestickHistory(
      asset.currentPrice,
      30, // 30 past points
      asset.iv,
      asset.type === 'forex'
    );
    const lastPrice = candles[candles.length - 1].close;
    const initialPrice = candles[0].open;
    const diff = lastPrice - initialPrice;
    const pct = (diff / initialPrice) * 100;

    return {
      ...asset,
      currentPrice: lastPrice,
      previousPrice: initialPrice,
      changePercent: Number(pct.toFixed(2)),
      history: candles,
    };
  });
}
