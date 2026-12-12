import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import fs from 'fs'
const inline = process.env.INLINE === '1' // single-file preview build (model embedded)
export default defineConfig({
  plugins: [react()], base: './', publicDir: inline ? false : 'public',
  define: { __MODEL__: JSON.stringify(inline ? 'data:model/gltf-binary;base64,' + fs.readFileSync('public/gorilla.glb').toString('base64') : './gorilla.glb') },
  build: { outDir: inline ? 'dist-preview' : 'dist', assetsInlineLimit: 0 }
})
