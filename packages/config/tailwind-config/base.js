/** @type {import('tailwindcss').Config} */
const config = {
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#4f46e5",
          foreground: "#f8fafc",
        },
        secondary: {
          DEFAULT: "#64748b",
          foreground: "#f8fafc",
        },
        accent: {
          DEFAULT: "#0d9488",
          foreground: "#f0fdfa",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans, ui-sans-serif)", "system-ui", "sans-serif"],
      },
      screens: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1536px",
      },
    },
  },
  plugins: [],
};

export default config;
