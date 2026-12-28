/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FAF9F6',
        surface: '#FFFFFF',
        ink: '#191919',
        muted: '#626262',
        accent: {
          DEFAULT: '#176B52',
          hover: '#10513E',
          soft: '#E8F0EC',
        },
        line: '#E5E5E0',
        sand: '#F3EFE6',
        danger: {
          DEFAULT: '#B42318',
          soft: '#FDF1EF',
        },
      },
      fontFamily: {
        display: ['"Playfair Display Variable"', '"Playfair Display"', 'Georgia', 'serif'],
        sans: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4 Variable"', '"Source Serif 4"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(25, 25, 25, 0.04), 0 10px 28px -20px rgba(25, 25, 25, 0.22)',
        lift: '0 20px 44px -26px rgba(25, 25, 25, 0.38)',
      },
      maxWidth: {
        site: '1240px',
        reading: '720px',
      },
    },
  },
  plugins: [],
};
