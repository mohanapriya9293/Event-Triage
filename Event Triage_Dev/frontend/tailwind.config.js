/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'jl-blue': '#0D3443',
        'jl-text': '#5F5F5E',
      }
    },
  },
  plugins: [],
}