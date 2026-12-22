import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/context/CartContext';
import { ToastProvider } from '@/components/Toast';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
});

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
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${spaceGrotesk.variable}`}
    >
      <body className="min-h-screen bg-[#fafafa] pb-16 text-[#101010] antialiased dark:bg-[#12090c] dark:text-[#f7f2f3] md:pb-0">
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <CartProvider>
          <ToastProvider>{children}</ToastProvider>
        </CartProvider>
      </body>
    </html>
  );
}
