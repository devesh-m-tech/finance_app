import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

// Web root template ensuring zero theme flash before first paint
export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, shrink-to-fit=no, viewport-fit=cover"
        />
        <meta name="color-scheme" content="light dark" />
        <meta name="theme-color" content="#D4AF37" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,400;1,600&family=Noto+Sans+Tamil:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />

        {/* Prevent Flash of Wrong Theme (FOWT) */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var saved = localStorage.getItem('@shri_amudha_theme_pref_v2');
                  var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                  var isDark = saved === 'dark' || (saved !== 'light' && prefersDark);
                  document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
                  if (isDark) {
                    document.documentElement.style.backgroundColor = '#080808';
                  } else {
                    document.documentElement.style.backgroundColor = '#FAF8F2';
                  }
                } catch(e) {}
              })();
            `,
          }}
        />

        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: responsiveBackground }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const responsiveBackground = `
html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  background-color: #FAF8F2;
  color: #1A1A1A;
  font-family: 'Poppins', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: optimizeLegibility;
}
html[data-theme="dark"], html[data-theme="dark"] body {
  background-color: #080808;
  color: #F5F5F7;
}
#root {
  display: flex;
  height: 100%;
  width: 100%;
}
a {
  text-decoration: none;
  color: inherit;
}
/* Prevent double scrollbar on mobile viewport */
html {
  overflow: hidden;
}
body {
  overflow: hidden;
}
`;
