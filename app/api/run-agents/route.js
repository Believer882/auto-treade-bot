import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // ১. Binance থেকে সর্বশেষ ৩টি ৫-মিনিটের BTC ক্যান্ডেল আনা
    const res = await fetch(
      'https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=5m&limit=3',
      { cache: 'no-store' }
    );
    if (!res.ok) throw new Error('Binance API error');
    const klines = await res.json();

    // klines[0] = আগের আগের ক্যান্ডেল, klines[1] = সদ্য শেষ হওয়া ক্যান্ডেল, klines[2] = বর্তমান চলমান ক্যান্ডেল
    const lastClosed = klines[1];
    const currentCandle = klines[2];

    const lastOpen = parseFloat(lastClosed[1]);
    const lastClose = parseFloat(lastClosed[4]);
    const currentPrice = parseFloat(currentCandle[4]);
    const candleTime = new Date(currentCandle[0]).toISOString();

    // ২. আগে নেওয়া 'OPEN' ট্রেডগুলোর রেজাল্ট (Win/Loss) সেটেল করা
    const { data: openTrades } = await supabase
      .from('trades')
      .select('*')
      .eq('status', 'OPEN');

    if (openTrades && openTrades.length > 0) {
      for (const trade of openTrades) {
        const entry = parseFloat(trade.entry_price);
        let status = 'DRAW';
        let profitLoss = 0;

        if (currentPrice > entry) {
          status = trade.direction === 'UP' ? 'WIN' : 'LOSS';
        } else if (currentPrice < entry) {
          status = trade.direction === 'DOWN' ? 'WIN' : 'LOSS';
        }

        // সিম্পল পে-আউট মডেল: জিতলে ৯০% প্রফিট (যেমন $1-এ +$0.90), হারলে -$1
        if (status === 'WIN') {
          profitLoss = parseFloat((trade.amount * 0.9).toFixed(2));
        } else if (status === 'LOSS') {
          profitLoss = -parseFloat(trade.amount);
        }

        // ট্রেড আপডেট
        await supabase
          .from('trades')
          .update({
            exit_price: currentPrice,
            status,
            profit_loss: profitLoss,
          })
          .eq('id', trade.id);

        // এজেন্টের ব্যালেন্স ও স্ট্যাটস আপডেট
        const { data: agent } = await supabase
          .from('agents')
          .select('*')
          .eq('id', trade.agent_id)
          .single();

        if (agent) {
          await supabase
            .from('agents')
            .update({
              balance: parseFloat((parseFloat(agent.balance) + profitLoss).toFixed(2)),
              total_trades: agent.total_trades + 1,
              wins: status === 'WIN' ? agent.wins + 1 : agent.wins,
              losses: status === 'LOSS' ? agent.losses + 1 : agent.losses,
            })
            .eq('id', agent.id);
        }
      }
    }

    // ৩. সব অ্যাক্টিভ এজেন্টের জন্য নতুন ট্রেড এন্ট্রি নেওয়া
    const { data: agents } = await supabase
      .from('agents')
      .select('*')
      .eq('is_active', true);

    const newTrades = [];
    if (agents && agents.length > 0) {
      for (const agent of agents) {
        if (parseFloat(agent.balance) < parseFloat(agent.trade_amount)) continue;

        let direction = 'UP';
        if (agent.strategy === 'always_up') {
          direction = 'UP';
        } else if (agent.strategy === 'always_down') {
          direction = 'DOWN';
        } else if (agent.strategy === 'trend_follow') {
          direction = lastClose >= lastOpen ? 'UP' : 'DOWN';
        } else if (agent.strategy === 'contrarian') {
          direction = lastClose >= lastOpen ? 'DOWN' : 'UP';
        }

        newTrades.push({
          agent_id: agent.id,
          direction,
          amount: agent.trade_amount,
          entry_price: currentPrice,
          status: 'OPEN',
          candle_time: candleTime,
        });
      }

      if (newTrades.length > 0) {
        await supabase.from('trades').insert(newTrades);
      }
    }

    return NextResponse.json({
      success: true,
      btc_price: currentPrice,
      settled_trades: openTrades?.length || 0,
      new_trades_placed: newTrades.length,
    });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
