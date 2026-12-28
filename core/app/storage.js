/* Own songs are kept in this browser's database. Nothing else opens it.
   The names must never change, or people lose their songs.
   The app can be open in two tabs. Every record has a number, rev, that grows with each save.
   A tab may only write over the record that it knows, so it never wipes out the work of another tab. */
(() => {
  const DATABASE = 'piano';
  const STORE = 'pdf';
  const PREFIX = 'song:';

  const known = new Map(); // the rev of every record as this tab last read or wrote it
  let last = Promise.resolve(); // the last piece of work: one after the other, in the order they were asked for

  function openDatabase() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /* Runs one piece of work on the store. It is only done when the whole transaction is done:
     a full disk can still refuse a record after the request itself went well.
     work gets the store, and stop(error), which undoes everything and rejects. */
  async function useStore(mode, work) {
    const database = await openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE, mode);
        let reason = null;
        const stop = error => {
          reason = error;
          transaction.abort();
        };
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(reason || transaction.error);
        work(transaction.objectStore(STORE), stop);
      });
    } finally {
      database.close();
    }
  }

  function inTurn(work) {
    const done = last.then(work);
    last = done.catch(() => {}); // whoever asked for the work hears about the mistake
    return done;
  }

  const revOf = record => record ? record.rev || 0 : undefined; // records from before had no rev

  function changedElsewhere() {
    const error = Error('This song was changed or removed in another tab.');
    error.name = 'ChangedElsewhere';
    return error;
  }

  /* All own songs: {id: record}. From now on this tab knows them as they are here. */
  async function readAll() {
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
    });
    known.clear();
    Object.entries(songs).forEach(([id, record]) => known.set(id, revOf(record)));
    return songs;
  }

  /* Rejects with the name ChangedElsewhere when another tab has changed or removed the record. */
  async function write(id, record) {
    const rev = (known.get(id) || 0) + 1;
    await useStore('readwrite', (store, stop) => {
      const request = store.get(PREFIX + id);
      request.onsuccess = () => {
        if (revOf(request.result) !== known.get(id)) stop(changedElsewhere());
        else store.put({...record, rev}, PREFIX + id);
      };
    });
    known.set(id, rev);
  }

  async function erase(id) {
    await useStore('readwrite', store => store.delete(PREFIX + id));
    known.delete(id);
  }

  Core.store = {
    all: () => inTurn(readAll),
    put: (id, record) => inTurn(() => write(id, record)),
    remove: id => inTurn(() => erase(id)),
  };
})();
