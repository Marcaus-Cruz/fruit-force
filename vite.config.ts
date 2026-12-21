import { defineConfig } from "vite";
import vue from "@vitejs/plugin-vue";

/** The game is also served at marcauscruz.com/fruit-force, so every built URL starts with this path. */
const BASE_PATH = "/fruit-force/";

export default defineConfig({
  base: BASE_PATH,
  plugins: [vue()],
  resolve: {
    alias: {
      "@": "/src",
    },
  },
  server: {
    port: 8080,
  },
});
