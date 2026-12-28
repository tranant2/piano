/* Own songs are kept in this browser's database. Nothing else opens it.
   The names must never change, or people lose their songs. */
(() => {
  const DATABASE = 'piano';
  const STORE = 'pdf';
  const PREFIX = 'song:';

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /* Runs one piece of work on the store. It is only done when the whole transaction is done:
     a full disk can still refuse a record after the request itself went well. */
  async function useStore(mode, work) {
    const database = await openDatabase();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE, mode);
        const request = work(transaction.objectStore(STORE));
        transaction.oncomplete = () => resolve(request.result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }

  /* All own songs: {id: record} */
  async function all() {
    const songs = {};
    await useStore('readonly', store => {
      const request = store.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const key = String(cursor.key);
        if (key.startsWith(PREFIX)) songs[key.slice(PREFIX.length)] = cursor.value;
        cursor.continue();
      };
      return request;
    });
    return songs;
  }

  async function put(id, record) {
    await useStore('readwrite', store => store.put(record, PREFIX + id));
  }

  async function remove(id) {
    await useStore('readwrite', store => store.delete(PREFIX + id));
  }

  Core.store = {all, put, remove};
})();
