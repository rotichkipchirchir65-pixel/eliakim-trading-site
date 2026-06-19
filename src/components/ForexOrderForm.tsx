/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Asset, ForexPosition } from '../types';
import { ShieldCheck, Percent, HelpCircle, ArrowRightLeft, TrendingUp, TrendingDown } from 'lucide-react';

interface ForexOrderFormProps {
  asset: Asset;
  portfolioCash: number;
  onOpenForexTrade: (
    type: 'LONG' | 'SHORT',
    entryPrice: number,
    leverage: number,
    margin: number,
    takeProfit?: number,
    stopLoss?: number
  ) => void;
}

export default function ForexOrderForm({
  asset,
  portfolioCash,
  onOpenForexTrade,
}: ForexOrderFormProps) {
  const [tradeType, setTradeType] = useState<'LONG' | 'SHORT'>('LONG');
  const [margin, setMargin] = useState<number>(1000); // dollars allocated in collateral
  const [leverage, setLeverage] = useState<number>(50); // slider bounds 10x - 100x

  // Offsets for Stop Loss and Take profit (measured in ticks/percentage)
  const [tpOffset, setTpOffset] = useState<string>('2.0'); // 2% above/below
  const [slOffset, setSlOffset] = useState<string>('1.0'); // 1% above/below

  const entryPrice = asset.currentPrice;

  // Sizing calculations
  const totalVolumeExposure = margin * leverage;
  const sizeUnits = totalVolumeExposure / entryPrice;

  // Liquidation trigger pricing based on margin limits
  const liquidationPrice = useMemo(() => {
    if (tradeType === 'LONG') {
      return entryPrice * (1 - 0.95 / leverage); // 95% margin depletion liquidation limit
    } else {
      return entryPrice * (1 + 0.95 / leverage);
    }
  }, [entryPrice, leverage, tradeType]);

  // Projected take profit and stop loss prices
  const projectedTP = useMemo(() => {
    const rawVal = parseFloat(tpOffset);
    if (isNaN(rawVal) || rawVal === 0) return undefined;
    const factor = rawVal / 100;
    return tradeType === 'LONG' ? entryPrice * (1 + factor) : entryPrice * (1 - factor);
  }, [entryPrice, tpOffset, tradeType]);

  const projectedSL = useMemo(() => {
    const rawVal = parseFloat(slOffset);
    if (isNaN(rawVal) || rawVal === 0) return undefined;
    const factor = rawVal / 100;
    return tradeType === 'LONG' ? entryPrice * (1 - factor) : entryPrice * (1 + factor);
  }, [entryPrice, slOffset, tradeType]);

  const hasLiquidity = portfolioCash >= margin;

  const handleExecuteTrade = () => {
    if (!hasLiquidity || margin <= 0) return;
    onOpenForexTrade(
      tradeType,
      entryPrice,
      leverage,
      margin,
      projectedTP,
      projectedSL
    );
  };

  const formatRawValue = (val: number, decimals: number = 4) => {
    return val.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  return (
    <div id="forex-order-panel" className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col h-full justify-between">
      <div>
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-100 flex items-center gap-1.5 pb-2 border-b border-slate-800 mb-3">
          <ArrowRightLeft size={16} className="text-amber-500" />
          Forex Margin Desk
        </h3>

        {/* Direction Tabs */}
        <div className="grid grid-cols-2 gap-2 mb-4 bg-slate-950 p-1.5 rounded-lg border border-slate-800/60">
          <button
            onClick={() => setTradeType('LONG')}
            className={`py-1.5 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              tradeType === 'LONG'
                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <TrendingUp size={14} />
            BUY / LONG
          </button>
          <button
            onClick={() => setTradeType('SHORT')}
            className={`py-1.5 rounded text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              tradeType === 'SHORT'
                ? 'bg-rose-500/10 text-rose-450 border border-rose-500/30 shadow-sm'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            <TrendingDown size={14} />
            SELL / SHORT
          </button>
        </div>

        {/* Margin Amount Input */}
        <div className="space-y-1.5 mb-3.5">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-medium">Position Margin Collateral (USD)</span>
            <span className="text-[10px] text-slate-500 font-mono">Max: ${formatRawValue(portfolioCash, 2)}</span>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={100}
              max={Math.min(portfolioCash, 25000)}
              step={100}
              value={margin}
              onChange={(e) => setMargin(Math.max(10, parseInt(e.target.value) || 0))}
              className="flex-1 bg-slate-950 border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-100 font-mono focus:outline-none focus:border-amber-500"
            />
            <div className="flex gap-1">
              {[500, 1000, 5000].map((amt) => (
                <button
                  key={`quick-margin-${amt}`}
                  onClick={() => setMargin(Math.min(portfolioCash, amt))}
                  className="bg-slate-950 hover:bg-slate-800 text-[10px] text-slate-400 border border-slate-800/80 px-2 rounded hover:text-slate-200 transition-colors"
                >
                  ${amt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Leverage Slider */}
        <div className="space-y-2 mb-4">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400 font-medium">Margined Leverage Factor</span>
            <span className="font-mono text-amber-400 font-bold bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.2 rounded">
              {leverage}x
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={100}
            step={5}
            value={leverage}
            onChange={(e) => setLeverage(parseInt(e.target.value))}
            className="w-full accent-amber-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none"
          />
          <div className="flex justify-between text-[9px] text-slate-500 font-mono">
            <span>10x (Min)</span>
            <span>50x (Standard)</span>
            <span>100x (Extreme)</span>
          </div>
        </div>

        {/* TP and SL setups */}
        <div className="grid grid-cols-2 gap-4 mb-4 pt-3 border-t border-slate-800/60 text-xs">
          <div>
            <span className="text-slate-400 block mb-1">Take Profit Offset (%)</span>
            <input
              type="number"
              min={0}
              max={20}
              step={0.1}
              value={tpOffset}
              onChange={(e) => setTpOffset(e.target.value)}
              placeholder="Disable"
              className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
            />
            {projectedTP && (
              <span className="text-[10px] text-slate-500 mt-1 font-mono block">
                Price: {formatRawValue(projectedTP)}
              </span>
            )}
          </div>
          <div>
            <span className="text-slate-400 block mb-1">Stop Loss Offset (%)</span>
            <input
              type="number"
              min={0}
              max={15}
              step={0.1}
              value={slOffset}
              onChange={(e) => setSlOffset(e.target.value)}
              placeholder="Disable"
              className="w-full bg-slate-950 border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 font-mono focus:outline-none focus:border-rose-500"
            />
            {projectedSL && (
              <span className="text-[10px] text-slate-500 mt-1 font-mono block">
                Price: {formatRawValue(projectedSL)}
              </span>
            )}
          </div>
        </div>

        {/* Trade diagnostics breakdown */}
        <div id="forex-trade-receipt" className="bg-slate-950 border border-slate-850/80 p-3 rounded-lg text-[10px] font-mono space-y-2 text-slate-400">
          <div className="flex justify-between">
            <span>Market Entry Index:</span>
            <span className="text-slate-200 font-bold">{formatRawValue(entryPrice)}</span>
          </div>
          <div className="flex justify-between">
            <span>Total Units Size:</span>
            <span className="text-slate-200 font-bold">{formatRawValue(sizeUnits, 2)} Base Units</span>
          </div>
          <div className="flex justify-between text-amber-500">
            <span>Margined Buying Exposure:</span>
            <span className="font-bold">${formatRawValue(totalVolumeExposure, 2)}</span>
          </div>
          <div className="flex justify-between text-rose-500 border-t border-slate-900 pt-1.5 mt-1.5">
            <span>Estimated Liquidation:</span>
            <span className="font-bold">{formatRawValue(liquidationPrice)}</span>
          </div>
        </div>
      </div>

      <button
        onClick={handleExecuteTrade}
        disabled={!hasLiquidity || margin < 100}
        className={`w-full mt-4 py-2.5 rounded font-sans font-bold text-xs uppercase shadow-md flex items-center justify-center gap-1.5 transition-all ${
          !hasLiquidity
            ? 'bg-rose-950/20 text-rose-500 border border-rose-950/40 cursor-not-allowed'
            : tradeType === 'LONG'
            ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
            : 'bg-rose-600 hover:bg-rose-500 text-white cursor-pointer'
        }`}
      >
        <ShieldCheck size={14} />
        {!hasLiquidity ? `Insufficient Buying Balance` : `Open Leveraged Position (${tradeType})`}
      </button>
    </div>
  );
}
