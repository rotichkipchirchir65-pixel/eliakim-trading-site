/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Asset } from '../types';
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

interface WatchlistProps {
  assets: Asset[];
  selectedAssetId: string;
  onSelectAsset: (id: string) => void;
}

export default function Watchlist({ assets, selectedAssetId, onSelectAsset }: WatchlistProps) {
  const stocks = assets.filter((a) => a.type === 'equity');
  const forex = assets.filter((a) => a.type === 'forex');

  const renderAssetRow = (asset: Asset) => {
    const isSelected = asset.id === selectedAssetId;
    const isUp = asset.changePercent >= 0;

    return (
      <div
        id={`watchlist-row-${asset.id}`}
        key={asset.id}
        onClick={() => onSelectAsset(asset.id)}
        className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all duration-150 mb-2 border ${
          isSelected
            ? 'bg-emerald-500/10 border-emerald-500/40 text-slate-100'
            : 'bg-slate-900/60 border-slate-800/80 hover:bg-slate-800/50 hover:border-slate-700/60 text-slate-300'
        }`}
      >
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-bold text-sm tracking-wider">{asset.id}</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded font-mono ${
              asset.type === 'equity' ? 'bg-purple-950/50 text-purple-400' : 'bg-amber-950/50 text-amber-400'
            }`}>
              {asset.type === 'equity' ? 'EQ' : 'FX'}
            </span>
          </div>
          <span className="text-xs text-slate-500 truncate max-w-[130px]">{asset.name}</span>
        </div>

        <div className="text-right flex flex-col justify-end items-end">
          <span className="font-mono font-semibold text-sm">
            {asset.type === 'forex'
              ? asset.currentPrice.toFixed(4)
              : `$${asset.currentPrice.toFixed(2)}`}
          </span>
          <span className={`flex items-center gap-0.5 text-xs font-medium ${
            isUp ? 'text-emerald-500' : 'text-rose-500'
          }`}>
            {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {isUp ? '+' : ''}{asset.changePercent.toFixed(2)}%
          </span>
        </div>
      </div>
    );
  };

  return (
    <div id="market-watchlist" className="bg-slate-900 border border-slate-800 rounded-lg p-4 h-full flex flex-col">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
        <DollarSign size={16} className="text-emerald-500" />
        Market Watchlist
      </h3>

      <div className="flex-1 overflow-y-auto pr-1 space-y-4 max-h-[480px]">
        {/* Equities Section */}
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-600 block mb-2 px-1">
            Stocks & Indices
          </span>
          {stocks.map(renderAssetRow)}
        </div>

        {/* Forex Section */}
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-slate-600 block mb-2 px-1">
            Currencies (Forex)
          </span>
          {forex.map(renderAssetRow)}
        </div>
      </div>
    </div>
  );
}
