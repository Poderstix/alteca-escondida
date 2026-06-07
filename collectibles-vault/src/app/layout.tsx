import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Collectibles Vault',
  description: 'Multi-tenant collectibles inventory, market intelligence & strategy.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
