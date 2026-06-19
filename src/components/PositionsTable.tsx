/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { OptionContract, ForexPosition, TradeLog } from '../types';
import { ShieldX, Clock, Ban, ListFilter, Trash2, CheckCircle } from 'lucide-react';

interface PositionsTableProps {
  openOptions: OptionContract[];
  openForex: ForexPosition[];
  tradeLogs: TradeLog[];
  onCloseOption: (id: string) => void;
  onCloseForex: (id: string) => void;
  onWipeHistory: () => void;
}

export default function PositionsTable({
  openOptions,
  openForex,
  tradeLogs,
  onCloseOption,
  onCloseForex,
  onWipeHistory,
}: PositionsTableProps) {
  const [activeTab, setActiveTab] = useState<'options' | 'forex' | 'history'>('options');

  const formatUSD = (num: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(num);
  };

  const getPnlClass = (val: number) => {
    return val >= 0 ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold';
  };

  return (
    <div id="trading-positions-panel" className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col h-full gap-4">
      {/* Tab Selectors */}
      <div className="flex justify-between items-center pb-2 border-b border-slate-800">
        <div className="flex gap-2.5">
          <button
            onClick={() => setActiveTab('options')}
            className={`text-xs uppercase font-bold tracking-wider px-3.5 py-1.5 rounded-md transition-colors ${
              activeTab === 'options'
                ? 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Options ({openOptions.length})
          </button>
          <button
            onClick={() => setActiveTab('forex')}
            className={`text-xs uppercase font-bold tracking-wider px-3.5 py-1.5 rounded-md transition-colors ${
              activeTab === 'forex'
                ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Forex ({openForex.length})
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`text-xs uppercase font-bold tracking-wider px-3.5 py-1.5 rounded-md transition-colors ${
              activeTab === 'history'
                ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Trade Logs ({tradeLogs.length})
          </button>
        </div>

        {activeTab === 'history' && tradeLogs.length > 0 && (
          <button
            onClick={onWipeHistory}
            className="flex items-center gap-1 text-[10px] uppercase font-semibold text-slate-500 hover:text-rose-400 font-sans transition-colors"
          >
            <Trash2 size={12} /> Clear Logs
          </button>
        )}
      </div>

      {/* Tables based on tabs */}
      <div className="flex-1 overflow-x-auto min-h-[160px]">
        {activeTab === 'options' && (
          <table className="w-full text-left text-xs text-slate-400 font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-500">
                <th className="py-2">Asset / Type</th>
                <th className="py-2">Strike</th>
                <th className="py-2 text-center">Expires</th>
                <th className="py-2 text-right">Avg Cost</th>
                <th className="py-2 text-right">Market Price</th>
                <th className="py-2 text-right">Unrealized P&L</th>
                <th className="py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {openOptions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-600 font-sans">
                    No active options contracts. Select premiums in the Options Board to buy call/put options.
                  </td>
                </tr>
              ) : (
                openOptions.map((opt) => (
                  <tr key={opt.id} className="border-b border-slate-900/60 hover:bg-slate-800/10">
                    <td className="py-3">
                      <div className="flex items-center gap-1.5 text-slate-200 font-bold">
                        <span>{opt.assetId}</span>
                        <span className={`text-[9px] px-1 py-0.1 rounded font-normal ${
                          opt.type === 'CALL' ? 'bg-purple-950/60 text-purple-400' : 'bg-rose-950/60 text-rose-450'
                        }`}>
                          {opt.contractsCount}x {opt.type}
                        </span>
                      </div>
                      <span className="text-[10px] text-slate-500">Bought at {opt.openTime}</span>
                    </td>
                    <td className="py-3 text-slate-300 font-semibold">${opt.strike.toFixed(2)}</td>
                    <td className="py-3 text-center text-slate-400">
                      <span className="flex items-center justify-center gap-1">
                        <Clock size={11} className="text-amber-500" />
                        {opt.expirationDaysRemaining.toFixed(1)} Days
                      </span>
                    </td>
                    <td className="py-3 text-right text-slate-300">${opt.purchasePremium.toFixed(2)}</td>
                    <td className="py-3 text-right text-emerald-400 font-semibold">${opt.currentPremium.toFixed(2)}</td>
                    <td className={`py-3 text-right ${getPnlClass(opt.pnl)}`}>
                      {formatUSD(opt.pnl)}
                    </td>
                    <td className="py-3 text-center">
                      <button
                        onClick={() => onCloseOption(opt.id)}
                        className="bg-slate-950 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 text-[10px] px-2.5 py-1 border border-slate-800 hover:border-rose-900/60 rounded font-sans transition-colors cursor-pointer"
                      >
                        Sell Out
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}

        {activeTab === 'forex' && (
          <table className="w-full text-left text-xs text-slate-400 font-mono border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-500">
                <th className="py-2">Asset / Lev</th>
                <th className="py-2 text-right">Entry Price</th>
                <th className="py-2 text-right">Current Index</th>
                <th className="py-2 text-right">Margin Collateral</th>
                <th className="py-2 text-center text-rose-500">Liquidation</th>
                <th className="py-2 text-right">Unrealized P&L</th>
                <th className="py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {openForex.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-600 font-sans">
                    No active forex positions. Select currency pairs to open margined positions.
                  </td>
                </tr>
              ) : (
                openForex.map((pos) => {
                  const formatUnits = pos.assetId === 'USDJPY' ? 4 : 4;
                  return (
                    <tr key={pos.id} className="border-b border-slate-900/60 hover:bg-slate-800/10">
                      <td className="py-3">
                        <div className="flex items-center gap-1.5 text-slate-200 font-bold">
                          <span>{pos.assetId}</span>
                          <span className={`text-[9px] px-1 py-0.1 rounded font-normal ${
                            pos.type === 'LONG' ? 'bg-emerald-950/60 text-emerald-400' : 'bg-rose-950/60 text-rose-450'
                          }`}>
                            {pos.leverage}x {pos.type}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-500">Units: {pos.sizeUnits.toFixed(0)}</span>
                      </td>
                      <td className="py-3 text-right text-slate-300">{pos.entryPrice.toFixed(formatUnits)}</td>
                      <td className="py-3 text-right text-slate-300">{pos.currentPrice.toFixed(formatUnits)}</td>
                      <td className="py-3 text-right text-slate-300">${pos.margin.toFixed(0)}</td>
                      <td className="py-3 text-center text-rose-505 font-bold text-rose-500/80">
                        {pos.liquidationPrice.toFixed(formatUnits)}
                      </td>
                      <td className={`py-3 text-right ${getPnlClass(pos.pnl)}`}>
                        {formatUSD(pos.pnl)}
                      </td>
                      <td className="py-3 text-center">
                        <button
                          onClick={() => onCloseForex(pos.id)}
                          className="bg-slate-950 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 text-[10px] px-2.5 py-1 border border-slate-800 hover:border-rose-900/60 rounded font-sans transition-colors cursor-pointer"
                        >
                          Manual Close
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}

        {activeTab === 'history' && (
          <div className="max-h-[220px] overflow-y-auto space-y-2 mt-1">
            {tradeLogs.length === 0 ? (
              <div className="py-8 text-center text-slate-600 font-sans">
                Timeline is completely empty. Close contracts or hit leverage limits to record logs.
              </div>
            ) : (
              tradeLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-950/40 border border-slate-950 p-2.5 rounded flex items-center justify-between text-xs font-mono"
                >
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[10px] text-slate-500">{log.timestamp}</span>
                    <span className="text-slate-300 font-semibold">{log.details}</span>
                  </div>
                  <div className="text-right">
                    <span className={`block font-bold ${
                      log.pnl > 0 ? 'text-emerald-500' : log.pnl < 0 ? 'text-rose-500' : 'text-slate-400'
                    }`}>
                      {log.pnl > 0 ? '+' : ''}
                      {formatUSD(log.pnl)}
                    </span>
                    <span className="text-[8px] uppercase tracking-wider text-slate-600 font-sans">Realized Cash</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
