import daisyui from 'daisyui';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          900: '#172554',
        },
      },
      boxShadow: {
        panel: '0 4px 24px rgba(15, 23, 42, 0.045)',
      },
    },
  },
  plugins: [daisyui],
  daisyui: {
    themes: ['light', 'corporate'],
    darkTheme: 'light',
    logs: false,
  },
};