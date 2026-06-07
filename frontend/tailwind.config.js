/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html','./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary:  { DEFAULT:'#1a3a5c', light:'#2563a8', dark:'#112642' },
        accent:   { DEFAULT:'#e8a020', light:'#fcd34d' },
      },
      fontFamily: {
        sans: ['Inter','system-ui','sans-serif'],
        mono: ['JetBrains Mono','monospace'],
      },
      boxShadow: {
        card:  '0 1px 3px rgba(0,0,0,0.08)',
        modal: '0 20px 60px rgba(0,0,0,0.2)',
      }
    },
  },
  plugins: [],
}
