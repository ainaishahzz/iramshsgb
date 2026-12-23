import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { PrototypeProvider } from '@/lib/prototype-store';
import { LanguageProvider } from '@/lib/i18n';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'IRAMS — IT Request & Management System | Hospital Sungai Buloh',
  description:
    'Standalone internal IT Service Management (ITSM) and complaint handling platform for Hospital Sungai Buloh (HSgB).',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <LanguageProvider>
          <PrototypeProvider>{children}</PrototypeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
