/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Asset, Greeks } from '../types';
import { calculateBlackScholes } from '../utils/blackScholes';
import { ShoppingCart, ChevronsUpDown, Info, HelpCircle } from 'lucide-react';

interface OptionChainProps {
  asset: Asset;
  portfolioCash: number;
  onTradeOption: (
    type: 'CALL' | 'PUT',
    strike: number,
    premium: number,
    contracts: number,
    greeks: Greeks,
    expirationDays: number
  ) => void;
}

export default function OptionChain({ asset, portfolioCash, onTradeOption }: OptionChainProps) {
  const [expirationDays, setExpirationDays] = useState<number>(7); // 7, 14, 30 days
  const [selectedStrike, setSelectedStrike] = useState<number | null>(null);
  const [selectedOptionType, setSelectedOptionType] = useState<'CALL' | 'PUT' | null>(null);
  const [contractsCount, setContractsCount] = useState<number>(1);
  const [showGreeksHover, setShowGreeksHover] = useState<boolean>(false);

  const spot = asset.currentPrice;

  // Generate Strike Prices dynamic intervals based on current spot price
  const strikeInterval = useMemo(() => {
    if (asset.type === 'forex') {
      if (spot > 100) return 1.0; // USD/JPY spacing
      return 0.0050; // EUR/USD or GBP/USD strike interval
    }
    if (spot > 300) return 5.0;  // SPY, NVDA strike spacing
    if (spot > 100) return 2.5;  // AAPL strike spacing
    return 1.0;                  // general equities spacing
  }, [asset, spot]);

  const strikeRows = useMemo(() => {
    const centerStrike = Math.round(spot / strikeInterval) * strikeInterval;
    const strikes: number[] = [];
    const radius = 5; // Generate 5 strikes above and 5 strikes below center

    for (let i = -radius; i <= radius; i++) {
      const strike = centerStrike + i * strikeInterval;
      if (strike > 0) {
        strikes.push(Number(strike.toFixed(asset.type === 'forex' ? 4 : 2)));
      }
    }
    return strikes;
  }, [spot, strikeInterval, asset]);

  // Compute full table matrix via Black-Scholes equations for each strike row
  const matrix = useMemo(() => {
    return strikeRows.map((strike) => {
      // Annual risk-free rate and historical IV
      const r = asset.riskFreeRate;
      const v = asset.iv;

      const callBS = calculateBlackScholes(spot, strike, expirationDays, v, r, 'CALL');
      const putBS = calculateBlackScholes(spot, strike, expirationDays, v, r, 'PUT');

      return {
        strike,
        call: {
          premium: callBS.price,
          greeks: callBS.greeks,
          bid: Number((callBS.price * 0.98).toFixed(asset.type === 'forex' ? 4 : 2)),
          ask: Number((callBS.price * 1.02).toFixed(asset.type === 'forex' ? 4 : 2)),
          openInterest: Math.floor(Math.random() * 800) + 50,
        },
        put: {
          premium: putBS.price,
          greeks: putBS.greeks,
          bid: Number((putBS.price * 0.98).toFixed(asset.type === 'forex' ? 4 : 2)),
          ask: Number((putBS.price * 1.02).toFixed(asset.type === 'forex' ? 4 : 2)),
          openInterest: Math.floor(Math.random() * 800) + 50,
        },
      };
    });
  }, [strikeRows, spot, expirationDays, asset]);

  // Active pricing details based on user selection in order form
  const orderDetails = useMemo(() => {
    if (selectedStrike === null || selectedOptionType === null) return null;
    const row = matrix.find((r) => r.strike === selectedStrike);
    if (!row) return null;

    const data = selectedOptionType === 'CALL' ? row.call : row.put;
    const totalPremium = data.premium;
    const legMultiplier = 100; // 1 standard option contract = 100 shares representation
    const totalCost = totalPremium * legMultiplier * contractsCount;

    return {
      strike: selectedStrike,
      type: selectedOptionType,
      premium: totalPremium,
      greeks: data.greeks,
      totalCost,
      isAffordable: portfolioCash >= totalCost,
    };
  }, [selectedStrike, selectedOptionType, matrix, contractsCount, portfolioCash]);

  const handleSelectOptionItem = (strike: number, type: 'CALL' | 'PUT') => {
    setSelectedStrike(strike);
    setSelectedOptionType(type);
    setContractsCount(1);
  };

  const handleExecuteTrade = () => {
    if (!orderDetails) return;
    onTradeOption(
      orderDetails.type,
      orderDetails.strike,
      orderDetails.premium,
      contractsCount,
      orderDetails.greeks,
      expirationDays
    );
    // Reset selection after trade
    setSelectedStrike(null);
    setSelectedOptionType(null);
  };

  const formatPrice = (num: number) => {
    return asset.type === 'forex' ? num.toFixed(4) : `$${num.toFixed(2)}`;
  };

  return (
    <div id="option-chain" className="bg-slate-900 border border-slate-800 rounded-lg p-4 flex flex-col h-full gap-4">
      {/* Expiry Selector and title */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-100 flex items-center gap-1.5">
            Options Board (BS-Greeks)
          </h3>
          <span className="text-[11px] text-slate-400">
            Current Spot: <span className="font-mono font-bold text-slate-300">{formatPrice(spot)}</span>
            {asset.type === 'forex' && ' (Forex option pricing models)'}
          </span>
        </div>

        {/* Expiry Terms */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">Expiration:</span>
          <select
            value={expirationDays}
            onChange={(e) => {
              setExpirationDays(Number(e.target.value));
              setSelectedStrike(null); // Clear active selections when expiry shifts
            }}
            className="bg-slate-950 border border-slate-800 text-slate-300 rounded font-mono text-xs px-2.5 py-1 focus:outline-none focus:border-emerald-500"
          >
            <option value="3">3 Days (Weekly)</option>
            <option value="7">7 Days (Weekly)</option>
            <option value="15">15 Days (Bi-weekly)</option>
            <option value="30">30 Days (Monthly)</option>
          </select>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="flex-1 overflow-x-auto min-h-[200px]">
        <table className="w-full text-left text-xs text-slate-400 font-mono border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-slate-500 uppercase text-[10px] tracking-wider text-center">
              <th className="py-2 px-1 text-purple-400 bg-purple-950/10" colSpan={4}>Calls (Left)</th>
              <th className="py-2 px-1 bg-slate-950 text-slate-100 border-x border-slate-800">STRIKE</th>
              <th className="py-2 px-1 text-rose-400 bg-rose-950/10" colSpan={4}>Puts (Right)</th>
            </tr>
            <tr className="border-b border-slate-900 text-[9px] text-slate-500 text-center">
              {/* Call Columns */}
              <th className="py-1 px-1">OI</th>
              <th className="py-1 px-1 text-emerald-500">Bid (Call)</th>
              <th className="py-1 px-1 text-slate-400">Delta</th>
              <th className="py-1 px-1 text-slate-400">Theta</th>
              {/* Strike Column */}
              <th className="py-1 px-2 border-x border-slate-800 text-slate-300 bg-slate-950 text-center font-bold">K</th>
              {/* Put Columns */}
              <th className="py-1 px-1 text-slate-400">Theta</th>
              <th className="py-1 px-1 text-slate-400">Delta</th>
              <th className="py-1 px-1 text-emerald-500">Bid (Put)</th>
              <th className="py-1 px-1">OI</th>
            </tr>
          </thead>
          <tbody>
            {matrix.map((row) => {
              const isCallSelected = selectedStrike === row.strike && selectedOptionType === 'CALL';
              const isPutSelected = selectedStrike === row.strike && selectedOptionType === 'PUT';

              const callDecimals = asset.type === 'forex' ? 4 : 2;

              return (
                <tr
                  key={`strike-${row.strike}`}
                  className="border-b border-slate-900/60 hover:bg-slate-800/20 text-center items-center transition-colors"
                >
                  {/* Call Columns */}
                  <td className="py-2 px-1 text-slate-600 text-[10px]">{row.call.openInterest}</td>
                  <td
                    onClick={() => handleSelectOptionItem(row.strike, 'CALL')}
                    className={`py-2 px-1 font-semibold cursor-pointer transition-colors ${
                      isCallSelected
                        ? 'bg-purple-500/20 text-purple-400 rounded-l'
                        : 'text-purple-300 hover:bg-purple-950/30'
                    }`}
                  >
                    {row.call.bid.toFixed(callDecimals)}
                  </td>
                  <td className="py-2 px-1 text-slate-400">{row.call.greeks.delta.toFixed(3)}</td>
                  <td className="py-2 px-1 text-slate-500">{row.call.greeks.theta.toFixed(3)}</td>

                  {/* center Strike */}
                  <td className="py-2 px-2 border-x border-slate-800 bg-slate-950 text-slate-300 font-bold whitespace-nowrap text-center">
                    {formatPrice(row.strike)}
                  </td>

                  {/* Put Columns */}
                  <td className="py-2 px-1 text-slate-500">{row.put.greeks.theta.toFixed(3)}</td>
                  <td className="py-2 px-1 text-slate-400">{row.put.greeks.delta.toFixed(3)}</td>
                  <td
                    onClick={() => handleSelectOptionItem(row.strike, 'PUT')}
                    className={`py-2 px-1 font-semibold cursor-pointer transition-colors ${
                      isPutSelected
                        ? 'bg-rose-500/20 text-rose-400 rounded-r'
                        : 'text-rose-300 hover:bg-rose-950/30'
                    }`}
                  >
                    {row.put.bid.toFixed(callDecimals)}
                  </td>
                  <td className="py-2 px-1 text-slate-600 text-[10px]">{row.put.openInterest}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Option Buy Ticket Panel (Condition Render on Selection) */}
      {orderDetails && (
        <div id="option-trade-ticket" className="bg-slate-950 border border-slate-800 rounded-lg p-3 animate-fade-in flex flex-col gap-3">
          <div className="flex justify-between items-center bg-slate-900/60 p-2 rounded">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Option Leg Select</span>
              <span className="font-sans font-bold text-slate-100 flex items-center gap-1.5">
                {asset.id} {expirationDays}d {formatPrice(orderDetails.strike)} {orderDetails.type}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Single Premium</span>
              <span className="font-mono font-bold text-emerald-400">{formatPrice(orderDetails.premium)}</span>
            </div>
          </div>

          {/* Greeks breakdown panel */}
          <div className="grid grid-cols-4 gap-2 text-center py-2 border-y border-slate-900 text-[10px]">
            <div>
              <span className="text-slate-500 block">Delta (Δ)</span>
              <span className="font-mono text-slate-300 font-medium">{orderDetails.greeks.delta}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Gamma (Γ)</span>
              <span className="font-mono text-slate-300 font-medium">{orderDetails.greeks.gamma}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Theta (Θ)</span>
              <span className="font-mono text-amber-500 font-medium">{orderDetails.greeks.theta}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Vega (ν)</span>
              <span className="font-mono text-slate-300 font-medium">{orderDetails.greeks.vega}</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 mt-1">
            <div className="flex items-center gap-2 flex-1">
              <span className="text-xs text-slate-400 whitespace-nowrap">Contracts (x100 Shares):</span>
              <input
                type="number"
                min={1}
                max={50}
                value={contractsCount}
                onChange={(e) => setContractsCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-16 bg-slate-900 border border-slate-800 text-slate-200 text-xs font-mono py-1 px-1.5 rounded text-center focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="text-right">
              <span className="text-[10px] text-slate-500 block">Total Est. Cost</span>
              <span className="text-sm font-mono font-bold text-slate-200">
                {asset.type === 'forex'
                  ? orderDetails.totalCost.toFixed(4)
                  : `$${orderDetails.totalCost.toFixed(2)}`}
              </span>
            </div>
          </div>

          <div className="flex gap-2.5 mt-2">
            <button
              onClick={() => {
                setSelectedStrike(null);
                setSelectedOptionType(null);
              }}
              className="flex-1 bg-slate-900 border border-slate-800 py-2 rounded text-slate-400 font-sans font-medium text-xs hover:bg-slate-800/80 hover:text-slate-200 transition-colors"
            >
              Cancel Order
            </button>
            <button
              disabled={!orderDetails.isAffordable}
              onClick={handleExecuteTrade}
              className={`flex-1 flex justify-center items-center gap-1.5 py-2 rounded font-sans font-bold text-xs shadow-md transition-all ${
                orderDetails.isAffordable
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                  : 'bg-rose-950/40 text-rose-500 border border-rose-950/60 cursor-not-allowed'
              }`}
            >
              <ShoppingCart size={13} />
              {orderDetails.isAffordable ? 'Execute Order' : 'Insufficient Buying Cash'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
