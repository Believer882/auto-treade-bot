export default function HomePage() {
  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">AUTOMATED STRATEGY LAB</p>
          <h1>BTC Paper Trader</h1>
        </div>
        <span className="status"><span /> PAPER MODE</span>
      </header>

      <section className="hero">
        <p className="eyebrow">SIMULATION ENVIRONMENT</p>
        <h2>Test strategies. Track decisions. Risk no capital.</h2>
        <p>
          Your paper-trading workspace is online. Connect market data and add
          strategy logic before enabling simulated orders.
        </p>
      </section>

      <section className="grid" aria-label="Trading overview">
        <article className="panel">
          <p className="metric-label">Trading mode</p>
          <strong>Paper</strong>
          <small>Live orders disabled</small>
        </article>
        <article className="panel">
          <p className="metric-label">Agent status</p>
          <strong>Standby</strong>
          <small>Runner scaffold installed</small>
        </article>
        <article className="panel">
          <p className="metric-label">Execution</p>
          <strong>Not active</strong>
          <small>No trades have been placed</small>
        </article>
      </section>

      <footer>BTC Paper Trader · Experimental software · Not financial advice</footer>
    </main>
  );
}
