import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Tropical Rain — couleur de marque principale
        brand: {
          50: '#E6F2F0',
          100: '#C0E0DB',
          200: '#96CCC3',
          300: '#69B7AB',
          400: '#3D9F8F',
          500: '#1B8677',
          600: '#00695C',
          700: '#00594E',
          800: '#004940',
          900: '#003A33',
          950: '#00241F',
        },
        // Sunglow — couleur d'action (recherche, prix, CTA)
        ivory: {
          50: '#FFFBEB',
          100: '#FFF3C4',
          200: '#FFE694',
          300: '#FFD65C',
          400: '#FFC633',
          500: '#F5B400',
          600: '#D99A00',
          700: '#B37D00',
          800: '#8C6200',
          900: '#664700',
        },
        // Coast Red — accents rares (badges, alertes)
        coast: {
          50: '#FDF0EF',
          100: '#FADAD8',
          200: '#F2B4B1',
          300: '#E88F8B',
          400: '#E37370',
          500: '#D94F4F',
          600: '#C23B3B',
          700: '#9E2F2F',
          800: '#7A2424',
          900: '#571919',
        },
        // Sable — fonds doux qui accompagnent le vert de la marque
        sand: {
          50: '#FBF9F4',
          100: '#F5F1E8',
          200: '#EBE4D5',
          300: '#DDD3BE',
        },
        surface: {
          light: '#FBF9F4',
          card: '#ffffff',
          dark: '#0a0f1d',
          'dark-card': '#111827',
          'dark-border': '#1e293b',
        },
      },
      fontFamily: {
        display: ['"Fraunces Variable"', 'Fraunces', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        enter: 'slideUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'sheet-up': 'sheetUp 0.32s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-subtle': 'pulseSubtle 2.5s infinite ease-in-out',
        'spin-slow': 'spin 12s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        sheetUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.85', transform: 'scale(0.98)' },
        },
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.08)',
        'glass-dark': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        // Ombres sobres : un relief léger plutôt qu'un halo coloré
        glow: '0 6px 20px -8px rgba(0, 73, 64, 0.28)',
        'glow-amber': '0 6px 18px -8px rgba(179, 125, 0, 0.35)',
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px -6px rgba(15, 23, 42, 0.08)',
        'card-hover': '0 2px 4px rgba(15, 23, 42, 0.05), 0 16px 32px -12px rgba(15, 23, 42, 0.18)',
      },
    },
  },
  plugins: [],
};

export default config;
