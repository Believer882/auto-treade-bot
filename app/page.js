'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import { supabase } from '../../lib/supabase';
import { Activity, Play, Plus, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';

export default function Dashboard() {
  const chartContainerRef = useRef(null);
  const [agents, setAgents] = useState([]);
  const [trades, setTrades] = useState([]);
  const [btcPrice, setBtcPrice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [runningCron, setRunningCron] = useState(false);

  // নতুন এজেন্ট ফর্মের স্টেট
  const [name, setName] = useState('');
  const [strategy, setStrategy] = useState('always_up');
  const [amount, setAmount] = useState('1');

  // ১. লাইভ ৫-মিনিটের BTC চার্ট লোড করা (Binance + TradingView Lightweight Charts)
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { color: '#111827' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#1f2937' },
        horzLines: { color: '#1f2937' },
      },
      width: chartContainerRef.current.clientWidth,
      height: 360,
      timeScale: { timeVisible: true, secondsVisible: false },
    });

    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#10b981',
      downColor: '#ef4444',
      borderVisible: false,
      wickUpColor: '#10b981',
      wickDownColor: '#ef4444',
    });

    const fetchKlines = async () => {
      try {
        const res = await fetch(
          'https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=5m&limit=60'
        );
        const data = await res.json();
        const formatted = data.map((d) => ({
          time: Math.floor(d[0] / 1000),
          open: parseFloat(d[1]),
          high: parseFloat(d[2]),
          low: parseFloat(d[3]),
          close: parseFloat(d[4]),
        }));
        candlestickSeries.setData(formatted);
        if (formatted.length > 0) {
          setBtcPrice(formatted[formatted.length - 1].close);
        }
      } catch (err) {
        console.error('Chart fetch error:', err);
      }
    };

    fetchKlines();
    const interval = setInterval(fetchKlines, 15000); // প্রতি ১৫ সেকেন্ডে চার্ট আপডেট

    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ width: chartContainerRef.current.clientWidth });
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      clearInterval(interval);
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, []);

  // ২. Supabase থেকে এজেন্ট ও ট্রেড হিস্ট্রি লোড করা
  const loadData = async () => {
    setLoading(true);
    const { data: agentsData } = await supabase
      .from('agents')
      .select('*')
      .order('created_at', { ascending: true });

    const { data: tradesData } = await supabase
      .from('trades')
      .select('*, agents(name)')
      .order('created_at', { ascending: false })
      .limit(30);

    if (agentsData) setAgents(agentsData);
    if (tradesData) setTrades(tradesData);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // ৩. নতুন কাস্টম এজেন্ট তৈরি করা
  const handleCreateAgent = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const { error } = await supabase.from('agents').insert([
      {
        name: name.trim(),
        strategy,
        trade_amount: parseFloat(amount) || 1,
        balance: 100.0,
        is_active: true,
      },
    ]);
    if (!error) {
      setName('');
      setAmount('1');
      loadData();
    }
  };

  // ৪. ম্যানুয়ালি এখনই ১ বার এজেন্ট রান করা (টেস্ট করার জন্য)
  const handleRunAgentsNow = async () => {
    setRunningCron(true);
    try {
      await fetch('/api/run-agents');
      await loadData();
    } finally {
      setRunningCron(false);
    }
  };

  // ৫. এজেন্ট অন/অফ টগল
  const toggleAgent = async (agent) => {
    await supabase
      .from('agents')
      .update({ is_active: !agent.is_active })
      .eq('id', agent.id);
    loadData();
  };

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gray-900 border border-gray-800 p-5 rounded-xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
            <Activity className="text-emerald-400" />
            BTC 5m Auto Paper Trader
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Live BTC/USDT 5m Chart • 24/7 Cloud Agents • Guest Mode (Supabase)
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-xs text-gray-400">Live BTC Price</div>
            <div className="text-xl font-mono font-bold text-emerald-400">
              {btcPrice ? `$${btcPrice.toLocaleString()}` : 'Loading...'}
            </div>
          </div>
          <button
            onClick={handleRunAgentsNow}
            disabled={runningCron}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white px-4 py-2.5 rounded-lg font-medium transition"
          >
            <Play size={16} />
            {runningCron ? 'Running...' : 'Run Agents Now'}
          </button>
          <button
            onClick={loadData}
            className="p-2.5 bg-gray-800 hover:bg-gray-700 rounded-lg text-gray-300 transition"
            title="Refresh Data"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Live 5m BTC Chart */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-sm font-semibold text-gray-300">BTC/USDT — 5 Minute Candlestick Chart</h2>
          <span className="text-xs px-2 py-1 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            ● Live Binance Feed
          </span>
        </div>
        <div ref={chartContainerRef} className="w-full rounded-lg overflow-hidden" />
      </div>

      {/* Create Agent Form + Agents List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create Agent */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Plus size={18} className="text-emerald-400" />
            Create Custom Agent
          </h2>
          <form onSubmit={handleCreateAgent} className="space-y-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">Agent Name / ID</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Always Up $5"
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Strategy</label>
              <select
                value={strategy}
                onChange={(e) => setStrategy(e.target.value)}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="always_up">Always UP</option>
                <option value="always_down">Always DOWN</option>
                <option value="trend_follow">Trend Follower (Follow last 5m candle)</option>
                <option value="contrarian">Contrarian (Opposite of last 5m candle)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Trade Amount ($)</label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white py-2.5 rounded-lg text-sm font-medium transition"
            >
              Add Agent
            </button>
          </form>
        </div>

        {/* Active Agents Cards */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-xl p-5">
          <h2 className="text-lg font-semibold mb-4">Your Agents ({agents.length})</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {agents.map((agent) => {
              const winRate =
                agent.total_trades > 0
                  ? ((agent.wins / agent.total_trades) * 100).toFixed(1)
                  : '0.0';
              return (
                <div
                  key={agent.id}
                  className="bg-gray-950 border border-gray-800 rounded-xl p-4 space-y-3"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h3 className="font-semibold text-white">{agent.name}</h3>
                      <span className="text-xs text-gray-400 uppercase tracking-wide">
                        {agent.strategy.replace('_', ' ')} • ${agent.trade_amount}/trade
                      </span>
                    </div>
                    <button
                      onClick={() => toggleAgent(agent)}
                      className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                        agent.is_active
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : 'bg-gray-800 text-gray-400'
                      }`}
                    >
                      {agent.is_active ? 'Active' : 'Paused'}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-800 text-center">
                    <div>
                      <div className="text-xs text-gray-400">Balance</div>
                      <div className="font-mono font-bold text-white">${agent.balance}</div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">Win / Loss</div>
                      <div className="font-mono text-sm">
                        <span className="text-emerald-400">{agent.wins}W</span> /{' '}
                        <span className="text-red-400">{agent.losses}L</span>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-gray-400">Win Rate</div>
                      <div className="font-mono font-bold text-blue-400">{winRate}%</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Trades History Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 overflow-x-auto">
        <h2 className="text-lg font-semibold mb-4">Recent Trades History</h2>
        <table className="w-full text-sm text-left text-gray-300">
          <thead className="text-xs uppercase bg-gray-950 text-gray-400">
            <tr>
              <th className="px-4 py-3">Agent</th>
              <th className="px-4 py-3">Direction</th>
              <th className="px-4 py-3">Amount</th>
              <th className="px-4 py-3">Entry Price</th>
              <th className="px-4 py-3">Exit Price</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">P/L ($)</th>
            </tr>
          </thead>
          <tbody>
            {trades.length === 0 ? (
              <tr>
                <td colSpan="7" className="text-center py-6 text-gray-500">
                  No trades yet. Click &quot;Run Agents Now&quot; to place the first round!
                </td>
              </tr>
            ) : (
              trades.map((trade) => (
                <tr key={trade.id} className="border-b border-gray-800 hover:bg-gray-800/40">
                  <td className="px-4 py-3 font-medium text-white">
                    {trade.agents?.name || 'Agent'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold ${
                        trade.direction === 'UP'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {trade.direction === 'UP' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                      {trade.direction}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono">${trade.amount}</td>
                  <td className="px-4 py-3 font-mono">${Number(trade.entry_price).toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono">
                    {trade.exit_price ? `$${Number(trade.exit_price).toLocaleString()}` : '-'}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        trade.status === 'WIN'
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : trade.status === 'LOSS'
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-yellow-500/20 text-yellow-400'
                      }`}
                    >
                      {trade.status}
                    </span>
                  </td>
                  <td
                    className={`px-4 py-3 font-mono font-bold ${
                      trade.profit_loss > 0
                        ? 'text-emerald-400'
                        : trade.profit_loss < 0
                        ? 'text-red-400'
                        : 'text-gray-400'
                    }`}
                  >
                    {trade.profit_loss > 0 ? `+$${trade.profit_loss}` : `$${trade.profit_loss}`}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
