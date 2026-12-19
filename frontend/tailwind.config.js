export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
      },
      colors: {
        brand: '#2A7358',
        navy: '#162621',
        ink: '#162621',
        muted: '#52665E',
        sage: { DEFAULT: '#3A9D76', ink: '#23704F' },
        watch: { DEFAULT: '#D99B26', ink: '#85570A' },
        coral: { DEFAULT: '#E07A47', ink: '#A4471C' },
        crimson: { DEFAULT: '#D14B5A', ink: '#A8293A' },
      },
      borderRadius: { card: '20px', tile: '16px' },
    },
  },
  plugins: [],
};
