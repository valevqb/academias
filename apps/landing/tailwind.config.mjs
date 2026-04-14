import basePreset from "@gym-platform/config/tailwind-config/base.js";

/** @type {import('tailwindcss').Config} */
export default {
  presets: [basePreset],
  content: [
    "./index.html",
    "./src/**/*.{ts,tsx}",
    "../../packages/ui/src/**/*.{ts,tsx}",
  ],
};
