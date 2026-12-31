/** Полка «Мои песни»: файлы посетителя в IndexedDB его браузера. На сервер ничего не уходит. */
export interface Mine { id: string; title: string }

const store = (mode: IDBTransactionMode) =>
  new Promise<IDBObjectStore>((ok, no) => {
    const r = indexedDB.open('persona-mine', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('songs', { keyPath: 'id' });
    r.onsuccess = () => ok(r.result.transaction('songs', mode).objectStore('songs'));
    r.onerror = () => no(r.error);
  });
const ask = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });

export async function all(): Promise<Mine[]> {
  try {
    const l = (await ask((await store('readonly')).getAll())) as (Mine & { at: number })[];
    return l.sort((a, b) => a.at - b.at).map(({ id, title }) => ({ id, title }));
  } catch {
    return [];
  }
}
export async function one(id: string): Promise<Blob | undefined> {
  try {
    return ((await ask((await store('readonly')).get(id))) as { file: Blob } | undefined)?.file;
  } catch {
    return undefined;
  }
}
/** Кладёт файл. Вернёт undefined, если это не звук или в браузере нет места. */
export async function put(file: File): Promise<Mine | undefined> {
  if (!file.type.startsWith('audio/')) return undefined;
  const song = { id: `my-${crypto.randomUUID()}`, title: file.name.replace(/\.\w{2,5}$/, '') };
  try {
    await ask((await store('readwrite')).put({ ...song, file, at: Date.now() }));
    return song;
  } catch {
    return undefined;
  }
}
export async function drop(id: string): Promise<void> {
  try {
    await ask((await store('readwrite')).delete(id));
  } catch {
    /* Полки уже нет. */
  }
}
