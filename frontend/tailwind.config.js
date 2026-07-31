/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        amoled: {
          bg: '#000000',
          card: '#09090b',
          border: '#18181b',
        },
        premium: {
          dark: '#0a0a0c',
          cardDark: 'rgba(15, 15, 20, 0.7)',
          purple: '#8b5cf6',
          blue: '#3b82f6',
          green: '#10b981',
          rose: '#f43f5e',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
