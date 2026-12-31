import './globals.css';

export const metadata = {
  title: 'BTC 5m Auto Paper Trader',
  description: '24/7 Cloud Paper Trading Agents with Live BTC 5m Chart',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
