/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#071114',
        night: '#0c171c',
        panel: '#13272c',
        line: '#284046',
        cream: '#f5ead3',
        sand: '#cdbb95',
        gold: '#d9ad59',
        sage: '#73a792',
        coral: '#dc8b72',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        arabic: ['Amiri', 'serif'],
      },
      boxShadow: {
        glow: '0 16px 60px rgba(0,0,0,.28)',
      }
    }
  },
  plugins: []
}
