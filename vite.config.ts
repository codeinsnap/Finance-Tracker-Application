import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { mockInvestmentsApiPlugin } from './mock/investmentsApiPlugin.ts'
import { mockEarningsApiPlugin } from './mock/earningsApiPlugin.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), mockInvestmentsApiPlugin(), mockEarningsApiPlugin()],
})
