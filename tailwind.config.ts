import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B1F4B",
          50: "#EEF2FA",
          100: "#D5E0F3",
          800: "#0F2A66",
          900: "#0B1F4B",
          950: "#071433",
        },
        skybrand: {
          DEFAULT: "#19A7E8",
          50: "#E8F7FE",
          100: "#CEEEFC",
          500: "#19A7E8",
          600: "#0E8BC7",
        },
        redbrand: {
          DEFAULT: "#E50914",
          50: "#FDECEC",
          600: "#E50914",
          700: "#C40711",
        },
        surface: "#F4F7FB",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        heading: ["var(--font-poppins)", "system-ui", "sans-serif"],
        script: ["var(--font-caveat)", "cursive"],
      },
      boxShadow: {
        soft: "0 10px 30px -5px rgba(11, 31, 75, 0.10)",
        card: "0 20px 50px -12px rgba(11, 31, 75, 0.18)",
      },
      keyframes: {
        fadeUp: {
          "0%":   { opacity: "0", transform: "translateY(18px) translateZ(0)" },
          "100%": { opacity: "1", transform: "translateY(0) translateZ(0)" },
        },
      },
      animation: {
        fadeUp: "fadeUp 0.5s ease both",
      },
    },
  },
  plugins: [],
};
export default config;
