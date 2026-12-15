import type { Metadata } from 'next';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/components/Toast';

export const metadata: Metadata = {
  title: 'MiyxMoto Shop | Digital Essentials & Game Top-Ups',
  description:
    'Fast, secure Philippine digital storefront for game top-ups, subscriptions, and digital essentials in PHP.',
};

const themeInitScript = `
(() => {
  try {
    const stored = localStorage.getItem('miyxmoto-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const dark = stored ? stored === 'dark' : prefersDark;
    document.documentElement.classList.toggle('dark', dark);
  } catch {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen bg-[#fafafa] text-[#101010] antialiased dark:bg-[#12090c] dark:text-[#f7f2f3]">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <CartProvider>
          <ToastProvider>{children}</ToastProvider>
        </CartProvider>
      </body>
    </html>
  );
}
