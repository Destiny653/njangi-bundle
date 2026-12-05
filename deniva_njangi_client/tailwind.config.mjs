import animate from 'tailwindcss-animate';

const tokenColor = (token) => ({ opacityValue }) => {
  const opacity = Number(opacityValue);
  if (!Number.isFinite(opacity)) return `var(--${token})`;
  return `color-mix(in srgb, var(--${token}) ${opacity * 100}%, transparent)`;
};

/** @type {import('tailwindcss').Config} */
const config = {
  darkMode: ['class'],
  content: {
    relative: true,
    files: [
      './app/**/*.{js,ts,jsx,tsx,mdx}',
      './components/**/*.{js,ts,jsx,tsx,mdx}',
      './hooks/**/*.{js,ts,jsx,tsx,mdx}',
      './lib/**/*.{js,ts,jsx,tsx,mdx}',
    ],
  },
  theme: {
    extend: {
      colors: {
        background: tokenColor('background'),
        foreground: tokenColor('foreground'),
        card: {
          DEFAULT: tokenColor('card'),
          foreground: tokenColor('card-foreground'),
        },
        popover: {
          DEFAULT: tokenColor('popover'),
          foreground: tokenColor('popover-foreground'),
        },
        primary: {
          DEFAULT: tokenColor('primary'),
          foreground: tokenColor('primary-foreground'),
        },
        secondary: {
          DEFAULT: tokenColor('secondary'),
          foreground: tokenColor('secondary-foreground'),
        },
        muted: {
          DEFAULT: tokenColor('muted'),
          foreground: tokenColor('muted-foreground'),
        },
        accent: {
          DEFAULT: tokenColor('accent'),
          foreground: tokenColor('accent-foreground'),
        },
        destructive: tokenColor('destructive'),
        border: tokenColor('border'),
        input: tokenColor('input'),
        ring: tokenColor('ring'),
        chart: {
          1: tokenColor('chart-1'),
          2: tokenColor('chart-2'),
          3: tokenColor('chart-3'),
          4: tokenColor('chart-4'),
          5: tokenColor('chart-5'),
        },
        sidebar: {
          DEFAULT: tokenColor('sidebar'),
          foreground: tokenColor('sidebar-foreground'),
          primary: tokenColor('sidebar-primary'),
          'primary-foreground': tokenColor('sidebar-primary-foreground'),
          accent: tokenColor('sidebar-accent'),
          'accent-foreground': tokenColor('sidebar-accent-foreground'),
          border: tokenColor('sidebar-border'),
          ring: tokenColor('sidebar-ring'),
        },
      },
      fontFamily: {
        sans: ['var(--font-outfit)'],
        mono: ['var(--font-geist-mono)'],
      },
      borderRadius: {
        xs: '0.125rem',
        sm: 'calc(var(--radius) - 4px)',
        md: 'calc(var(--radius) - 2px)',
        lg: 'var(--radius)',
        xl: 'calc(var(--radius) + 4px)',
        '2xl': 'calc(var(--radius) + 8px)',
        '3xl': 'calc(var(--radius) + 12px)',
        '4xl': 'calc(var(--radius) + 16px)',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        sm: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
      },
    },
  },
  plugins: [animate],
};

export default config;
