import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import '@/index.css';
import '@/components/v2/v2.css';
import { ViewportUnzoom } from '@/components/shared/viewport-unzoom';
import { PwaRegister } from '@/components/shared/pwa-register';
import { QueryProvider } from '@/components/providers/query-provider';
import { ThemeProvider } from '@/components/layout/theme-provider';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Ledger',
  description: 'The smart group expense ledger for splitting bills, tracking sponsors, and settling balances.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Ledger',
  },
  icons: {
    icon: [
      { url: '/logo.svg', type: 'image/svg+xml' },
      { url: '/logo-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/logo-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
      { url: '/logo-192.png', sizes: '192x192', type: 'image/png' },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#07090f' },
    { media: '(prefers-color-scheme: light)', color: '#eceff4' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  interactiveWidget: 'overlays-content',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark theme-emerald ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var k='vite-ui-theme',s=localStorage.getItem(k)||'dark-emerald',r='dark-emerald';if(s==='light'){r='light';}else if(s==='dark-neon'){r='dark-neon';}else if(s==='system'){var d=window.matchMedia('(prefers-color-scheme: dark)').matches;r=d?(localStorage.getItem(k+'-dark-style')||'dark-emerald'):'light';}var el=document.documentElement;el.classList.remove('light','dark','theme-neon','theme-emerald','v2-theme-active');if(r==='light'){el.classList.add('light');}else if(r==='dark-neon'){el.classList.add('dark','theme-neon');}else{el.classList.add('dark','theme-emerald');}var v='v2';try{var p=JSON.parse(localStorage.getItem('ledger-app-settings')||'{}');if(p&&p.state&&p.state.uiVersion==='v1'){v='v1';}}catch(e){}if(v==='v2'){el.classList.add('v2-theme-active');}var isLight=r==='light';el.style.colorScheme=isLight?'light':'dark';var tc=v==='v2'?(isLight?'#eceff4':'#07090f'):(isLight?'#ffffff':'#09090b');var metas=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<metas.length;i++){metas[i].setAttribute('content',tc);}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="antialiased selection:bg-foreground/20">
        <ThemeProvider defaultTheme="dark-emerald" storageKey="vite-ui-theme">
          <QueryProvider>
            <ViewportUnzoom />
            <PwaRegister />
            {children}
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
