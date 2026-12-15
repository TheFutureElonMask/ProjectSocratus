import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
export default {
  plugins: [
    tailwind(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "MindForge",
        short_name: "MindForge",
        theme_color: "#694dda",
        icons: [{ src: "icon.svg", sizes: "any", type: "image/svg+xml" }],
      },
      workbox: {
        globPatterns: ["**/*.{html,css,js,svg,woff2,woff,ttf}"],
        maximumFileSizeToCacheInBytes: 5000000,
      },
    }),
  ],
};
