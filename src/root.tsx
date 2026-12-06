import { component$, isDev } from '@builder.io/qwik';
import { QwikCityProvider, RouterOutlet } from '@builder.io/qwik-city';
import { RouterHead } from './components/router-head/router-head';

import './global.css';

/**
 * The theme class is set before the first paint, exactly as better-hub does:
 * a stored choice wins, otherwise the system preference. Without this the page
 * flashes the light palette and then switches.
 */
const THEME_BOOTSTRAP = `(() => {
  try {
    const stored = localStorage.getItem("sigport-theme");
    const dark = stored ? stored === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.classList.toggle("dark", dark);
  } catch (error) {}
})()`;

export default component$(() => {
  /**
   * The root of a QwikCity site always start with the <QwikCityProvider> component,
   * immediately followed by the document's <head> and <body>.
   *
   * Don't remove the `<head>` and `<body>` elements.
   */

  return (
    <QwikCityProvider>
      <head>
        <meta charset="utf-8" />
        {!isDev && (
          <link
            rel="manifest"
            href={`${import.meta.env.BASE_URL}manifest.json`}
          />
        )}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500&display=swap"
        />
        <script dangerouslySetInnerHTML={THEME_BOOTSTRAP} />
        <RouterHead />
      </head>
      {/* Fill, type, antialiasing and both palettes live in `global.css`:
          the light tokens on `:root`, the dark ones on `:root.dark`. */}
      <body
        lang="en"
        class="min-h-screen bg-background font-sans text-foreground"
      >
        <RouterOutlet />
      </body>
    </QwikCityProvider>
  );
});
