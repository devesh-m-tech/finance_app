import Storage from './storage';

export interface PendingSyncItem {
  id: string;
  type: 'PAYMENT' | 'CUSTOMER' | 'VISIT' | 'LOAN' | 'DOCUMENT' | 'HANDOVER' | 'EXPENSE';
  payload: any;
  createdAt: string;
  status: 'PENDING' | 'SYNCING' | 'FAILED';
  error?: string;
  retryCount: number;
}

const QUEUE_STORAGE_KEY = '@shri_amudha_sync_queue_v1';

export class OfflineSyncQueue {
  /**
   * Retrieves all items currently pending in the offline queue.
   */
  static async getQueue(): Promise<PendingSyncItem[]> {
    try {
      const data = await Storage.getItem(QUEUE_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  /**
   * Enqueues an offline action (e.g. payment collection performed without network).
   */
  static async enqueue(type: PendingSyncItem['type'], payload: any): Promise<PendingSyncItem> {
    const queue = await this.getQueue();
    const item: PendingSyncItem = {
      id: `SYNC-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type,
      payload,
      createdAt: new Date().toISOString(),
      status: 'PENDING',
      retryCount: 0,
    };

    queue.push(item);
    await Storage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    return item;
  }

  /**
   * Removes an item from the queue after successful server sync.
   */
  static async remove(id: string): Promise<void> {
    const queue = await this.getQueue();
    const filtered = queue.filter((item) => item.id !== id);
    await Storage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(filtered));
  }

  /**
   * Updates an item's status and error description.
   */
  static async updateStatus(id: string, status: PendingSyncItem['status'], error?: string): Promise<void> {
    const queue = await this.getQueue();
    const item = queue.find((i) => i.id === id);
    if (item) {
      item.status = status;
      if (error) item.error = error;
      if (status === 'FAILED') item.retryCount += 1;
      await Storage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
    }
  }

  /**
   * Counts pending offline items.
   */
  static async getPendingCount(): Promise<number> {
    const queue = await this.getQueue();
    return queue.filter((i) => i.status === 'PENDING' || i.status === 'FAILED').length;
  }

  /**
   * Processes pending sync items against the backend API
   */
  static async processQueue(api: any): Promise<{ synced: number; failed: number }> {
    const queue = await this.getQueue();
    let synced = 0;
    let failed = 0;

    for (const item of queue) {
      if (item.status === 'SYNCING') continue;
      try {
        await this.updateStatus(item.id, 'SYNCING');
        let res: any;
        if (item.type === 'PAYMENT') {
          res = await api.post('/payments', item.payload);
        } else if (item.type === 'CUSTOMER') {
          res = await api.post('/customers', item.payload);
        } else if (item.type === 'LOAN') {
          res = await api.post('/loans', item.payload);
        } else if (item.type === 'HANDOVER') {
          res = await api.post('/handover/submit', item.payload);
        } else if (item.type === 'EXPENSE') {
          res = await api.post('/expenses', item.payload);
        }

        if (res && (res.success || res.data || res.id || res._id)) {
          await this.remove(item.id);
          synced++;
        } else {
          await this.updateStatus(item.id, 'FAILED', res?.error?.message || 'Server rejected');
          failed++;
        }
      } catch (err: any) {
        await this.updateStatus(item.id, 'FAILED', err.message);
        failed++;
      }
    }

    return { synced, failed };
  }
}
