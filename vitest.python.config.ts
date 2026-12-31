import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    include: ['scripts/verify-generated-python.ts'],
    environment: 'node',
    globals: true,
  },
});
