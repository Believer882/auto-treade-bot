import "./globals.css";

export const metadata = {
  title: "BTC Paper Trader",
  description: "A dashboard for paper-trading experiments.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
