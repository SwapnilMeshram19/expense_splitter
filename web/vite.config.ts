/**
 * Web app build. The shared layer (../src/domain, ../src/api, ../src/data and a few pure feature
 * helpers) is imported through the same `@/` alias the app uses, so one change shows up in both.
 *
 * Two platform modules are swapped for browser versions (exact-match aliases win over `@/`):
 *   @/lib/supabase -> src/platform/supabase.ts   (localStorage session instead of SecureStore)
 *   @/lib/newId    -> src/platform/newId.ts      (Web Crypto instead of expo-crypto)
 *
 * Anything React Native / Expo that sneaks into the import graph fails the build with the
 * importer's name, instead of bundling megabytes of react-native-web by accident.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig, runnerImport, type Plugin } from 'vite';

const here = path.dirname(fileURLToPath(import.meta.url));
const shared = path.resolve(here, '../src');

const NATIVE_ONLY =
  /^(react-native|react-native-.+|@react-native(-community)?\/.+|expo|expo-.+|@expo\/.+|drizzle-orm)(\/.*)?$/;

function forbidNativeImports(): Plugin {
  return {
    name: 'forbid-native-imports',
    enforce: 'pre',
    resolveId(source, importer) {
      if (NATIVE_ONLY.test(source)) {
        const from = importer ? path.relative(here, importer) : 'unknown';
        this.error(
          `"${source}" is native-only but is imported by ${from}. ` +
            'Keep shared code free of React Native/Expo, or add a browser version under web/src/platform.',
        );
      }
      return null;
    },
  };
}

/**
 * /privacy/ and /terms/ are generated from the shared texts (legal/legalPages.ts): emitted into
 * the build, and served by the dev server so the links work locally too. Loaded through Vite's module
 * runner (TypeScript, shared ../src files) rather than imported by this config.
 */
function legalPages(): Plugin {
  const render = async (): Promise<Record<string, string>> => {
    const { module } = await runnerImport<typeof import('./legal/legalPages')>(
      path.resolve(here, 'legal/legalPages.ts'),
      // Same tsconfig as the main build: without it the shared files pick up the app's tsconfig,
      // which extends expo/tsconfig.base (not installed where only web/ is installed: Cloudflare).
      { configFile: false, logLevel: 'error', root: here, tsconfig: 'tsconfig.json' },
    );
    return module.legalPages();
  };
  return {
    name: 'legal-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = /^\/(privacy|terms)(\/(index\.html)?)?$/.exec((req.url ?? '').split('?')[0]!)?.[1];
        if (!name) return next();
        render().then(
          (pages) => {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(pages[name]);
          },
          (e: unknown) => next(e),
        );
      });
    },
    async generateBundle() {
      for (const [name, source] of Object.entries(await render())) {
        this.emitFile({ type: 'asset', fileName: `${name}/index.html`, source });
      }
    },
  };
}

/**
 * AdSense, when VITE_ADSENSE_CLIENT is set: the site-verification meta tag in index.html and
 * /ads.txt. Nothing at all when it's empty.
 */
function adsense(): Plugin {
  let client = '';
  return {
    name: 'adsense',
    configResolved(config) {
      const value = (config.env.VITE_ADSENSE_CLIENT as string | undefined)?.trim() ?? '';
      client = /^ca-pub-\d{16}$/.test(value) ? value : '';
    },
    transformIndexHtml() {
      return client
        ? [{ tag: 'meta', attrs: { name: 'google-adsense-account', content: client }, injectTo: 'head' }]
        : [];
    },
    generateBundle() {
      if (!client) return;
      this.emitFile({
        type: 'asset',
        fileName: 'ads.txt',
        source: `google.com, ${client.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`,
      });
    },
  };
}

export default defineConfig({
  // One tsconfig for every file, shared ones included. Without it, files in ../src pick up the
  // app's tsconfig, which extends expo/tsconfig.base: not installed in the web-only build.
  tsconfig: 'tsconfig.json',
  plugins: [forbidNativeImports(), react(), legalPages(), adsense()],
  resolve: {
    alias: [
      { find: /^@\/lib\/supabase$/, replacement: path.resolve(here, 'src/platform/supabase.ts') },
      { find: /^@\/lib\/newId$/, replacement: path.resolve(here, 'src/platform/newId.ts') },
      { find: /^@\/(.*)$/, replacement: `${shared}/$1` },
    ],
    // Shared files live outside web/, so Node resolution from them would find the app's copies in
    // ../node_modules. One copy each (React especially: two copies break hooks).
    dedupe: ['react', 'react-dom', '@supabase/supabase-js', 'qrcode-generator'],
  },
  server: {
    port: 5173,
    strictPort: true, // WEB_ORIGINS and Google's JavaScript origins list this exact port
    fs: { allow: [here, shared] },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    // Low-end phones on mobile data: keep the first load small and warn if it grows.
    chunkSizeWarningLimit: 350,
    rolldownOptions: {
      output: {
        // Libraries change rarely: their own long-cached file survives most deploys.
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|wouter)[\\/]/ },
            { name: 'supabase', test: /node_modules[\\/](@supabase|tslib|iceberg-js)[\\/]/ },
          ],
        },
      },
    },
  },
});
