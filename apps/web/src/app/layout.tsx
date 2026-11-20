import type { Metadata } from 'next';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'WatchTogether – Watch Videos Together in Real-Time',
  description:
    'Watch movies and videos together with friends, no matter how far apart you are. Synchronized playback, chat, and shared experiences.',
  keywords: ['watch together', 'synchronized video', 'watch party', 'shared viewing'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-surface-800 font-sans text-surface-50 antialiased">
        {children}
      </body>
    </html>
  );
}
