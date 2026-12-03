import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { serviceWorker } from './sw-plugin';

// Emoji and logo, shared with the bot
const publicDir = resolve(__dirname, '../assets');

export default defineConfig({
    root: __dirname,
    plugins: [react(), tailwindcss(), serviceWorker({ publicDir })],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src'),
            '@shared': resolve(__dirname, '../src/shared'),
        },
    },
    publicDir,
    build: {
        outDir: resolve(__dirname, '../dist/client'),
        emptyOutDir: true,
        chunkSizeWarningLimit: 800,
    },
});
