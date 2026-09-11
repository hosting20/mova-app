/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#e6f7f9',
          100: '#c0ecf0',
          200: '#96dfe6',
          300: '#69d1da',
          400: '#3cbdc9',
          500: '#1aa3b3',
          600: '#0c91a4',
          700: '#0a7686',
          800: '#085c68',
          900: '#06424b',
        },
        ink: '#161a16',
        surface: '#eef1ec',
        line: '#eaeee8',
        muted: '#8a9089',
      },
      fontFamily: {
        arabic: ['Cairo', '"Segoe UI"', '"Tahoma"', '"Arial"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
