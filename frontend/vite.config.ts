import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { visualizer } from 'rollup-plugin-visualizer'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'notification-badge.png'],
      manifest: {
        name: 'Naqash Thaheem Portfolio',
        short_name: 'Naqash Portfolio',
        description: 'Professional portfolio showcasing automation workflows, AI solutions, and development expertise',
        theme_color: '#11565f',
        background_color: '#ffffff',
        display: 'browser', // a normal website: browsers do not offer to install it
        scope: '/',
        start_url: '/',
        categories: ['productivity', 'business', 'education'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        // Every navigation is answered with the precached index.html, so every chunk that
        // page imports must be precached in the same revision. Vendor chunks used to be
        // left out and fetched at runtime: when that fetch failed the precached shell could
        // not boot (workbox "no-response" for vendor-*.js). Only lazy editor chunks and images stay out.
        globIgnores: [
          '**/editor-*.js',
          '**/markdown-editor-*.js',
          'prerender/**',
          // 20 MB of pictures; the images-cache rule below stores the ones people actually see
          'images/**',
          // The 3D stage loads after the page and is not needed offline
          '**/scene-*.js',
          // The document converter loads these when it is used
          '**/pdf-*.js',
          '**/pdf.worker*.js',
          '**/mammoth*.js',
        ],
        // Keeps a large startup chunk from being dropped silently by the default limit (2 MiB).
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        // Never answer API, sitemap or file requests with the app shell.
        navigateFallbackDenylist: [/^\/api\//, /^\/sitemap/, /\.[a-z0-9]+$/i],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              }
            }
          },
          {
            urlPattern: /\/api\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'api-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 5 // 5 minutes
              },
              networkTimeoutSeconds: 30, // Increased from 10 to 30 seconds
              cacheableResponse: {
                statuses: [0, 200] // Cache responses including network errors (0)
              }
            }
          },
          // Handle static assets with better error handling
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp|ico)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              }
            }
          },
          // Lazy editor chunks are not precached; cache them on first use
          {
            urlPattern: /assets\/js\/(editor|markdown-editor)-.*\.js$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'vendor-js-cache',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          },
          // Handle other JS and CSS files
          {
            urlPattern: /\.(?:css|js)$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'assets-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              },
              cacheableResponse: {
                statuses: [200]
              }
            }
          }
        ]
      }
    }),
    // Bundle analyzer (only in analysis mode)
    ...(process.env.ANALYZE ? [visualizer({
      filename: 'dist/bundle-analysis.html',
      open: true,
      gzipSize: true,
      brotliSize: true
    })] : [])
  ],
  base: '/',
  define: {
    // Reduce bundle size by defining env variables at build time
    __DEV__: process.env.NODE_ENV === 'development',
    // Define global variables for CommonJS compatibility
    global: 'globalThis'
  },
  server: {
    host: '0.0.0.0',
    port: 3003,
    strictPort: true,
    allowedHosts: true,
    hmr: {
      overlay: false,
      port: 3003,
      host: 'localhost'
    },
    proxy: {
        '/api': {
          target: 'http://127.0.0.1:8001',
          changeOrigin: true,
          secure: false
        }
    }
  },
  build: {
    manifest: true, // read and removed by scripts/prerender.mjs
    outDir: 'dist',
    emptyOutDir: true,
    target: 'esnext',
    minify: 'esbuild',
    cssCodeSplit: true,
    sourcemap: false,
    chunkSizeWarningLimit: 1000, // Increased to 1MB to reduce warnings
    // Optimize chunk splitting for better caching
    rollupOptions: {
      output: {
        // Optimized chunk splitting for better caching and parallel loading
        manualChunks: (id) => {
          // React must never share a chunk with code that imports it back: that cycle leaves
          // React undefined at startup and the page blank. It depends on nothing else here.
          if (
            id.includes('commonjsHelpers') ||
            /node_modules\/(react|react-dom|scheduler|use-sync-external-store)\//.test(id)
          ) {
            return 'react-core';
          }
          // Vite's import helper is needed by every page; on its own it cannot drag a large library in.
          if (id.includes('vite/preload-helper')) return 'react-core';
          // Shared by the 3D scenes; the name keeps it out of the offline download
          if (id.includes('node_modules/three/')) return 'scene-three';
          if (id.includes('node_modules/mammoth/')) return 'mammoth';
          // Everything else follows the dynamic imports, so a page only loads the libraries it uses.
          // Grouping packages by name here used to put 2 MB of editor and PDF code on every page.
          return undefined;
        },
        // Optimize asset naming for better caching
        assetFileNames: (assetInfo) => {
          const name = assetInfo.name || 'asset'
          const info = name.split('.')
          const ext = info[info.length - 1]
          if (/png|jpe?g|svg|gif|tiff|bmp|ico/i.test(ext)) {
            return `assets/images/[name]-[hash][extname]`
          }
          if (/css/i.test(ext)) {
            return `assets/css/[name]-[hash][extname]`
          }
          return `assets/[name]-[hash][extname]`
        },
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js'
      }
    },
    // Optimize CSS
    cssTarget: 'chrome80',
    assetsInlineLimit: 4096,
    // Preload optimization - preload critical chunks for faster initial load
    modulePreload: {
      polyfill: false,
      resolveDependencies: (filename, deps) => {
        // Always preload critical chunks for entry
        if (filename.includes('main') || filename.includes('index')) {
          return deps.filter(dep => 
            dep.includes('react-vendor') ||
            dep.includes('router') ||
            dep.includes('http')
          );
        }
        // For lazy chunks, preload React if not already loaded
        return deps.filter(dep => 
          dep.includes('react-vendor')
        );
      }
    }
  },
  // Optimize dependencies
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      '@tanstack/react-query',
      'axios',
      '@uiw/react-md-editor'
    ]
  },
  // Enable better caching
  esbuild: {
    drop: process.env.NODE_ENV === 'production' ? ['console', 'debugger'] : [],
    legalComments: 'none'
  },
  appType: 'spa'
})
