import { Response } from 'express';

export type SyncEventType =
  | 'catalog.updated'
  | 'order.created'
  | 'order.updated'
  | 'payment.updated'
  | 'review.updated'
  | 'settings.updated'
  | 'notification.created';

interface SseClient {
  id: string;
  res: Response;
  isAdmin: boolean;
}

class EventBus {
  private clients = new Map<string, SseClient>();

  addClient(id: string, res: Response, isAdmin: boolean) {
    this.clients.set(id, { id, res, isAdmin });
  }

  removeClient(id: string) {
    this.clients.delete(id);
  }

  broadcast(event: SyncEventType, payload: Record<string, unknown>, adminOnly = false) {
    const data = JSON.stringify({ event, payload, timestamp: new Date().toISOString() });
    for (const client of this.clients.values()) {
      if (adminOnly && !client.isAdmin) continue;
      try {
        client.res.write(`event: ${event}\n`);
        client.res.write(`data: ${data}\n\n`);
      } catch {
        this.clients.delete(client.id);
      }
    }
  }
}

export const eventBus = new EventBus();
