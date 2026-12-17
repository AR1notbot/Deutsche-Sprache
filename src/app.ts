import {
  BookOpen,
  Repeat2,
  Library,
  ChartNoAxesColumn,
  Settings2,
  Plus,
  ChevronRight,
  Check,
  X,
  Eye,
  Pencil,
  Download,
  Upload,
  Stethoscope,
  BriefcaseBusiness,
  Coffee,
  Tag,
  Keyboard,
  createElement,
} from "lucide";
import {
  openDB,
  save,
  parseCards,
  restore,
  grade,
  key,
  complete,
  types,
  DEFAULT_DECK,
  cardDeck,
  normalize,
  deleteCard,
  type Data,
  type Direction,
  type Item,
} from "./model";
declare const SEED: any;
const icon = (i: typeof Eye) => createElement(i).outerHTML;
const esc = (x = "") =>
  x
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const pages = [
  "Lernen",
  "Wiederholen",
  "Bibliothek",
  "Fortschritt",
  "Verwaltung",
];
const symbols = [BookOpen, Repeat2, Library, ChartNoAxesColumn, Settings2];
const root = document.querySelector("main")!,
  nav = document.querySelector("nav")!,
  modal = document.querySelector("dialog")!;
let db: Data,
  page = 0,
  reveal = false,
  busy = false,
  topic = "",
  kind = "",
  current: Item | undefined,
  timer = 0;
const direction = (d: Direction) => (d === "de" ? "DE → UA" : "UA → DE");
const button = (id: string, label: string, style = "", attrs = "") =>
  `<button type="button" class="${style}" data-action="${id}" ${attrs}>${label}</button>`;
const state = (c: Item, d = db.settings.dir) => db.progress[key(c.id, d)];
const activeCards = () => db.cards.filter(c => !db.settings.deck || cardDeck(c) === db.settings.deck);
const fresh = (d: Direction) =>
  activeCards().filter((c) => complete(c) && !state(c, d));
const scheduled = (d: Direction) =>
  activeCards()
    .filter((c) => complete(c) && state(c, d))
    .sort((a, b) => +state(a, d).due - +state(b, d).due);
const due = (d: Direction) =>
  scheduled(d).filter((c) => +state(c, d).due <= Date.now());
function notify(s: string) {
  const el = document.querySelector("aside")!;
  el.textContent = s;
  el.hidden = false;
  clearTimeout(timer);
  timer = window.setTimeout(() => (el.hidden = true), 4500);
}
function render() {
  const d = db.settings.dir,
    n = due(d).length;
  nav.innerHTML = pages
    .map((p, i) =>
      button(
        "p" + i,
        icon(symbols[i]) + p + (i === 1 && n ? `<b>${n}</b>` : ""),
        i === page ? "active" : "",
        i === page ? 'aria-current="page"' : "",
      ),
    )
    .join("");
  current = undefined;
  const switcher = `<div class="switch">${(["de", "uk"] as const).map((x) => button(x, direction(x), x === d ? "chosen" : "", `aria-pressed="${d === x}"`)).join("")}</div>`;
  root.innerHTML =
    `<div class="head"><h1>${pages[page]}</h1>${page < 2 ? switcher : page === 3 ? "" : button("add", icon(Plus) + "Додати картку", "primary")}</div>` +
    `<div class="deckbar"><label for="deck">Комплект карток</label><select id="deck" aria-label="Комплект карток"><option value="">Усі комплекти</option>${options(db.decks || [DEFAULT_DECK], db.settings.deck)}</select></div>` +
    (page < 2
      ? study(d)
      : page === 2
        ? library()
        : page === 3
          ? stats()
          : manage());
}
function study(d: Direction) {
  const queue = page ? due(d) : fresh(d);
  current = queue[0];
  if (!current) {
    const next = scheduled(d)[0];
    return `<section class="card center"><h2>${page ? "На цей момент усе повторено" : "Нових карток більше немає"}</h2><p>${next ? "Наступне повторення · " + state(next, d).due.toLocaleString("uk-UA") : "Можна змінити напрямок або додати картки."}</p>${button(page ? "p0" : "p1", page ? "До нових карток" : "До повторень", "primary")}</section>`;
  }
  const c = current,
    other = d === "de" ? "uk" : "de",
    total = activeCards().filter(complete).length,
    idx = total - queue.length + 1;
  const sym =
    c.topic === "Beim Arzt"
      ? Stethoscope
      : c.topic === "Beruf"
        ? BriefcaseBusiness
        : c.topic === "Alltag"
          ? Coffee
          : Tag;
  return `<section class="card ${reveal ? "open" : ""}">
 <div class="meta"><span class="badge">${icon(sym)}${esc(c.topic || "Deutsch")}</span><span>${c.type}</span><small>${page ? "До повторення · " + queue.length : idx + " / " + total}</small>${button("card-menu", "⋮", "card-menu", 'aria-label="Дії з карткою"')}</div>
 <div class="face"><label>${d === "de" ? "Перекладіть українською" : "Скажіть німецькою"}</label>
 <div lang="${d}" class="phrase ${c[d].length > 70 ? "long" : ""}">${esc(c[d])}</div>
 ${reveal ? `<hr><div class="translation" lang="${other}">${esc(c[other])}</div>${c.example ? `<p lang="de">${esc(c.example)}</p>` : ""}` : ""}</div>
 <div class="art"></div></section>
 <div class="actions">${reveal ? button("again", icon(X) + "Не згадав", "again") + button("good", icon(Check) + "Згадав", "primary") : button("show", icon(Eye) + "Показати відповідь", "primary")}</div>
 <div class="hint">${icon(Keyboard)}${reveal ? "<kbd>1</kbd> Не згадав &nbsp; <kbd>2</kbd> Згадав" : "<kbd>Пробіл</kbd> показати відповідь"}</div>`;
}
const options = (a: string[], v = "") =>
  a
    .map((x) => `<option ${x === v ? "selected" : ""}>${esc(x)}</option>`)
    .join("");
function library() {
  const topics = [
    ...new Set(activeCards().map((c) => c.topic || "").filter(Boolean)),
  ];
  const list = activeCards().filter(
    (c) => (!kind || kind === c.type) && (!topic || topic === c.topic),
  );
  return (
    `<div class="filters"><select aria-label="Тип" id="kind"><option value="">Усі типи</option>${options(types, kind)}</select><select id="topic" aria-label="Тема"><option value="">Усі теми</option>${options(topics, topic)}</select><b>${list.length}</b></div>` +
    list
      .map(
        (c) =>
          `<article><div><label>${esc([cardDeck(c), c.type, c.topic, complete(c) ? "" : "Чернетка"].filter(Boolean).join(" · "))}</label><h3 lang="de">${esc(c.de)}</h3><div>${esc(c.uk)}</div>${c.example ? `<p>${esc(c.example)}</p>` : ""}</div>${button("edit" + db.cards.indexOf(c), icon(Pencil), "", 'aria-label="Редагувати"')}</article>`,
      )
      .join("") +
    (!list.length ? "<p>Немає карток за цими фільтрами.</p>" : "")
  );
}
function stats() {
  return (
    (["de", "uk"] as const)
      .map((d) => {
        const ids = new Set(activeCards().map(c => c.id));
        const h = db.history.filter((e) => e.dir === d && ids.has(e.id)),
          rate = h.length
            ? Math.round(
                (100 * h.filter((e) => e.log.rating === 3).length) / h.length,
              ) + "%"
            : "—";
        return `<section class="panel"><h2>${direction(d)} · ${d === "de" ? "Розуміння" : "Активне мовлення"}</h2><div class="numbers">${[fresh(d).length, due(d).length, h.length, rate].map((x, i) => `<div><strong>${x}</strong>${["Нові", "До повторення", "Оцінки", "Згадав"][i]}</div>`).join("")}</div></section>`;
      })
      .join("") +
    `<p>У бібліотеці · ${activeCards().length} &nbsp; Чернетки · ${activeCards().filter((c) => !complete(c)).length}</p>`
  );
}
function manage() {
  return `<section class="panel"><h2>Комплекти карток</h2><p>Створюйте окремі набори та перемикайте їх над навчальним екраном.</p><div class="row">${button("new-deck", icon(Plus) + "Новий комплект")}</div><p>${(db.decks || [DEFAULT_DECK]).map(x => esc(x)).join(" · ")}</p></section><section class="panel"><h2>Навчальні матеріали</h2><p>Імпорт у вибраний або новий комплект. Експорт активного комплекту (або всіх) без історії навчання.</p><div class="row">${button("import", icon(Upload) + "Імпорт") + button("export", icon(Download) + "Експорт") + button("p2", "Bibliothek" + icon(ChevronRight))}</div></section>
 <section class="panel"><h2>Резервна копія</h2><p>Прогрес зберігається лише в цьому браузері. Збережіть усі картки, оцінки й розклад перед переходом на інший пристрій.</p><div class="row">${button("backup", icon(Download) + "Зберегти копію", "primary") + button("restore", icon(Upload) + "Відновити")}</div></section><p>Deutsche Sprache · v0.2 · ts-fsrs 6.0.1</p>`;
}
function edit(c?: Item) {
  modal.innerHTML = `<form><h2>${c ? "Редагувати картку" : "Нова картка"}</h2><label>Комплект<select name="deck">${options(db.decks || [DEFAULT_DECK], c ? cardDeck(c) : db.settings.deck || DEFAULT_DECK)}</select></label><label>Тип<select name="type">${options(types, c?.type)}</select></label>${(["topic", "de", "uk", "example", "audio"] as const).map((field, i) => `<label>${["Тема", "Deutsch", "Українська", "Приклад", "Посилання на аудіо"][i]}<textarea name="${field}" rows="${i === 1 || i === 2 ? 2 : 1}">${esc(c?.[field])}</textarea></label>`).join("")}<small>Одна заповнена мова зберігає картку як чернетку.</small><div class="row">${button("cancel", "Скасувати")}${c ? button("delete"+db.cards.indexOf(c), "Видалити картку", "danger") : ""}<button class="primary">Зберегти</button></div></form>`;
  modal.querySelector("form")!.onsubmit = (e) => {
    e.preventDefault();
    const item = Object.fromEntries(
      new FormData(e.target as HTMLFormElement),
    ) as unknown as Item;
    if (!item.de.trim() && !item.uk.trim()) {
      alert("Введіть текст хоча б однією мовою.");
      return;
    }
    item.id = c?.id || crypto.randomUUID();
    commit((copy) => {
      if (c) copy.cards[db.cards.indexOf(c)] = item;
      else copy.cards.unshift(item);
    }, "Картку збережено");
  };
  if (!modal.open) modal.showModal();
}
function cardMenu(c: Item) {
  const i = db.cards.indexOf(c);
  modal.innerHTML = `<h2>Дії з карткою</h2><p>${esc(c.de || c.uk)}</p><div class="row">${button("edit"+i, icon(Pencil)+"Редагувати картку")}${button("delete"+i, "Видалити картку", "danger")}${button("cancel", "Скасувати")}</div>`;
  modal.showModal();
}
function remove(c: Item) {
  if (confirm("Видалити картку «"+(c.de || c.uk)+"» та її історію повторень в обох напрямках?"))
    commit(copy => deleteCard(copy, c.id), "Картку видалено");
}
function createDeck() {
  modal.innerHTML = `<form><h2>Новий комплект</h2><label>Назва<input name="deckname" required maxlength="80"></label><div class="row">${button("cancel", "Скасувати")}<button class="primary">Створити</button></div></form>`;
  modal.querySelector("form")!.onsubmit = e => {
    e.preventDefault();
    const name = String(new FormData(e.target as HTMLFormElement).get("deckname") || "").trim();
    if (!name || (db.decks || []).includes(name)) { alert("Вкажіть нову унікальну назву."); return; }
    commit(copy => { copy.decks = [...(copy.decks || []), name]; copy.settings.deck = name; }, "Комплект створено");
  };
  modal.showModal();
}
async function commit(change: (copy: Data) => void, message = "") {
  if (busy) return;
  busy = true;
  try {
    const copy = structuredClone(db);
    change(copy);
    normalize(copy);
    await save(copy);
    db = copy;
    modal.close();
    reveal = false;
    topic = kind = "";
    render();
    if (message) notify(message);
  } catch (e) {
    alert(String(e));
  } finally {
    busy = false;
  }
}
async function digest(payload: unknown) {
  const bytes = new TextEncoder().encode(
    JSON.stringify(payload, (_, v) =>
      v && typeof v === "object" && !Array.isArray(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, v[k]]),
          )
        : v,
    ),
  );
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
}
async function transfer(action: string) {
  const backup = action === "backup" || action === "restore";
  if (action === "export" || action === "backup") {
    const a = document.createElement("a");
    const snapshot = db;
    const payload = backup
      ? { ...snapshot, checksum: await digest(snapshot) }
      : { schemaVersion: 1, cards: activeCards(), decks: snapshot.settings.deck ? [snapshot.settings.deck] : snapshot.decks };
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      }),
    );
    a.download =
      "Deutsch-" + (backup ? "backup-" : "cards-") + Date.now() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return;
  }
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ".json";
  input.onchange = async () => {
    if (!input.files?.length) return;
    try {
      const v = JSON.parse(await input.files[0].text());
      if (backup) {
        const { checksum, ...payload } = v;
        if (checksum !== (await digest(payload))) throw Error();
        const data = restore(payload);
        if (
          confirm(
            `Відновити ${data.cards.length} карток і ${data.history.length} оцінок? Усі поточні дані буде замінено.`,
          )
        )
          await commit((copy) => Object.assign(copy, data), "Копію відновлено");
        return;
      }
      const cards = parseCards(v);
      if (!cards.length) throw Error();
      const old = new Map(db.cards.map((c) => [c.id, c]));
      const importedDecks: string[] = Array.isArray(v.decks) ? v.decks.filter((x: unknown) => typeof x === "string" && x.trim() === x && x.length > 0) : [];
      const same = cards.filter((c) => old.has(c.id));
      modal.innerHTML = `<h2>Імпорт карток</h2><label>Комплект<select id="import-deck"><option value="">Зберегти комплекти з файлу</option>${options(db.decks || [DEFAULT_DECK], db.settings.deck)}</select></label><label>Або створити новий комплект<input id="import-new-deck" maxlength="80" placeholder="Назва нового комплекту"></label><p>Нові · ${cards.length - same.length} &nbsp; Збіги ID · ${same.length}</p><p>Оновлення збігів зберігає прогрес; за вибору іншого комплекту картки переміщуються.</p><div class="row">${button("cancel", "Скасувати")}${same.length ? button("skip", "Пропустити збіги") : ""}${button("merge", same.length ? "Оновити збіги" : "Імпортувати", "primary")}</div>`;
      for (const action of ["skip", "merge"]) {
        const b = modal.querySelector<HTMLButtonElement>("[data-action=" + action + "]");
        if (b) b.onclick = () => {
          const target = modal.querySelector<HTMLInputElement>("#import-new-deck")!.value.trim() || modal.querySelector<HTMLSelectElement>("#import-deck")!.value;
          commit(copy => {
            const map = new Map(copy.cards.map(c => [c.id, c]));
            for (const c of cards) {
              if (action === "skip" && map.has(c.id)) continue;
              const existing = map.get(c.id);
              const deck = target || (v.cards.find((raw: Item) => raw.id === c.id)?.deck ? cardDeck(c) : existing ? cardDeck(existing) : cardDeck(c));
              map.set(c.id, {...c, deck});
            }
            copy.cards = [...map.values()];
            copy.decks = [...new Set([...(copy.decks || []), ...(target ? [target] : importedDecks)])];
            if (target) copy.settings.deck = target;
          }, "Імпорт завершено");
        };
      }
      modal.showModal();
      return;
    } catch {
      alert(
        "Файл пошкоджений або формат несумісний. Дані залишилися без змін.",
      );
    }
  };
  input.click();
}
function act(a: string) {
  if (busy) return;
  if (/^p[0-4]$/.test(a)) {
    page = +a[1];
    reveal = false;
    render();
    window.scrollTo(0, 0);
  } else if (a === "uk" || a === "de")
    commit((copy) => (copy.settings.dir = a));
  else if (a === "show" && current) {
    reveal = true;
    render();
  } else if ((a === "again" || a === "good") && reveal && current) {
    const id = current.id,
      d = db.settings.dir;
    commit((copy) => grade(copy, id, d, a === "again" ? 1 : 3));
  } else if (a === "card-menu" && current) cardMenu(current);
  else if (a === "new-deck") createDeck();
  else if (a === "add") edit();
  else if (/^edit\d+$/.test(a) && db.cards[+a.slice(4)]) edit(db.cards[+a.slice(4)]);
  else if (/^delete\d+$/.test(a) && db.cards[+a.slice(6)]) remove(db.cards[+a.slice(6)]);
  else if (a === "cancel") modal.close();
  else if (["import", "export", "backup", "restore"].includes(a))
    transfer(a).catch(() =>
      alert(
        "Не вдалося створити файл. Перевірте доступ до захищеного контексту браузера.",
      ),
    );
}
document.addEventListener("click", (e) =>
  act((e.target as Element).closest("button")?.dataset.action || ""),
);
root.addEventListener("change", (e) => {
  const el = e.target as HTMLSelectElement;
  if (el.id === "deck") { commit(copy => { copy.settings.deck = el.value; }); return; }
  if (el.id === "topic") topic = el.value;
  else if (el.id === "kind") kind = el.value;
  else return;
  render();
});
document.addEventListener("keydown", (e) => {
  if (!current || modal.open || e.repeat || e.altKey || e.ctrlKey || e.metaKey)
    return;
  if (
    e.code === "Space" &&
    !reveal &&
    !(e.target instanceof HTMLButtonElement) && !(e.target instanceof HTMLSelectElement) && !(e.target instanceof HTMLInputElement)
  ) {
    e.preventDefault();
    act("show");
  }
  if (reveal && !(e.target instanceof HTMLSelectElement) && !(e.target instanceof HTMLInputElement) && ["1", "2"].includes(e.key))
    act(e.key === "1" ? "again" : "good");
});
setInterval(() => {
  if (!db || busy || modal.open) return;
  const n = due(db.settings.dir).length;
  if (
    (page === 1 && !current && n) ||
    page === 3 ||
    (page < 2 &&
      !reveal &&
      n !== Number(nav.querySelector("b")?.textContent || 0))
  )
    render();
}, 5000);
openDB(async () =>
  parseCards(SEED || (await (await fetch("./cards.json")).json())),
)
  .then((data) => {
    db = data;
    render();
  })
  .catch((e) => {
    root.textContent =
      "Не вдалося відкрити дані. Перевірте доступ до IndexedDB. " + String(e);
  });
if (location.protocol !== "file:" && "serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => notify("Офлайн-режим недоступний."));
