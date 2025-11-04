import type { Metadata } from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { cn } from "@/lib/utils";
import { FirebaseClientProvider } from '@/firebase';
import { AppFooter } from '@/components/layout/app-footer';

export const metadata: Metadata = {
  title: 'Clink Collective',
  description: 'Create and join clubs with your friends.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body
        className={cn(
          "min-h-screen bg-background font-body antialiased flex flex-col",
        )}
      >
        <FirebaseClientProvider>
          <div className="flex-1">
            {children}
          </div>
          <AppFooter />
        </FirebaseClientProvider>
        <Toaster />
      </body>
    </html>
  );
}
