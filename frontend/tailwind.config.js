/** @type {import('tailwindcss').Config} */

// One accent. The site was built with Tailwind's `blue`, so the brand colour replaces that ramp
// and every page, tool and admin screen follows. `sky` is the same hue for use on dark.
const petrol = {
  50: '#eff8f8',
  100: '#d6eded',
  200: '#b0dbdc',
  300: '#7dc1c4',
  400: '#459fa5',
  500: '#25828a',
  600: '#146b75',
  700: '#11565f',
  800: '#13464e',
  900: '#143b42',
  950: '#06252b',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        blue: petrol,
        sky: petrol,
        indigo: petrol,
        purple: petrol,
        violet: petrol,
        // Ink, tinted towards the accent so dark sections and text belong together
        slate: { 900: '#10272c', 950: '#082026' },
        // Used only as a highlight, never for text on white
        signal: '#ffbe3d',
      },
      fontFamily: {
        sans: ['"Instrument Sans Variable"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
        display: ['"Bricolage Grotesque Variable"', '"Instrument Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/typography')],
};
