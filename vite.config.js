import { defineConfig } from 'vite';

export default defineConfig({
  // Set base to '/<repo-name>/' if deploying to GitHub Pages project site.
  base: './',
  build: {
    target: 'es2020'
  }
});
