/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Greeks } from '../types';

/**
 * Standard Normal Probability Density Function (PDF)
 */
function normalPDF(x: number): number {
  return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI);
}

/**
 * Cumulative Standard Normal Distribution (approximation via rational formula)
 */
function normalCDF(x: number): number {
  const t = 1.0 / (1.0 + 0.2316419 * Math.abs(x));
  const d = 0.39894228;
  const p = (((((1.330274429 * t - 1.821255978) * t + 1.781477937) * t - 0.356563782) * t + 0.319381530) * t) * d * Math.exp(-0.5 * x * x);
  const prob = x >= 0 ? 1.0 - p : p;
  return prob;
}

/**
 * Calculates option price and all standard Greeks via Black-Scholes formula
 * @param S Current stock price (Spot)
 * @param K Option strike price
 * @param tDays Target days until expiration
 * @param v Annualized volatility (e.g. 0.30 for 30%)
 * @param r Annualized risk-free interest rate (e.g. 0.045 for 4.5%)
 * @param type CALL or PUT
 */
export function calculateBlackScholes(
  S: number,
  K: number,
  tDays: number,
  v: number,
  r: number,
  type: 'CALL' | 'PUT'
): { price: number; greeks: Greeks } {
  // Guard boundary for expiration
  if (tDays <= 0) {
    const expiredPrice = type === 'CALL' ? Math.max(0, S - K) : Math.max(0, K - S);
    return {
      price: expiredPrice,
      greeks: {
        delta: type === 'CALL' ? (S > K ? 1.0 : 0.0) : (S < K ? -1.0 : 0.0),
        gamma: 0.0,
        theta: 0.0,
        vega: 0.0,
      },
    };
  }

  // T is time in years
  const T = Math.max(0.0001, tDays / 365.0);

  const d1 = (Math.log(S / K) + (r + (v * v) / 2.0) * T) / (v * Math.sqrt(T));
  const d2 = d1 - v * Math.sqrt(T);

  const n_d1 = normalCDF(d1);
  const n_d2 = normalCDF(d2);
  const n_minus_d1 = normalCDF(-d1);
  const n_minus_d2 = normalCDF(-d2);

  const pdf_d1 = normalPDF(d1);

  let price = 0.0;
  let delta = 0.0;
  let gamma = 0.0;
  let theta = 0.0;
  let vega = 0.0;

  // Option Premium Calculation
  if (type === 'CALL') {
    price = S * n_d1 - K * Math.exp(-r * T) * n_d2;
    delta = n_d1;
  } else {
    price = K * Math.exp(-r * T) * n_minus_d2 - S * n_minus_d1;
    delta = n_d1 - 1.0; // Same as: -normalCDF(-d1)
  }

  // Gamma and Vega are identical for Calls and Puts
  gamma = pdf_d1 / (S * v * Math.sqrt(T));
  // Vega for 1% change in volatility
  vega = (S * Math.sqrt(T) * pdf_d1) / 100.0;

  // Theta (decay per year; divide by 365 for daily Theta decay representation)
  if (type === 'CALL') {
    const term1 = -(S * pdf_d1 * v) / (2.0 * Math.sqrt(T));
    const term2 = r * K * Math.exp(-r * T) * n_d2;
    theta = (term1 - term2) / 365.0;
  } else {
    const term1 = -(S * pdf_d1 * v) / (2.0 * Math.sqrt(T));
    const term2 = r * K * Math.exp(-r * T) * n_minus_d2;
    theta = (term1 + term2) / 365.0;
  }

  // Float formatting guards
  return {
    price: Math.max(0.01, price),
    greeks: {
      delta: Number(delta.toFixed(4)),
      gamma: Number(gamma.toFixed(4)),
      theta: Number(theta.toFixed(4)),
      vega: Number(vega.toFixed(4)),
    },
  };
}

/**
 * Simulates option price updates given a spot price shift
 * Used in plotting strategy payoff lines at expiration vs target days
 */
export function simulateStrategyPayoff(
  legs: { type: 'CALL' | 'PUT'; direction: 'BUY' | 'SELL'; strike: number; contracts: number }[],
  currentMark: number,
  spotRange: number[],
  tDaysRemaining: number,
  v: number,
  r: number
): { spot: number; payoffAtExpiry: number; valueToday: number }[] {
  return spotRange.map((spot) => {
    let payoffAtExpiry = 0.0;
    let valueToday = 0.0;

    for (const leg of legs) {
      const multiplier = leg.direction === 'BUY' ? 1.0 : -1.0;
      const shares = leg.contracts * 100;

      // Payoff at ultimate expiration (T=0)
      const intrinsic = leg.type === 'CALL'
        ? Math.max(0, spot - leg.strike)
        : Math.max(0, leg.strike - spot);

      // Cost or proceeds basis at contract purchase
      const purchaseValue = multiplier * intrinsic * shares; // hypothetical base
      payoffAtExpiry += multiplier * intrinsic * shares;

      // Present value including remaining time decay
      const evaluated = calculateBlackScholes(spot, leg.strike, tDaysRemaining, v, r, leg.type);
      valueToday += multiplier * evaluated.price * shares;
    }

    return {
      spot,
      payoffAtExpiry,
      valueToday,
    };
  });
}
