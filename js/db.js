/**
 * DuckGPT Local Series 1.0 — IndexedDB Persistence Layer
 * Stores structured application data and FileSystemDirectoryHandle references
 * via IndexedDB structured cloning (never JSON.stringify on directory handles).
 */

const DuckGPTDB = (() => {
  'use strict';

  const DB_NAME = 'DuckGPT_LocalSeries_1_0';
  const DB_VERSION = 1;
  let dbInstance = null;

  function open() {
    if (dbInstance) return Promise.resolve(dbInstance);

    return new Promise((resolve, reject) => {
      if (!('indexedDB' in window)) {
        reject(new Error('IndexedDB is not supported in this browser.'));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('workspaces')) {
          db.createObjectStore('workspaces', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('directoryHandles')) {
          db.createObjectStore('directoryHandles', { keyPath: 'workspaceId' });
        }
        if (!db.objectStoreNames.contains('conversations')) {
          db.createObjectStore('conversations', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('agents')) {
          db.createObjectStore('agents', { keyPath: 'id' });
        }
      };

      request.onsuccess = (event) => {
        dbInstance = event.target.result;
        resolve(dbInstance);
      };

      request.onerror = () => {
        reject(request.error || new Error('Failed to open IndexedDB.'));
      };
    });
  }

  async function getAll(storeName) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function getByKey(storeName, key) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function put(storeName, value) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(value);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function remove(storeName, key) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  }

  async function clearAllStores() {
    const db = await open();
    const stores = ['settings', 'workspaces', 'directoryHandles', 'conversations', 'agents'];
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, 'readwrite');
      stores.forEach((s) => tx.objectStore(s).clear());
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  // Structured cloning storage for FileSystemDirectoryHandle
  async function saveDirectoryHandle(workspaceId, dirHandle) {
    if (!dirHandle) return;
    await put('directoryHandles', {
      workspaceId,
      handle: dirHandle,
      savedAt: Date.now()
    });
  }

  async function getDirectoryHandle(workspaceId) {
    const record = await getByKey('directoryHandles', workspaceId);
    return record ? record.handle : null;
  }

  async function deleteDirectoryHandle(workspaceId) {
    await remove('directoryHandles', workspaceId);
  }

  return {
    open,
    getAll,
    getByKey,
    put,
    remove,
    clearAllStores,
    saveDirectoryHandle,
    getDirectoryHandle,
    deleteDirectoryHandle
  };
})();
