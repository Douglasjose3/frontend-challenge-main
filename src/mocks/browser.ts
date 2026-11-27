import { setupWorker } from 'msw/browser'
import { handlers } from './handlers'

import { marketSocketHandler } from './realtime'

export const worker = setupWorker(...handlers, marketSocketHandler)
