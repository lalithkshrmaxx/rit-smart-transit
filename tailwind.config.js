/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        rit: { blue: '#1a56db', dark: '#0f172a' },
      },
    },
  },
  plugins: [],
};
