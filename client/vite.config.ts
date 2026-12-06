import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { serviceWorker } from './sw-plugin';

// Emoji and logo, shared with the bot
const publicDir = resolve(__dirname, '../assets');

/** The fonts nearly every screen uses: the display font's bold and the body font. */
const PRELOAD_FONTS = ['chakra-petch-latin-700-normal.woff2', 'jetbrains-mono-latin-wght-normal.woff2'];

/**
 * Preloads PRELOAD_FONTS, so they start with the page instead of once the CSS has been read.
 * The built names are hashed, so they're looked up in the bundle. Build only.
 */
function preloadFonts(): Plugin {
    return {
        name: 'deadline-preload-fonts',
        apply: 'build',
        transformIndexHtml: {
            order: 'post',
            handler(_html, { bundle }) {
                const files = Object.values(bundle ?? {}).filter((f) => f.type === 'asset');
                return PRELOAD_FONTS.map((font) => {
                    const file = files.find((f) => [...(f.names ?? []), ...(f.originalFileNames ?? [])].some((n) => n.endsWith(font)));
                    if (!file) throw new Error(`preloadFonts: ${font} isn't in the build`);
                    return { tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file.fileName}`, crossorigin: '' }, injectTo: 'head' as const };
                });
            },
        },
    };
}

export default defineConfig({
    root: __dirname,
    plugins: [react(), tailwindcss(), serviceWorker({ publicDir }), preloadFonts()],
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
