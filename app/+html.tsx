import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

const gaId = process.env.EXPO_PUBLIC_GA_ID?.trim() ?? '';
const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY?.trim() ?? '';
const posthogHost = process.env.EXPO_PUBLIC_POSTHOG_HOST?.trim() || 'https://us.i.posthog.com';

const jsonLd = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Service Go',
  url: 'https://servicego.uz',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web, iOS, Android',
  description:
    'Find verified local plumbers, electricians, appliance repair, cleaning, and handyman specialists in Uzbekistan.',
  inLanguage: ['uz', 'ru', 'en'],
});

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="uz">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Service Go — Mahalliy ustalar va xizmatlar</title>
        <meta
          name="description"
          content="Service Go — O‘zbekistonda santexnik, elektrik, kompyuter va maishiy texnika ustalarini tez topish va buyurtma berish platformasi."
        />
        <meta
          name="keywords"
          content="Service Go, usta, santexnik, elektrik, uy ta'mirlash, Toshkent, xizmatlar, master"
        />
        <meta name="theme-color" content="#111111" />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('service_go_theme_v1');if(t==='dark'){document.documentElement.dataset.theme='dark';document.documentElement.style.backgroundColor='#0d0d0d';}}catch(e){}`,
          }}
        />
        <meta property="og:type" content="website" />
        <meta property="og:title" content="Service Go — Mahalliy ustalar va xizmatlar" />
        <meta
          property="og:description"
          content="Tasdiqlangan mahalliy ustalar, shaffof narxlar va tezkor buyurtma — bir joyda."
        />
        <meta property="og:url" content="https://servicego.uz" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Service Go — Mahalliy ustalar va xizmatlar" />
        <meta
          name="twitter:description"
          content="Tasdiqlangan mahalliy ustalar, shaffof narxlar va tezkor buyurtma — bir joyda."
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
        {Boolean(gaId) && (
          <>
            <script async src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
            <script
              dangerouslySetInnerHTML={{
                __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}');`,
              }}
            />
          </>
        )}
        {Boolean(posthogKey) && (
          <script
            dangerouslySetInnerHTML={{
              __html: `!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);posthog.init('${posthogKey}',{api_host:'${posthogHost}'});`,
            }}
          />
        )}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Urbanist:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: globalWebCss }} />
      </head>
      <body>{children}</body>
    </html>
  );
}

const globalWebCss = `
body {
  background-color: #e5e5e2;
  font-family: "Urbanist", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  font-variant-numeric: tabular-nums;
  -webkit-font-smoothing: antialiased;
  transition: background-color 280ms cubic-bezier(0.22, 1, 0.36, 1), color 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
html[data-theme="dark"], html[data-theme="dark"] body, html[data-theme="dark"] #root {
  background-color: #0d0d0d !important;
  color: #e0e0e0;
}
::view-transition-old(root),
::view-transition-new(root) {
  animation: none;
  mix-blend-mode: normal;
}
* {
  font-family: "Urbanist", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
`;
