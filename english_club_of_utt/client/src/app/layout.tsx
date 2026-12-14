import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LearningProvider } from '../context/LearningContext';

export const metadata: Metadata = {
  title: 'ECU — English Club of UTT',
  description: 'Không gian học tiếng Anh của English Club of UTT: lộ trình CEFR, luyện phản xạ nói, chẩn đoán lỗi sai và theo dõi tiến bộ.',
  icons: {
    icon: '/ecu-logo.svg',
    shortcut: '/ecu-logo.svg',
    apple: '/ecu-logo.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#07142E',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" data-language="vi" data-text-size="m" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Noto+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-editorial-cream dark:bg-editorial-dark text-editorial-ink dark:text-[#EAE6DF] font-sans antialiased selection:bg-accent-500 selection:text-white transition-colors duration-200">
        <LearningProvider>
          {children}
        </LearningProvider>
      </body>
    </html>
  );
}
