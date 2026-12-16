import React from 'react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { MobilePageHeader, MobileTabBar } from '@/components/StoreChrome';
import { MotionObserver } from '@/components/MotionObserver';

interface PageShellProps {
  children: React.ReactNode;
  title?: string;
  headerProps?: React.ComponentProps<typeof Navbar>;
  footerProps?: React.ComponentProps<typeof Footer>;
  mainClassName?: string;
}

export function PageShell({
  children,
  title,
  headerProps,
  footerProps,
  mainClassName = '',
}: PageShellProps) {
  return (
    <div className="brand-canvas flex min-h-screen flex-col">
      <MotionObserver />
      <Navbar {...headerProps} />
      <main className={`page-content mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-28 sm:px-6 md:pb-8 lg:px-8 ${mainClassName}`}>
        {title ? <MobilePageHeader title={title} /> : null}
        {children}
      </main>
      <Footer {...footerProps} />
      <MobileTabBar />
    </div>
  );
}
