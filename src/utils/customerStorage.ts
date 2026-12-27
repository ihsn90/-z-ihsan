import { CustomerServiceRecord } from '../types/boiler';
import { safeReadStorage, safeWriteStorage } from './boilerUtils';

const DB_NAME = 'kombiklavuz_customers_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'records';
const FALLBACK_STORAGE_KEY = 'kombiklavuz_customers_fallback_v1';

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      fn();
    };
    const timer = window.setTimeout(() => {
      finish(() => reject(new Error('IndexedDB open timeout')));
    }, 2500);
    let request: IDBOpenDBRequest;
    try {
      request = window.indexedDB.open(DB_NAME, DB_VERSION);
    } catch (err) {
      finish(() => reject(err));
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onblocked = () => {
      finish(() => reject(new Error('IndexedDB blocked')));
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      finish(() => resolve(request.result));
    };
    request.onerror = () =>
      finish(() => reject(request.error ?? new Error('IndexedDB open error')));
  });
}

export async function loadCustomerRecords(): Promise<CustomerServiceRecord[]> {
  try {
    const db = await openDatabase();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result as CustomerServiceRecord[]) ?? [];
        list.sort((a, b) => {
          const dateDiff = b.serviceDate.localeCompare(a.serviceDate);
          return dateDiff !== 0 ? dateDiff : b.updatedAt.localeCompare(a.updatedAt);
        });
        resolve(list);
      };
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return safeReadStorage<CustomerServiceRecord[]>(FALLBACK_STORAGE_KEY, []);
  }
}

export async function saveCustomerRecord(record: CustomerServiceRecord): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(record);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const current = safeReadStorage<CustomerServiceRecord[]>(FALLBACK_STORAGE_KEY, []);
    const next = [record, ...current.filter((item) => item.id !== record.id)];
    safeWriteStorage(FALLBACK_STORAGE_KEY, next);
  }
}

export async function deleteCustomerRecord(recordId: string): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(recordId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const current = safeReadStorage<CustomerServiceRecord[]>(FALLBACK_STORAGE_KEY, []);
    safeWriteStorage(
      FALLBACK_STORAGE_KEY,
      current.filter((item) => item.id !== recordId)
    );
  }
}

export async function bulkSaveCustomerRecords(
  records: CustomerServiceRecord[]
): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const rec of records) {
        store.put(rec);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    const current = safeReadStorage<CustomerServiceRecord[]>(FALLBACK_STORAGE_KEY, []);
    const map = new Map(current.map((item) => [item.id, item]));
    for (const rec of records) {
      map.set(rec.id, rec);
    }
    safeWriteStorage(FALLBACK_STORAGE_KEY, Array.from(map.values()));
  }
}

/**
 * Resizes and compresses an uploaded image file to a compact JPEG data URL
 * so field photos stay crisp and load fast offline.
 */
export function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Dosya okunamadı.'));
    reader.onload = () => {
      const rawUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawUrl) {
        reject(new Error('Görsel verisi boş.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Görsel işlenemedi.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}
