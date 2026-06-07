import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        vault: {
          bg: '#0b0f15',
          panel: '#121823',
          edge: '#1f2937',
          ink: '#e5e7eb',
          muted: '#9ca3af',
          accent: '#f5b301',
        },
      },
    },
  },
  plugins: [],
};

export default config;
