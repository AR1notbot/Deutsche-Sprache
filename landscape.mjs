let seed = 1234;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function forest(color, y, slope, size, step) {
  let s = `<g fill="${color}"><path d="M0 ${y}L400 ${y + slope} 800 ${y}V180H0Z"/>`;
  for (let x = -3; x <= 805; x += step) {
    let base = y + slope * (1 - Math.abs(x - 400) / 400) + 3,
      h = size * (0.35 + rand() * 0.75) * (0.2 + Math.abs(x - 400) / 480);
    s += `<use href="#t" transform="translate(${x} ${base}) scale(${h / 100})"/>`;
  }
  return s + "</g>";
}
export default `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 180" preserveAspectRatio="none">
<defs><path id="t" d="M0-100L-7-74 -4-75 -12-55 -7-57 -16-37 -10-39 -21-15 -12-18 -24-3 -2-7 -2 0 2 0 2-7 23-5 14-18 20-16 10-40 16-37 7-58 12-55 4-75 7-73Z"/>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#fffefa"/><stop offset="1" stop-color="#ffe2ad"/></linearGradient></defs>
<path fill="url(#sky)" d="M0 0H800V148H0Z"/>
<circle cx="543" cy="72" r="37" fill="#ffb365"/>
<path fill="#fffdf3" d="M449 70l73-3 25 3zm63 11 67-4 68 4zM94 41l105-5 40 5z"/>
<path fill="#c6d9cd" d="M0 85L145 59 197 80 239 70 284 92 340 67 358 72 405 44 456 72 479 70 530 95 566 85 640 43 800 62V145H0Z"/>
<path fill="#fff9e9" d="M368 66l37-22 34 19-30-10 5 10-12-8-26 19 10-13z"/>
<path fill="#88b3ab" d="M0 49L54 58 110 21 135 45 148 42 204 82 245 94 260 91 325 116 400 123 500 113 608 78 661 32 682 42 710 17 800 77V145H0Z"/>
<path fill="#f3f4df" d="M47 64l63-43 25 24 13-3 40 30-42-21 7 11-27-13-15-18-17 26 1-13zM608 78l53-46 21 10 28-25 46 31-43-19 6 14-15-8-23 23 1-9-21-9-16 21 2-9z"/>
<path fill="#62958c" d="M0 32L43 65 84 78 172 64 244 104 318 111 392 137H0ZM800 30L727 67 691 63 642 90 584 93 523 116 432 132H800Z"/>
${forest("#477f74", 93, 45, 33, 3)}
<path fill="#a2c9bb" d="M0 129H800V180H0Z"/>
<path fill="#fff1cd" d="M455 131h125l-83 3zm-23 9h109l-47 3zm-79 12h96l-28 2zm77 11h65l-22 2zm-153-28h82l-33 2z"/>
<path fill="#548f84" d="M0 128l350 12-156 5 120 18-314-6zm800 0-309 9 166 4-84 6 227 3z"/>
<path fill="#94ac70" d="M800 91Q653 105 552 134L800 138Z"/>
<g fill="#285951"><path d="M584 130v-12l10-7 9 7v12zm17 0v-20l8-6 10 6v20zm60 0v-16l7-6 11 6v16z"/>
<path fill="#fff1ce" d="M616 128v-29h11v9h18l10 8v12zm-31 2v-11h16v11zm74-1v-13h16v13z"/>
<path fill="#c15f39" d="M613 100l8-29 9 29zm14 7h20l10 10h-30zm-45 13 8-8h8l6 8zm73-3 9-9h9l5 9z"/>
<path d="M620 105h3v6h-3zm0 14h4v9h-4zm14 1h3v5h-3zm9 0h3v5h-3zm-51 3h3v5h-3z"/></g>
${forest("#27645d", 111, 70, 62, 7)}
<path fill="#154d48" d="M0 125Q204 143 312 180H0ZM800 121Q715 145 487 180H800Z"/>
${forest("#174e49", 143, 96, 98, 15)}
<path stroke="#375951" stroke-width="1.7" fill="none" stroke-linecap="round" d="M272 39q6-1 10 4 2-6 9-7m8-13q5 0 8 4 3-5 8-5m-4 24q5 0 7 3 2-4 6-4"/>
</svg>`;
