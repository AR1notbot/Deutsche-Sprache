import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  cpSync,
  readdirSync,
} from "node:fs";
import { createHash } from "node:crypto";
import art from "./landscape.mjs";
const txt = (p) => read(p, "utf8");
const uri = (b, mime = "image/svg+xml") =>
  "data:" + mime + ";base64," + Buffer.from(b).toString("base64");
cpSync("public", "docs", { recursive: true });
const deps = [
  "ts-fsrs",
  "@open-spaced-repetition/srs-kit",
  "lucide",
  "@fontsource-variable/lora",
  "@fontsource-variable/manrope",
];
const licenses = deps
  .map((d) => d + "\n" + txt("node_modules/" + d + "/LICENSE"))
  .join("\n\n");
write("docs/licenses.txt", licenses);
let css = txt("src/style.css").replace("ART", uri(art));
for (const font of ["manrope", "lora"]) {
  const dir = "node_modules/@fontsource-variable/" + font + "/";
  for (const region of ["latin", "cyrillic", "latin-ext"]) {
    css += `@font-face{font-family:${font};font-weight:400 800;font-display:swap;unicode-range:${JSON.parse(txt(dir + "unicode.json"))[region]};src:url(${uri(read(dir + "files/" + font + "-" + region + "-wght-normal.woff2"), "font/woff2")}) format('woff2')}`;
  }
}
for (const single of [true, false]) {
  const out = await build({
    entryPoints: ["src/app.ts"],
    define: { SEED: single ? txt("public/cards.json") : "null" },
    bundle: true,
    write: false,
    minify: true,
    target: "es2022",
  });
  let html = txt("src/index.html")
    .replace("STYLE", () => css)
    .replace(">APP<", () => ">" + out.outputFiles[0].text + "<");
  if (single)
    html =
      html
        .replace(/<link rel="manifest".*?>/, "")
        .replaceAll("./logo.svg", uri(read("public/logo.svg"))) +
      "\n<!--" +
      licenses.replaceAll("--", "- -") +
      "-->";
  write(single ? "Deutsche-Sprache-v0.1.html" : "docs/index.html", html);
}
const files = readdirSync("docs").filter((x) => x !== "sw.js");
const hash = createHash("sha256");
for (const f of files) hash.update(read("docs/" + f));
write(
  "docs/sw.js",
  `const prefix='deutsche-sprache:'+self.registration.scope+':',name=prefix+'${hash.digest("hex").slice(0, 14)}'
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(["./", ...files])}))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(name).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})`,
);
