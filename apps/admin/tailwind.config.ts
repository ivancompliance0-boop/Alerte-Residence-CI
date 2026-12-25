import type { Config } from 'tailwindcss';

// Palette reprise du site public pour garder une identité visuelle cohérente.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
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
        ivory: {
          50: '#FFFBEB',
          100: '#FFF3C4',
          300: '#FFD65C',
          400: '#FFC633',
          500: '#F5B400',
          700: '#B37D00',
        },
        coast: {
          50: '#FDF0EF',
          100: '#FADAD8',
          200: '#F2B4B1',
          500: '#D94F4F',
          600: '#C23B3B',
          700: '#9E2F2F',
          800: '#7A2424',
        },
      },
      fontFamily: {
        sans: ['system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
};

export default config;
