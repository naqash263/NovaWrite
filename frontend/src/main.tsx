import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './index.css'
import App from './App.tsx'
import { firstPageReady } from './firstPage'

// The service worker is registered by vite-plugin-pwa's injected registerSW.js.

// A lazy chunk can fail to load after a deploy (old page, new files) or on a flaky
// connection. Reload once to pick up the current index.html instead of leaving a broken
// page; the session flag stops a reload loop when the network is really down.
window.addEventListener('vite:preloadError', (event) => {
  const key = 'chunk-reload-at'
  let last = 0
  try { last = Number(sessionStorage.getItem(key)) || 0 } catch { /* storage blocked */ }
  if (Date.now() - last < 60_000) return
  try { sessionStorage.setItem(key, String(Date.now())) } catch { /* storage blocked */ }
  event.preventDefault()
  window.location.reload()
})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        return failureCount < 2;
      },
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (was cacheTime)
      refetchOnReconnect: 'always',
      refetchIntervalInBackground: false,
      // Enable background refetch for critical data
      refetchInterval: false,
    },
    mutations: {
      retry: (failureCount, error: any) => {
        // Don't retry mutations on client errors
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
})

// Pages that arrive with their first view keep it until their code is here
const firstViewShown = document.querySelector('[data-first-view]') ? firstPageReady(window.location.pathname) : null

const start = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>,
  )

if (firstViewShown) void firstViewShown.then(start)
else start()
