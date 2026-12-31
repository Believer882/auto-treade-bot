import { supabase } from '../lib/supabase';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { data: trades, error } = await supabase
    .from('trades')
    .select('*')
    .order('entry_time', { ascending: false })
    .limit(50);

  return (
    <main style={{ padding: '24px', fontFamily: 'sans-serif', maxWidth: '900px', margin: '0 auto' }}>
      <h1>BTC Trading Agents Dashboard</h1>

      {error && (
        <p style={{ color: 'red' }}>Error loading trades: {error.message}</p>
      )}

      {!error && (!trades || trades.length === 0) && (
        <p>No trades found yet.</p>
      )}

      {!error && trades && trades.length > 0 && (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px' }}>
          <thead>
            <tr style={{ textAlign: 'left', borderBottom: '2px solid #ddd' }}>
              <th style={{ padding: '8px' }}>Agent</th>
              <th style={{ padding: '8px' }}>Direction</th>
              <th style={{ padding: '8px' }}>Entry Price</th>
              <th style={{ padding: '8px' }}>Exit Price</th>
              <th style={{ padding: '8px' }}>Status</th>
              <th style={{ padding: '8px' }}>P/L</th>
            </tr>
          </thead>
          <tbody>
            {trades.map((trade) => (
              <tr key={trade.id} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '8px' }}>{trade.agent_name}</td>
                <td style={{ padding: '8px' }}>{trade.direction}</td>
                <td style={{ padding: '8px' }}>{trade.entry_price}</td>
                <td style={{ padding: '8px' }}>{trade.exit_price || '-'}</td>
                <td style={{ padding: '8px' }}>{trade.status}</td>
                <td style={{ padding: '8px' }}>{trade.profit_loss || '0'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
