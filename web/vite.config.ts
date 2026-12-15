import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// npm run web      -> API on this machine (api/gateway.ts)
// npm run web:aws  -> the real API Gateway in AWS
const LOCAL = 'http://localhost:3001';
const AWS = 'https://9sw54zhjmc.execute-api.eu-north-1.amazonaws.com';

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    // /api requests go to API Gateway, Vite serves everything else.
    // In AWS, CloudFront splits requests the same way:
    // /api/* -> API Gateway, everything else -> files from S3.
    proxy: { '/api': { target: mode === 'aws' ? AWS : LOCAL, changeOrigin: true } },
  },
}));
