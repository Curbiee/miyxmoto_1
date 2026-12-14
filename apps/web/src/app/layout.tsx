import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';

export const metadata: Metadata = {
  title: 'MiyxMoto Shop | Digital Essentials & Game Top-Ups',
  description:
    'Fast, secure Philippine digital storefront for game top-ups, subscriptions, and digital essentials in PHP.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fafafa] text-[#101010] antialiased">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
