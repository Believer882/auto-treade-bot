import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const res = await fetch(
      'https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=5m&limit=3',
      { cache: 'no-store' }
    );
    if (!res.ok) throw new Error('Binance API error');
    const klines = await res.json();

    const currentCandle = klines[2];
    const currentPrice = parseFloat(currentCandle[4]);
    const candleTime = new Date(currentCandle[0]).toISOString();

    const { data: openTrades, error: fetchError } = await supabase
      .from('trades')
      .select('*')
      .eq('status', 'OPEN');

    if (fetchError) throw fetchError;

    let settledCount = 0;

    if (openTrades && openTrades.length > 0) {
      for (const trade of openTrades) {
        const entry = parseFloat(trade.entry_price);
        let status = 'DRAW';
        let profitLoss = 0;

        if (currentPrice > entry) {
          if (trade.direction === 'UP') {
            status = 'WIN';
            profitLoss = currentPrice - entry + 0.9;
          } else {
            status = 'LOSS';
            profitLoss = -1;
          }
        } else if (currentPrice < entry) {
          if (trade.direction === 'DOWN') {
            status = 'WIN';
            profitLoss = entry - currentPrice + 0.9;
          } else {
            status = 'LOSS';
            profitLoss = -1;
          }
        }

        const { error: updateError } = await supabase
          .from('trades')
          .update({
            status,
            exit_price: currentPrice.toString(),
            exit_time: candleTime,
            profit_loss: profitLoss.toString(),
          })
          .eq('id', trade.id);

        if (updateError) throw updateError;
        settledCount++;
      }
    }

    const { error: insertError } = await supabase.from('trades').insert([
      {
        agent_id: '1',
        agent_name: 'always_up',
        strategy: 'always_up',
        entry_price: currentPrice.toString(),
        entry_time: candleTime,
        status: 'OPEN',
        direction: 'UP',
        amount: '1',
      },
      {
        agent_id: '2',
        agent_name: 'always_down',
        strategy: 'always_down',
        entry_price: currentPrice.toString(),
        entry_time: candleTime,
        status: 'OPEN',
        direction: 'DOWN',
        amount: '1',
      },
    ]);

    if (insertError) throw insertError;

    return NextResponse.json({
      success: true,
      btc_price: currentPrice.toString(),
      settled_trades: settledCount,
      new_trades_placed: 2,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
