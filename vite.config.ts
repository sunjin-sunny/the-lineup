import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// TOP TURN 12.1: local dev must serve from the root path ("/"), but a
// GitHub Pages *project* site (github.com/<user>/the-lineup) is served
// from "/the-lineup/", not "/".
// TOP TURN 14.0: that "/the-lineup/" prefix is GitHub-Pages-specific, not
// build-specific — Vercel (and any other root-domain host) serves from
// "/", same as local dev. VITE_DEPLOY_TARGET is set to "github-pages"
// only by .github/workflows/deploy.yml's Build step; it's absent for
// `vite build` run locally, on Vercel, or anywhere else, so those all
// correctly default to "/". If this repo ever moves off GitHub Pages
// project-site hosting entirely, delete the branch and the workflow's env
// var together rather than changing the default.
export default defineConfig(({ command }) => ({
  base:
    command === 'build' && process.env.VITE_DEPLOY_TARGET === 'github-pages'
      ? '/the-lineup/'
      : '/',
  plugins: [react()],
}))
