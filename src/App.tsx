/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Asset, OptionContract, ForexPosition, TradeLog, Portfolio } from './types';
import { getInitializedAssets } from './data/assets';
import { calculateBlackScholes } from './utils/blackScholes';

import MetricCards from './components/MetricCards';
import Watchlist from './components/Watchlist';
import CandlestickChart from './components/CandlestickChart';
import OptionChain from './components/OptionChain';
import ForexOrderForm from './components/ForexOrderForm';
import PayoffChart from './components/PayoffChart';
import PositionsTable from './components/PositionsTable';

import { Activity, ShieldAlert, Award, Compass, RefreshCw, Layers } from 'lucide-react';

export default function App() {
  // --- 1. State Declarations ---
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('SPY');

  // Paper wallet portfolio state
  const [portfolio, setPortfolio] = useState<Portfolio>({
    cash: 100000.00,
    initialCash: 100000.00,
    marginLocked: 0.00,
  });

  const [openOptions, setOpenOptions] = useState<OptionContract[]>([]);
  const [openForex, setOpenForex] = useState<ForexPosition[]>([]);
  const [tradeLogs, setTradeLogs] = useState<TradeLog[]>([]);

  const [utcClock, setUtcClock] = useState<string>('');

  // --- 2. Initial Setup & Hydration ---
  useEffect(() => {
    // Check localStorage for previous session states
    const savedPortfolio = localStorage.getItem('trader_portfolio_v2');
    const savedOptions = localStorage.getItem('trader_options_v2');
    const savedForex = localStorage.getItem('trader_forex_v2');
    const savedLogs = localStorage.getItem('trader_logs_v2');

    if (savedPortfolio) setPortfolio(JSON.parse(savedPortfolio));
    if (savedOptions) setOpenOptions(JSON.parse(savedOptions));
    if (savedForex) setOpenForex(JSON.parse(savedForex));
    if (savedLogs) setTradeLogs(JSON.parse(savedLogs));

    // Bootstrap initialized asset candles
    setAssets(getInitializedAssets());

    // Sync active clock
    const updateTime = () => {
      const now = new Date();
      setUtcClock(now.toISOString().replace('T', ' ').substring(0, 19) + ' UTC');
    };
    updateTime();
    const clockTimer = setInterval(updateTime, 1000);

    return () => clearInterval(clockTimer);
  }, []);

  // Sync state shifts to localStorage to maintain durable cloud-like persistence locally
  useEffect(() => {
    if (assets.length > 0) {
      localStorage.setItem('trader_portfolio_v2', JSON.stringify(portfolio));
      localStorage.setItem('trader_options_v2', JSON.stringify(openOptions));
      localStorage.setItem('trader_forex_v2', JSON.stringify(openForex));
      localStorage.setItem('trader_logs_v2', JSON.stringify(tradeLogs));
    }
  }, [portfolio, openOptions, openForex, tradeLogs, assets]);

  // Active Asset lookup helper
  const activeAsset = useMemo(() => {
    return assets.find((a) => a.id === selectedAssetId) || assets[0];
  }, [assets, selectedAssetId]);

  // --- 3. High-Frequency Feed Ticker & Trades Valuation Motor ---
  useEffect(() => {
    if (assets.length === 0) return;

    // Simulate 1.5 seconds high-frequency pricing tick
    const feedInterval = setInterval(() => {
      // 1. Process new walkthrough underlying prices
      setAssets((prevAssets) => {
        const assetsMap: Record<string, number> = {};

        const updatedAssets = prevAssets.map((asset) => {
          const iv = asset.iv;
          const isFx = asset.type === 'forex';
          const volFactor = isFx ? iv / 60.0 : iv / 25.0;

          const lastPrice = asset.currentPrice;
          // Apply standard random walk drift
          const shift = lastPrice * (Math.random() - 0.492) * volFactor;
          const nextPrice = Math.max(isFx ? 0.0001 : 0.5, lastPrice + shift);

          const rawHistory = [...asset.history];
          const timeLabel = new Date();
          const minutes = timeLabel.getMinutes();
          const minString = minutes < 10 ? `0${minutes}` : `${minutes}`;
          const labelStr = `${timeLabel.getHours()}:${minString}`;

          rawHistory.push({
            timestamp: labelStr,
            open: lastPrice,
            high: Number(Math.max(lastPrice, nextPrice) * (1.0 + Math.random() * volFactor * 0.25)),
            low: Number(Math.max(isFx ? 0.0001 : 0.1, Math.min(lastPrice, nextPrice) * (1.0 - Math.random() * volFactor * 0.25))),
            close: nextPrice,
            volume: isFx ? Math.floor(Math.random() * 800) + 100 : Math.floor(Math.random() * 32000) + 2000,
          });

          // Truncate list to save DOM calculations
          if (rawHistory.length > 30) {
            rawHistory.shift();
          }

          // Clean precision bounds
          const currentHist = rawHistory.map((h) => ({
            timestamp: h.timestamp,
            open: Number(h.open.toFixed(isFx ? 4 : 2)),
            high: Number(h.high.toFixed(isFx ? 4 : 2)),
            low: Number(h.low.toFixed(isFx ? 4 : 2)),
            close: Number(h.close.toFixed(isFx ? 4 : 2)),
            volume: h.volume,
          }));

          const latestClose = currentHist[currentHist.length - 1].close;
          const initOpen = currentHist[0].open;
          const driftPct = ((latestClose - initOpen) / initOpen) * 100;

          assetsMap[asset.id] = latestClose;

          return {
            ...asset,
            currentPrice: latestClose,
            changePercent: Number(driftPct.toFixed(2)),
            history: currentHist,
          };
        });

        // 2. Perform Options time-decay & derivatives valuation
        setOpenOptions((prevOptions) => {
          const finishedOptions: OptionContract[] = [];
          const activeOpts: OptionContract[] = [];

          prevOptions.forEach((opt) => {
            const currentSpot = assetsMap[opt.assetId];
            if (!currentSpot) {
              activeOpts.push(opt);
              return;
            }

            // Decay days-remaining by 0.05 per tick for high-interest gameplay lifecycle
            const rawDays = opt.expirationDaysRemaining - 0.05;
            const refAsset = updatedAssets.find((a) => a.id === opt.assetId) || updatedAssets[0];

            if (rawDays <= 0) {
              // EXPIRY CLOSURE
              const intrinsic = opt.type === 'CALL'
                ? Math.max(0, currentSpot - opt.strike)
                : Math.max(0, opt.strike - currentSpot);

              const closePnL = (intrinsic - opt.purchasePremium) * opt.contractsCount * 100;

              finishedOptions.push({
                ...opt,
                expirationDaysRemaining: 0,
                currentPremium: intrinsic,
                status: 'EXPIRED',
                pnl: closePnL,
              });

              // Credit cash with remaining intrinsic value
              setPortfolio((prevPortfolio) => ({
                ...prevPortfolio,
                cash: prevPortfolio.cash + intrinsic * opt.contractsCount * 100,
              }));

              setTradeLogs((prevLogs) => [
                {
                  id: Math.random().toString(36).substring(2, 9),
                  assetId: opt.assetId,
                  type: 'OPTION_EXPIRY',
                  details: `EXPIRED: ${opt.contractsCount}x ${opt.assetId} ${opt.strike} ${opt.type} @ $${intrinsic.toFixed(2)}`,
                  pnl: closePnL,
                  timestamp: new Date().toLocaleTimeString(),
                },
                ...prevLogs,
              ]);
            } else {
              // ACTIVE DECAY & BS GRAPHING
              const evaluatedBS = calculateBlackScholes(
                currentSpot,
                opt.strike,
                rawDays,
                refAsset.iv,
                refAsset.riskFreeRate,
                opt.type
              );

              const currentPremium = evaluatedBS.price;
              const unrealizedPnL = (currentPremium - opt.purchasePremium) * opt.contractsCount * 100;

              activeOpts.push({
                ...opt,
                expirationDaysRemaining: Number(rawDays.toFixed(2)),
                currentPremium: Number(currentPremium.toFixed(2)),
                greeks: evaluatedBS.greeks,
                pnl: Number(unrealizedPnL.toFixed(2)),
              });
            }
          });

          return activeOpts;
        });

        // 3. Perform Forex leveraged profit calculations & triggers
        setOpenForex((prevForex) => {
          const activeFX: ForexPosition[] = [];

          prevForex.forEach((pos) => {
            const currentSpot = assetsMap[pos.assetId];
            if (!currentSpot) {
              activeFX.push(pos);
              return;
            }

            const isLong = pos.type === 'LONG';
            const priceDiff = isLong ? currentSpot - pos.entryPrice : pos.entryPrice - currentSpot;
            const currentPnL = pos.sizeUnits * priceDiff;

            // Trigger criteria: Margin depletion to 95% triggers margin liquidation
            if (currentPnL <= -0.92 * pos.margin) {
              // LIQUIDATION FAILURE
              setPortfolio((prevPortfolio) => ({
                ...prevPortfolio,
                marginLocked: Math.max(0, prevPortfolio.marginLocked - pos.margin),
              }));

              setTradeLogs((prevLogs) => [
                {
                  id: Math.random().toString(36).substring(2, 9),
                  assetId: pos.assetId,
                  type: 'FOREX_LIQUIDATE',
                  details: `LIQUIDATED: ${pos.leverage}x ${pos.type} margin @ spot ${currentSpot.toFixed(4)}`,
                  pnl: -pos.margin,
                  timestamp: new Date().toLocaleTimeString(),
                },
                ...prevLogs,
              ]);
            }
            // Trigger thresholds: Take Profit check
            else if (pos.takeProfit && ((isLong && currentSpot >= pos.takeProfit) || (!isLong && currentSpot <= pos.takeProfit))) {
              setPortfolio((prevPortfolio) => ({
                ...prevPortfolio,
                cash: prevPortfolio.cash + pos.margin + currentPnL,
                marginLocked: Math.max(0, prevPortfolio.marginLocked - pos.margin),
              }));

              setTradeLogs((prevLogs) => [
                {
                  id: Math.random().toString(36).substring(2, 9),
                  assetId: pos.assetId,
                  type: 'FOREX_CLOSE',
                  details: `TP TRIGGERED: ${pos.assetId} ${pos.type} closed @ ${currentSpot.toFixed(4)}`,
                  pnl: currentPnL,
                  timestamp: new Date().toLocaleTimeString(),
                },
                ...prevLogs,
              ]);
            }
            // Trigger thresholds: Stop Loss check
            else if (pos.stopLoss && ((isLong && currentSpot <= pos.stopLoss) || (!isLong && currentSpot >= pos.stopLoss))) {
              setPortfolio((prevPortfolio) => ({
                ...prevPortfolio,
                cash: prevPortfolio.cash + pos.margin + currentPnL,
                marginLocked: Math.max(0, prevPortfolio.marginLocked - pos.margin),
              }));

              setTradeLogs((prevLogs) => [
                {
                  id: Math.random().toString(36).substring(2, 9),
                  assetId: pos.assetId,
                  type: 'FOREX_CLOSE',
                  details: `SL TRIGGERED: ${pos.assetId} ${pos.type} closed @ ${currentSpot.toFixed(4)}`,
                  pnl: currentPnL,
                  timestamp: new Date().toLocaleTimeString(),
                },
                ...prevLogs,
              ]);
            } else {
              activeFX.push({
                ...pos,
                currentPrice: currentSpot,
                pnl: Number(currentPnL.toFixed(2)),
              });
            }
          });

          return activeFX;
        });

        return updatedAssets;
      });
    }, 1500);

    return () => clearInterval(feedInterval);
  }, [assets]);

  // --- 4. Order Placements & Manual Settlement Functions ---

  // Executes Options Purchase Order
  const handleTradeOption = (
    type: 'CALL' | 'PUT',
    strike: number,
    premium: number,
    contracts: number,
    greeks: any,
    expirationDays: number
  ) => {
    const totalCost = premium * 100 * contracts;
    if (portfolio.cash < totalCost) return;

    const newOption: OptionContract = {
      id: `OPT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      assetId: selectedAssetId,
      type,
      strike,
      expirationDaysRemaining: expirationDays,
      initialExpiryDays: expirationDays,
      purchasePremium: premium,
      contractsCount: contracts,
      currentPremium: premium,
      greeks,
      openPriceAtPurchase: activeAsset.currentPrice,
      openTime: new Date().toLocaleTimeString(),
      status: 'OPEN',
      pnl: 0.00,
    };

    setPortfolio((prev) => ({
      ...prev,
      cash: prev.cash - totalCost,
    }));

    setOpenOptions((prev) => [newOption, ...prev]);

    setTradeLogs((prev) => [
      {
        id: Math.random().toString(36).substring(2, 9),
        assetId: selectedAssetId,
        type: 'OPTION_BUY',
        details: `PURCHASED: ${contracts}x ${selectedAssetId} ${strike} ${type} @ $${premium.toFixed(2)}`,
        pnl: 0,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  };

  // Sells out/Closes Options Leg manually
  const handleCloseOption = (id: string) => {
    const opt = openOptions.find((o) => o.id === id);
    if (!opt) return;

    const creditValue = opt.contractsCount * 100 * opt.currentPremium;

    setPortfolio((prev) => ({
      ...prev,
      cash: prev.cash + creditValue,
    }));

    setOpenOptions((prev) => prev.filter((o) => o.id !== id));

    setTradeLogs((prev) => [
      {
        id: Math.random().toString(36).substring(2, 9),
        assetId: opt.assetId,
        type: 'OPTION_CLOSE',
        details: `SOLD OUT: ${opt.contractsCount}x ${opt.assetId} ${opt.strike} ${opt.type} @ $${opt.currentPremium.toFixed(2)}`,
        pnl: opt.pnl,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  };

  // Opens Leveraged Forex position
  const handleOpenForex = (
    type: 'LONG' | 'SHORT',
    entryPrice: number,
    leverage: number,
    marginAllocated: number,
    takeProfit?: number,
    stopLoss?: number
  ) => {
    if (portfolio.cash < marginAllocated) return;

    const sizeUnits = (marginAllocated * leverage) / entryPrice;
    // Auto liquidation levels mapping
    const isLong = type === 'LONG';
    const liquidationPrice = isLong
      ? entryPrice * (1 - 0.95 / leverage)
      : entryPrice * (1 + 0.95 / leverage);

    const newForexTrade: ForexPosition = {
      id: `FX-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      assetId: selectedAssetId,
      type,
      entryPrice,
      leverage,
      margin: marginAllocated,
      sizeUnits,
      currentPrice: entryPrice,
      liquidationPrice,
      takeProfit,
      stopLoss,
      openTime: new Date().toLocaleTimeString(),
      status: 'OPEN',
      pnl: 0.00,
    };

    setPortfolio((prev) => ({
      ...prev,
      cash: prev.cash - marginAllocated,
      marginLocked: prev.marginLocked + marginAllocated,
    }));

    setOpenForex((prev) => [newForexTrade, ...prev]);

    setTradeLogs((prev) => [
      {
        id: Math.random().toString(36).substring(2, 9),
        assetId: selectedAssetId,
        type: 'FOREX_OPEN',
        details: `MARGIN LONG: ${leverage}x leverage ${selectedAssetId} open @ ${entryPrice.toFixed(4)}`,
        pnl: 0,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  };

  // Closes Forex Leveraged position manually
  const handleCloseForex = (id: string) => {
    const pos = openForex.find((p) => p.id === id);
    if (!pos) return;

    const returnedCollateral = pos.margin + pos.pnl;

    setPortfolio((prev) => ({
      ...prev,
      cash: Math.max(0, prev.cash + returnedCollateral),
      marginLocked: Math.max(0, prev.marginLocked - pos.margin),
    }));

    setOpenForex((prev) => prev.filter((p) => p.id !== id));

    setTradeLogs((prev) => [
      {
        id: Math.random().toString(36).substring(2, 9),
        assetId: pos.assetId,
        type: 'FOREX_CLOSE',
        details: `CLOSED FX: ${pos.assetId} manual settlement @ spot ${pos.currentPrice.toFixed(4)}`,
        pnl: pos.pnl,
        timestamp: new Date().toLocaleTimeString(),
      },
      ...prev,
    ]);
  };

  const handleWipeHistory = () => {
    setTradeLogs([]);
    localStorage.removeItem('trader_logs_v2');
  };

  // Fast reset back to $100K wallet test terms
  const handleResetWallet = () => {
    if (window.confirm('Reset wallet capital to default $100,000.00 cash? Active trades will be settled.')) {
      setPortfolio({
        cash: 100000.00,
        initialCash: 100000.00,
        marginLocked: 0.00,
      });
      setOpenOptions([]);
      setOpenForex([]);
      setTradeLogs([]);
      localStorage.removeItem('trader_portfolio_v2');
      localStorage.removeItem('trader_options_v2');
      localStorage.removeItem('trader_forex_v2');
      localStorage.removeItem('trader_logs_v2');
    }
  };

  return (
    <div className="bg-slate-950 min-h-screen text-slate-100 font-sans selection:bg-emerald-500/20 selection:text-emerald-300">
      {/* 1. Header Banner Dashboard */}
      <header className="border-b border-slate-900 bg-slate-955/80 backdrop-blur sticky top-0 z-30 px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-500/10 border border-emerald-500/30 p-2.5 rounded-lg text-emerald-400">
            <Layers size={22} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-100 uppercase flex items-center gap-2">
              Derivative Terminal
            </h1>
            <p className="text-xs text-slate-400 hidden sm:block">
              Simulated Options Chains and Leveraged Foreign Exchange Markets
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-slate-900 px-3.5 py-1.5 rounded-md border border-slate-800 text-slate-400 flex items-center gap-2">
            <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping"></span>
            <span>{utcClock}</span>
          </div>

          <button
            onClick={handleResetWallet}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 px-3 py-1.5 border border-slate-800 rounded-md transition-colors cursor-pointer"
          >
            <RefreshCw size={13} />
            Reset Capital
          </button>
        </div>
      </header>

      {/* 2. Main Platform Grid */}
      <main className="max-w-7xl mx-auto p-4 lg:p-6 space-y-4">
        {/* Metric Cards Banner */}
        <MetricCards
          portfolio={portfolio}
          openOptions={openOptions}
          openForex={openForex}
          tradeLogs={tradeLogs}
        />

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 items-start">
          {/* Watchlist Sidebar (Col-span 1) */}
          <div className="lg:col-span-1 h-full">
            {assets.length > 0 ? (
              <Watchlist
                assets={assets}
                selectedAssetId={selectedAssetId}
                onSelectAsset={setSelectedAssetId}
              />
            ) : (
              <div className="bg-slate-900 border border-slate-800 h-64 rounded-lg flex items-center justify-center font-mono text-xs text-slate-500 animate-pulse">
                Constructing Tickers ...
              </div>
            )}
          </div>

          {/* Core Analytics Suite (Col-span 3) */}
          <div className="lg:col-span-3 space-y-4">
            {/* SVG Candlestick Chart */}
            <div className="h-96 md:h-[400px]">
              {assets.length > 0 && activeAsset ? (
                <CandlestickChart asset={activeAsset} />
              ) : (
                <div className="bg-slate-950 border border-slate-900 h-full rounded-lg animate-pulse" />
              )}
            </div>

            {/* Context Sensitive Board */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-8 h-full">
                {activeAsset && activeAsset.type === 'equity' ? (
                  <OptionChain
                    asset={activeAsset}
                    portfolioCash={portfolio.cash}
                    onTradeOption={handleTradeOption}
                  />
                ) : activeAsset ? (
                  <ForexOrderForm
                    asset={activeAsset}
                    portfolioCash={portfolio.cash}
                    onOpenForexTrade={handleOpenForex}
                  />
                ) : null}
              </div>

              {/* Dynamic Strategy Payoff overlay side box */}
              <div className="md:col-span-4 h-full">
                {activeAsset && activeAsset.type === 'equity' ? (
                  <PayoffChart
                    strike={Math.round(activeAsset.currentPrice)}
                    type="CALL"
                    premium={activeAsset.currentPrice * 0.035} // Dynamic estimates
                    spotPrice={activeAsset.currentPrice}
                    assetId={activeAsset.id}
                  />
                ) : (
                  <div className="bg-slate-900 border border-slate-800 rounded-lg p-4 h-full flex flex-col justify-center items-center text-center">
                    <Compass size={32} className="text-amber-500 mb-2.5" />
                    <span className="text-xs font-bold text-slate-350 block uppercase tracking-wide">
                      Micro Margin Safety
                    </span>
                    <p className="text-[10px] text-slate-500 mt-2 max-w-[180px] leading-relaxed">
                      Forex margin exposure doesn't use option premiums decay; leverage ratios scale gains or liquidation limits dynamically inside the positions tracker.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Trading exposure position monitors */}
            <div>
              <PositionsTable
                openOptions={openOptions}
                openForex={openForex}
                tradeLogs={tradeLogs}
                onCloseOption={handleCloseOption}
                onCloseForex={handleCloseForex}
                onWipeHistory={handleWipeHistory}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
