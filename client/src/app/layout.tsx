import type { Metadata } from 'next';
import './globals.css';
import { LearningProvider } from '../context/LearningContext';

export const metadata: Metadata = {
  title: 'VividEnglish — Nền tảng Học Tiếng Anh Tương Tác & Luyện Nói Phản Xạ',
  description: 'Nền tảng học tiếng Anh trực quan và sáng tạo: Lộ trình ngữ pháp 6 bậc CEFR từ A1 đến C2, 25 chủ đề từ vựng chuyên sâu, phòng luyện nói phản xạ AI và bộ chẩn đoán lỗ hổng tự động.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" data-text-size="m" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;1,400;1,600&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap"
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
