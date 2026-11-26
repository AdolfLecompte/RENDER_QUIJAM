import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { defineConfig } from 'vite'

// WebXR needs a secure context, so the dev server runs over HTTPS
export default defineConfig({
  plugins: [react(), basicSsl()],
})
