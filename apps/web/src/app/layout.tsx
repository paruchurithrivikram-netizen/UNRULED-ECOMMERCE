import type { Metadata } from 'next';
import Script from 'next/script';
import './globals.css';
import { StoreProvider } from '@/context/StoreContext';
import { StoreShell } from '@/components/layout/StoreShell';

export const metadata: Metadata = {
  title: 'UNRULED — NO RULES. NO LIMITS. | Premium Streetwear',
  description:
    'International luxury minimal streetwear. Oversized heavyweight tees, 460 GSM hoodies, technical cargo pants, and structured accessories.',
  icons: {
    icon: '/brand/unruled-mark.svg',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#FFFFFF] text-[#151515] font-sans">
        <StoreProvider>
          <StoreShell>{children}</StoreShell>
        </StoreProvider>
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="lazyOnload"
        />
      </body>
    </html>
  );
}
