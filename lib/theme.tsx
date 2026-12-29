import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { storage } from '@/lib/storage';

export type ThemeMode = 'light' | 'dark';
export type AccentPreset = 'cobalt' | 'amber' | 'mono';

export const ACCENT_PRESETS: Record<
  AccentPreset,
  {
    light: { accent: string; accentInk: string };
    dark: { accent: string; accentInk: string };
    swatch: string;
  }
> = {
  cobalt: {
    light: { accent: '#2563EB', accentInk: '#FFFFFF' },
    dark: { accent: '#3B82F6', accentInk: '#FFFFFF' },
    swatch: '#2563EB',
  },
  amber: {
    light: { accent: '#D97706', accentInk: '#FFFFFF' },
    dark: { accent: '#F59E0B', accentInk: '#0A0A0A' },
    swatch: '#D97706',
  },
  mono: {
    light: { accent: '#0a0a0a', accentInk: '#fafafa' },
    dark: { accent: '#e0e0e0', accentInk: '#0a0a0a' },
    swatch: '#0a0a0a',
  },
};

export interface TalmoPalette {
  mode: ThemeMode;
  bg: string;
  card: string;
  card2: string;
  raised: string;
  well: string;
  ink: string;
  muted: string;
  inkCard: string;
  inkCardText: string;
  inkCardMuted: string;
  line: string;
  line2: string;
  accent: string;
  accentInk: string;
  up: string;
  upSoft: string;
  down: string;
  downSoft: string;
  warn: string;
  barDefault: string;
  segBg: string;
  segThumb: string;
  tooltipBg: string;
  tooltipText: string;
  cardShadow: string;
  pillShadow: string;
}

const LIGHT_PALETTE: TalmoPalette = {
  mode: 'light',
  bg: '#e5e5e2',
  card: '#f2f2f2',
  card2: '#ededed',
  raised: '#fafafa',
  well: '#d8d6d4',
  ink: '#0a0a0a',
  muted: '#575655',
  inkCard: '#050505',
  inkCardText: '#f2f2f2',
  inkCardMuted: '#a4a4a4',
  line: 'rgba(8, 8, 8, 0.09)',
  line2: 'rgba(8, 8, 8, 0.16)',
  accent: '#0a0a0a',
  accentInk: '#fafafa',
  up: '#1f7a4c',
  upSoft: 'rgba(31, 122, 76, 0.12)',
  down: '#c0392b',
  downSoft: 'rgba(192, 57, 43, 0.12)',
  warn: '#b7791f',
  barDefault: '#a8a6a4',
  segBg: '#e8e8e6',
  segThumb: '#fafafa',
  tooltipBg: '#080808',
  tooltipText: '#f2f2f2',
  cardShadow: '0 1px 2px rgba(0, 0, 0, 0.06), 0 14px 30px -20px rgba(0, 0, 0, 0.16)',
  pillShadow: '0 1px 2px rgba(0, 0, 0, 0.06), 0 10px 24px -16px rgba(0, 0, 0, 0.18)',
};

const DARK_PALETTE: TalmoPalette = {
  mode: 'dark',
  bg: '#0d0d0d',
  card: '#161616',
  card2: '#1c1c1c',
  raised: '#262626',
  well: '#2b2b2b',
  ink: '#e0e0e0',
  muted: '#a4a4a4',
  inkCard: '#050505',
  inkCardText: '#e0e0e0',
  inkCardMuted: '#a4a4a4',
  line: 'rgba(255, 255, 255, 0.08)',
  line2: 'rgba(255, 255, 255, 0.15)',
  accent: '#e0e0e0',
  accentInk: '#0a0a0a',
  up: '#7fc79b',
  upSoft: 'rgba(127, 199, 155, 0.14)',
  down: '#f08a80',
  downSoft: 'rgba(240, 138, 128, 0.14)',
  warn: '#e0b05c',
  barDefault: '#8a8a8a',
  segBg: '#1c1c1c',
  segThumb: '#2a2a2a',
  tooltipBg: '#e0e0e0',
  tooltipText: '#080808',
  cardShadow: '0 1px 2px rgba(0, 0, 0, 0.4), 0 14px 30px -20px rgba(0, 0, 0, 0.85)',
  pillShadow: '0 1px 2px rgba(0, 0, 0, 0.4), 0 14px 30px -20px rgba(0, 0, 0, 0.85)',
};

const THEME_STORAGE_KEY = 'service_go_theme_v1';
const ACCENT_STORAGE_KEY = 'service_go_accent_v1';

interface ThemeOrigin {
  x: number;
  y: number;
}

interface ThemeContextValue {
  mode: ThemeMode;
  accentPreset: AccentPreset;
  colors: TalmoPalette;
  toggleTheme: (origin?: ThemeOrigin) => void;
  setAccentPreset: (preset: AccentPreset) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
      } catch {
        return 'light';
      }
    }
    return 'light';
  });
  const [accentPreset, setAccentPresetState] = useState<AccentPreset>(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY);
        if (saved === 'cobalt' || saved === 'amber' || saved === 'mono') return saved;
      } catch {
        return 'cobalt';
      }
    }
    return 'cobalt';
  });

  useEffect(() => {
    storage
      .getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark') setMode(saved);
      })
      .catch(() => {});
    storage
      .getItem(ACCENT_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'cobalt' || saved === 'amber' || saved === 'mono') {
          setAccentPresetState(saved);
        }
      })
      .catch(() => {});
  }, []);

  const setAccentPreset = useCallback((preset: AccentPreset) => {
    setAccentPresetState(preset);
    storage.setItem(ACCENT_STORAGE_KEY, preset).catch(() => {});
  }, []);

  const toggleTheme = useCallback((origin?: ThemeOrigin) => {
    const applyNext = () => {
      setMode((prev) => {
        const next = prev === 'light' ? 'dark' : 'light';
        storage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
        return next;
      });
    };

    if (
      Platform.OS === 'web' &&
      typeof document !== 'undefined' &&
      typeof (document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }).startViewTransition === 'function'
    ) {
      const x = origin?.x ?? window.innerWidth - 140;
      const y = origin?.y ?? 40;
      const endRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );

      const docWithVt = document as Document & {
        startViewTransition: (cb: () => void) => { ready: Promise<void> };
      };
      const transition = docWithVt.startViewTransition(() => {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { flushSync } = require('react-dom') as { flushSync: (fn: () => void) => void };
        flushSync(() => {
          applyNext();
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 460,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              pseudoElement: '::view-transition-new(root)',
            }
          );
        })
        .catch(() => {});
      return;
    }

    applyNext();
  }, []);

  const baseColors = mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
  const presetColors = ACCENT_PRESETS[accentPreset][mode];
  const colors: TalmoPalette = {
    ...baseColors,
    accent: presetColors.accent,
    accentInk: presetColors.accentInk,
  };

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      if (!document.getElementById('urbanist-font-link')) {
        const link = document.createElement('link');
        link.id = 'urbanist-font-link';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Urbanist:wght@500;600;700;800&display=swap';
        document.head.appendChild(link);
      }
      if (!document.getElementById('talmo-global-styles')) {
        const style = document.createElement('style');
        style.id = 'talmo-global-styles';
        style.textContent = `
          :root {
            --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
            --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
            --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
          }
          html, body {
            font-family: "Urbanist", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
            font-variant-numeric: tabular-nums;
            -webkit-font-smoothing: antialiased;
            transition: background-color 240ms var(--ease-out), color 240ms var(--ease-out);
          }
          body, input, textarea, button, select {
            font-family: "Urbanist", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
          }
          input, textarea, select {
            outline: none;
          }
          input:focus, textarea:focus, select:focus {
            outline: none;
          }
          ::view-transition-old(root),
          ::view-transition-new(root) {
            animation: none;
            mix-blend-mode: normal;
          }
          [role="button"], [role="tab"] {
            transition: transform 160ms var(--ease-out), opacity 150ms ease, background-color 150ms ease, border-color 150ms ease;
            cursor: pointer;
          }
          [role="button"]:active {
            transform: scale(0.97);
          }
          @media (hover: none) {
            [role="button"], [role="tab"] {
              transition: transform 150ms var(--ease-out), opacity 150ms ease;
            }
          }
          @media (prefers-reduced-motion: reduce) {
            html, body {
              transition: background-color 150ms ease, color 150ms ease;
            }
            [role="button"], [role="tab"] {
              transition: opacity 150ms ease, background-color 150ms ease, border-color 150ms ease;
            }
            [role="button"]:active {
              transform: none;
            }
          }
        `;
        document.head.appendChild(style);
      }
      if (!document.querySelector('meta[name="description"]')) {
        const metaDesc = document.createElement('meta');
        metaDesc.name = 'description';
        metaDesc.content =
          'Service Go — find trusted local plumbers, electricians, IT technicians, cleaners, and handymen across Uzbekistan.';
        document.head.appendChild(metaDesc);
      }
      if (!document.querySelector('meta[property="og:title"]')) {
        const ogTitle = document.createElement('meta');
        ogTitle.setAttribute('property', 'og:title');
        ogTitle.content = 'Service Go — Local Services & Pros in Uzbekistan';
        document.head.appendChild(ogTitle);
      }
      if (!document.querySelector('meta[property="og:description"]')) {
        const ogDesc = document.createElement('meta');
        ogDesc.setAttribute('property', 'og:description');
        ogDesc.content =
          'Find verified plumbers, electricians, IT technicians, and home cleaners across all 14 regions of Uzbekistan.';
        document.head.appendChild(ogDesc);
      }
      if (!document.getElementById('servicego-jsonld')) {
        const ld = document.createElement('script');
        ld.id = 'servicego-jsonld';
        ld.type = 'application/ld+json';
        ld.textContent = JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'Service Go',
          url: 'https://servicego-delta.vercel.app',
          description:
            'Local services marketplace connecting clients and specialists across Uzbekistan.',
          inLanguage: ['uz', 'ru', 'en'],
        });
        document.head.appendChild(ld);
      }
      const gaId = process.env.EXPO_PUBLIC_GA_MEASUREMENT_ID;
      if (gaId && !document.getElementById('servicego-ga4')) {
        const gaScript = document.createElement('script');
        gaScript.id = 'servicego-ga4';
        gaScript.async = true;
        gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
        document.head.appendChild(gaScript);

        const gaInline = document.createElement('script');
        gaInline.id = 'servicego-ga4-init';
        gaInline.textContent = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(gaId)});`;
        document.head.appendChild(gaInline);
      }
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        document.documentElement.dataset.theme = colors.mode;
        document.documentElement.style.backgroundColor = colors.bg;
      }
      document.body.style.backgroundColor = colors.bg;
      document.body.style.color = colors.ink;
    }
  }, [colors.bg, colors.ink, colors.mode]);

  return (
    <ThemeContext.Provider value={{ mode, accentPreset, colors, toggleTheme, setAccentPreset }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useThemeMode() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeMode must be used inside ThemeModeProvider');
  return ctx;
}

