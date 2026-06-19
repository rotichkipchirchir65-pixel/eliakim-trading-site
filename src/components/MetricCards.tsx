/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { OptionContract, ForexPosition, Portfolio, TradeLog } from '../types';
import { TrendingUp, TrendingDown, DollarSign, Wallet, ShieldAlert, Award } from 'lucide-react';

interface MetricCardsProps {
  portfolio: Portfolio;
  openOptions: OptionContract[];
  openForex: ForexPosition[];
  tradeLogs: TradeLog[];
}

export default function MetricCards({
  portfolio,
  openOptions,
  openForex,
  tradeLogs,
}: MetricCardsProps) {
  // 1. Options current value calculation (assets owned)
  const optionsValue = openOptions.reduce((acc, opt) => {
    return acc + opt.contractsCount * 100 * opt.currentPremium;
  }, 0);

  // 2. Forex unrealized P&L
  const forexPnL = openForex.reduce((acc, pos) => {
    return acc + pos.pnl;
  }, 0);

  // 3. Net Asset Value
  const netAssetValue = portfolio.cash + portfolio.marginLocked + optionsValue + forexPnL;
  const totalPnL = netAssetValue - portfolio.initialCash;
  const pnlPct = (totalPnL / portfolio.initialCash) * 100;

  // 4. Track stats
  const totalTrades = tradeLogs.length;
  const winningTrades = tradeLogs.filter((log) => log.pnl > 0).length;
  const winRate = totalTrades > 0 ? (winningTrades / totalTrades) * 100 : 0;

  const formatUSD = (num: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(num);
  };

  return (
    <div id="metric-dashboard" class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
      {/* Net Asset Value (NAV) */}
      <div id="card-nav" class="bg-slate-900 border border-slate-800 p-4 rounded-lg flex items-center justify-between shadow-md">
        <div>
          <span class="text-xs text-slate-400 font-medium uppercase tracking-wider block mb-1">Net Asset Value (NAV)</span>
          <span class="text-2xl font-mono font-semibold text-slate-100">{formatUSD(netAssetValue)}</span>
          <div class="flex items-center gap-1 mt-1 text-xs">
            {totalPnL >= 0 ? (
              <span class="text-emerald-500 font-medium flex items-center gap-0.5">
                <TrendingUp size={12} />
                +{formatUSD(totalPnL)} (+{pnlPct.toFixed(2)}%)
              </span>
            ) : (
              <span class="text-rose-500 font-medium flex items-center gap-0.5">
                <TrendingDown size={12} />
                {formatUSD(totalPnL)} ({pnlPct.toFixed(2)}%)
              </span>
            )}
            <span class="text-slate-500 ml-1">all-time</span>
          </div>
        </div>
        <div class="bg-emerald-500/10 p-3 rounded-full text-emerald-500">
          <Wallet size={20} />
        </div>
      </div>

      {/* Available Cash & Margin Locked */}
      <div id="card-capital" class="bg-slate-900 border border-slate-800 p-4 rounded-lg flex items-center justify-between shadow-md">
        <div>
          <span class="text-xs text-slate-400 font-medium uppercase tracking-wider block mb-1">Available Capital</span>
          <span class="text-2xl font-mono font-semibold text-slate-100">{formatUSD(portfolio.cash)}</span>
          <div class="mt-1 text-xs text-slate-400 flex items-center gap-1.5">
            <span class="font-medium text-slate-500">Locked Base Margin:</span>
            <span class="font-mono text-amber-500">{formatUSD(portfolio.marginLocked)}</span>
          </div>
        </div>
        <div class="bg-sky-500/10 p-3 rounded-full text-sky-400">
          <DollarSign size={20} />
        </div>
      </div>

      {/* Exposure / Positions Count */}
      <div id="card-exposure" class="bg-slate-900 border border-slate-800 p-4 rounded-lg flex items-center justify-between shadow-md">
        <div>
          <span class="text-xs text-slate-400 font-medium uppercase tracking-wider block mb-1">Risk Exposure</span>
          <span class="text-2xl font-mono font-semibold text-slate-100">
            {openOptions.length + openForex.length} <span class="text-sm font-sans font-normal text-slate-500">Active</span>
          </span>
          <div class="mt-1 text-xs text-slate-400 flex items-center gap-2">
            <span class="text-purple-400 font-medium">{openOptions.length} Options</span>
            <span class="text-slate-600">|</span>
            <span class="text-amber-400 font-medium">{openForex.length} Forex</span>
          </div>
        </div>
        <div class="bg-purple-500/10 p-3 rounded-full text-purple-400">
          <ShieldAlert size={20} />
        </div>
      </div>

      {/* Win Rate & Performance statistics */}
      <div id="card-rate" class="bg-slate-900 border border-slate-800 p-4 rounded-lg flex items-center justify-between shadow-md">
        <div>
          <span class="text-xs text-slate-400 font-medium uppercase tracking-wider block mb-1">Simulated Edge</span>
          <span class="text-2xl font-mono font-semibold text-slate-100">
            {winRate.toFixed(1)}% <span class="text-xs font-sans font-normal text-slate-400">Win Rate</span>
          </span>
          <div class="mt-1 text-xs text-slate-500 flex items-center gap-1.5">
            <span>Closed Trades:</span>
            <span class="font-mono text-slate-300 font-medium">{totalTrades}</span>
          </div>
        </div>
        <div class="bg-amber-500/10 p-3 rounded-full text-amber-500">
          <Award size={20} />
        </div>
      </div>
    </div>
  );
}
