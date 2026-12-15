import { fsrs, createEmptyCard, type Card, type ReviewLog } from "ts-fsrs";
export type Direction = "de" | "uk";
export type Item = {
  id: string;
  type: string;
  de: string;
  uk: string;
  topic?: string;
  example?: string;
  audio?: string;
};
type Event = { id: string; dir: Direction; log: ReviewLog };
export type Data = {
  schemaVersion: 1;
  cards: Item[];
  progress: Record<string, Card>;
  history: Event[];
  settings: { dir: Direction };
};
export const types = ["Phrase", "Dialog", "Wort"];
const scheduler = fsrs({ enable_fuzz: false });
export const key = (id: string, d: Direction) => d + ":" + id;
export const complete = (c: Item) => c.de.trim() && c.uk.trim();
export function empty(cards: Item[]): Data {
  return {
    schemaVersion: 1,
    cards,
    progress: {},
    history: [],
    settings: { dir: "de" },
  };
}
export function grade(
  db: Data,
  id: string,
  dir: Direction,
  score: 1 | 3,
  now = new Date(),
) {
  const k = key(id, dir),
    previous = db.progress[k] ?? createEmptyCard(now);
  const { card, log } = scheduler.next(previous, now, score);
  db.progress[k] = card;
  db.history.push({ id, dir, log });
}
function check(v: unknown): asserts v {
  if (!v)
    throw Error(
      "Файл неповний або має неправильний формат. Дані залишилися без змін.",
    );
}
export function parseCards(v: any): Item[] {
  check(v?.schemaVersion === 1 && Array.isArray(v.cards) && v.cards.length);
  const ids = new Set();
  return v.cards.map((c: any) => {
    check(
      c &&
        typeof c.id === "string" &&
        c.id.trim() &&
        !ids.has(c.id) &&
        types.includes(c.type),
    );
    ids.add(c.id);
    for (const name of ["de", "uk", "topic", "example", "audio"])
      check(c[name] === undefined || typeof c[name] === "string");
    check(c.de?.trim() || c.uk?.trim());
    return {
      id: c.id,
      type: c.type,
      de: c.de ?? "",
      uk: c.uk ?? "",
      topic: c.topic,
      example: c.example,
      audio: c.audio,
    };
  });
}
export function restore(v: any) {
  const db = empty(parseCards(v)),
    ids = new Set(db.cards.map((c) => c.id));
  check(
    ["de", "uk"].includes(v.settings?.dir) &&
      Array.isArray(v.history) &&
      v.progress &&
      typeof v.progress === "object" &&
      !Array.isArray(v.progress),
  );
  db.settings.dir = v.settings.dir;
  // Rebuild using the pinned scheduler and reject inconsistent logs or states.
  const matches = (a: object, b: any) =>
    Object.entries(a).every(
      ([k, x]) => b?.[k] === (x instanceof Date ? x.toISOString() : x),
    );
  for (const e of v.history) {
    check(
      ids.has(e?.id) &&
        ["de", "uk"].includes(e.dir) &&
        [1, 3].includes(e.log?.rating) &&
        Number.isFinite(Date.parse(e.log.review)),
    );
    grade(db, e.id, e.dir, e.log.rating, new Date(e.log.review));
    check(matches(db.history.at(-1)!.log, e.log));
  }
  check(Object.keys(db.progress).length === Object.keys(v.progress).length);
  for (const [k, p] of Object.entries(db.progress))
    check(matches(p, v.progress[k]));
  return db;
}
let conn: IDBDatabase,
  revision = 0;
export async function openDB(seed: () => Promise<Item[]>): Promise<Data> {
  conn = await new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open(
      "DeutscheSprache:" + location.pathname.replace(/index\.html$/, ""),
      1,
    );
    req.onupgradeneeded = () => req.result.createObjectStore("session");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  const record = await new Promise<any>((ok, fail) => {
    const req = conn.transaction("session").objectStore("session").get(1);
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  if (record) {
    revision = record.revision;
    return record.data;
  }
  const data = empty(await seed());
  await save(data);
  return data;
}
export function save(data: Data) {
  return new Promise<void>((ok, fail) => {
    const tx = conn.transaction("session", "readwrite"),
      store = tx.objectStore("session"),
      req = store.get(1);
    req.onsuccess = () => {
      if ((req.result?.revision ?? 0) !== revision) {
        tx.abort();
        return;
      }
      store.put({ revision: revision + 1, data }, 1);
    };
    tx.oncomplete = () => {
      revision++;
      ok();
    };
    tx.onabort = () =>
      fail(
        Error(
          "Не вдалося зберегти зміни. Перевірте вільне місце й оновіть сторінку, якщо працювали в іншій вкладці.",
        ),
      );
  });
}
