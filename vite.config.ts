import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// TOP TURN 12.1: local dev must serve from the root path ("/"), but a
// future GitHub Pages *project* site (github.com/<user>/the-lineup) is
// served from "/the-lineup/", not "/" — so `base` only switches to that
// prefix for `vite build`, never for `vite dev`. If this ever moves to a
// custom domain or a GitHub Pages *user/org* site instead, change this
// back to '/' for the build too.
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/the-lineup/' : '/',
  plugins: [react()],
}))
