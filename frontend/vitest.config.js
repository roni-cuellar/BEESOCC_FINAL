import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// Configura la ejecucion de las pruebas del frontend
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.{js,jsx}'],
    clearMocks: true,
    restoreMocks: true,
  },
})
