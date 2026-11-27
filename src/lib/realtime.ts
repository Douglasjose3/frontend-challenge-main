import { io } from 'socket.io-client'
import type { QueryClient } from '@tanstack/react-query'

export type MarketEvent = { id: string; resourceId: string; version: number }

export function connectMarketEvents(queryClient: QueryClient) {
  const socket = io({ path: '/market-events', transports: ['websocket'] })
  const versions = new Map<string, number>()

  const invalidate = (...keys: string[][]) => {
    for (const queryKey of keys) void queryClient.invalidateQueries({ queryKey })
  }
  const onEvent = (kind: string, event: MarketEvent, update: () => void) => {
    const key = `${kind}:${event.resourceId}`
    if ((versions.get(key) ?? 0) >= event.version) return
    versions.set(key, event.version)
    update()
  }
  socket.on('connect', () => invalidate(['nfts'], ['cart'], ['orders']))
  socket.on('nft.updated', (event: MarketEvent) => onEvent('nft', event, () => invalidate(['nfts'], ['cart'])))
  socket.on('order.updated', (event: MarketEvent) => onEvent('order', event, () => invalidate(['orders', event.resourceId], ['cart'])))

  return () => {
    socket.removeAllListeners()
    socket.disconnect()
  }
}
