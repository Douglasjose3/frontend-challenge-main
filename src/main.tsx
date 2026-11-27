import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import './styles.css'
import './components/Header/Header.css'
import { routeTree } from './routes/tree'
import './responsive.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false } },
})
const router = createRouter({ routeTree })
declare module '@tanstack/react-router' { interface Register { router: typeof router } }

async function start() {
  if (import.meta.env.VITE_USE_MOCKS === 'true') {
    const { worker } = await import('./mocks/browser')
    await worker.start({ onUnhandledRequest: 'bypass' })
  }
  const { connectMarketEvents } = await import('./lib/realtime')
  const disconnect = connectMarketEvents(queryClient)
  import.meta.hot?.dispose(disconnect)
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <QueryClientProvider client={queryClient}><RouterProvider router={router} /></QueryClientProvider>
    </React.StrictMode>,
  )
}

void start()
