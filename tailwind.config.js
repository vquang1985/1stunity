/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        imperial: {
          ink: '#0d0b14',
          jade: '#152520',
          crimson: '#7a1c1c',
          gold: '#e6b84c',
          parchment: '#f5ebd6',
        },
      },
    },
  },
  plugins: [],
};
