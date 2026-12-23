// Keep binary contracts out of localStorage so files up to 20MB can be saved.
async function contractStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('meika-business-contracts', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('contracts');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(new Error('无法打开合同存储，请检查浏览器存储设置'));
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction('contracts', mode);
      const request = action(transaction.objectStore('contracts'));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = transaction.onabort = () => reject(new Error('合同保存失败，请检查浏览器可用存储空间后重试'));
    });
  } finally { db.close(); }
}

export const saveContract = (id: string, file: Blob) => contractStore('readwrite', store => store.put(file, id));
export const readContract = (id: string): Promise<Blob | undefined> => contractStore('readonly', store => store.get(id));
export const removeContract = (id: string) => contractStore('readwrite', store => store.delete(id));
