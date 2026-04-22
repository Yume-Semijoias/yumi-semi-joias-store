/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        rg:         '#C4906A',
        'rg-light': '#DDB89A',
        'rg-pale':  '#F0D9CC',
        'rg-dark':  '#9A6A47',
        cream:      '#F5EFE6',
        cream2:     '#EDE4D8',
        parchment:  '#FAF6F0',
        ink:        '#1C1A18',
        ink2:       '#2E2A26',
        muted:      '#7A6F65',
        border:     '#DDD5C8',
      },
      fontFamily: {
        cinzel:   ['Cinzel', 'serif'],
        garamond: ['"EB Garamond"', 'serif'],
        cormorant:['"Cormorant Garamond"', 'serif'],
        sans:     ['"DM Sans"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
