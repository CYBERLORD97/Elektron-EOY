/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#001B16',
        deepbg: '#00150F',
        forest: '#003B2D',
        pine: '#06402F',
        moss: '#0A4A36',
        gold: '#B99A55',
        goldlight: '#D9C08A',
        goldpale: '#EAD9AE',
        ivory: '#F1E8D8',
        parchment: '#E9DEC9',
        brandteal: '#168F82',
        logoorange: '#E78B32',
        ink: '#12211C',
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Montserrat', 'system-ui', 'sans-serif'],
      },
      letterSpacing: {
        widest2: '0.35em',
      },
      boxShadow: {
        luxe: '0 24px 60px -24px rgba(0,0,0,0.65)',
        card: '0 10px 34px -12px rgba(0,27,22,0.35)',
      },
    },
  },
  plugins: [],
};
