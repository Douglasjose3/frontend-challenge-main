import { ws } from 'msw'
import { toSocketIo } from '@mswjs/socket.io-binding'
import type { MarketEvent } from '../lib/realtime'

const endpoint = new URL('/market-events/', window.location.href)
endpoint.protocol = endpoint.protocol === 'https:' ? 'wss:' : 'ws:'
const link = ws.link(endpoint.href)
const clients = new Map<string, {
  send: (name: string, event: MarketEvent) => void
  close: () => void
}>()

export const marketSocketHandler = link.addEventListener('connection', (connection) => {
  const { client } = connection
  const socket = toSocketIo(connection)
  clients.set(client.id, {
    send: (name, event) => socket.client.emit(name, event),
    close: () => client.close(1012, 'Simulated interruption'),
  })
  const heartbeat = window.setInterval(() => client.send('2'), 25_000)
  client.addEventListener('close', () => {
    window.clearInterval(heartbeat)
    clients.delete(client.id)
  })
})

export function publishMarketEvent(name: 'nft.updated' | 'order.updated', event: MarketEvent) {
  for (const client of clients.values()) client.send(name, event)
}

export function disconnectMarketClients() {
  for (const client of clients.values()) client.close()
}
