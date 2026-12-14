import type { Metadata, Viewport } from 'next';
import './globals.css';
import { LearningProvider } from '../context/LearningContext';

export const metadata: Metadata = {
  title: 'EEL English E-learning',
  description: 'Nền tảng học tiếng Anh theo lộ trình CEFR từ A1 đến C2, 25 chủ đề từ vựng chuyên sâu, phòng luyện nói phản xạ và bộ chẩn đoán lỗ hổng tự động.',
  icons: {
    icon: '/favicon.svg',
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#123C3A',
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
