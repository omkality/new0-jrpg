import "./tailoring.css";

// One continuous illustration on a 480-unit square. Each cloth shows a
// 240-unit window onto it, so the two sides of every stitch always match.
const hem =
  "M238 138 C187 89 128 111 109 155 C81 225 91 319 29 384 Q66 394 91 419 Q117 408 146 438 Q189 425 240 453";
const facing = "M239 162 Q232 292 147 436 Q205 425 240 453";
const hood = "M241 25 Q193 26 174 72 L155 117 Q183 144 241 155";
const stars = [
  [42, 113, 6],
  [133, 58, 4],
  [178, 284, 5],
  [88, 336, 5],
  [78, 208, 3],
  [57, 282, 3],
  [171, 101, 5],
  [105, 265, 4],
  [191, 216, 4],
  [125, 379, 6],
  [139, 323, 3],
  [41, 318, 7],
];
const artwork = `
<svg class="cloth-source" aria-hidden="true" width="0" height="0" xmlns="http://www.w3.org/2000/svg">
<defs>
  <linearGradient id="tail-velvet" x2="95%" y2="30%">
    <stop stop-color="#340d20"/><stop offset=".18" stop-color="#81243b"/>
    <stop offset=".35" stop-color="#a53345"/><stop offset=".56" stop-color="#4a1025"/>
    <stop offset=".76" stop-color="#7b1831"/><stop offset="1" stop-color="#2a0a19"/>
  </linearGradient>
  <linearGradient id="tail-gold" x2="20%" y2="100%">
    <stop stop-color="#c3854a"/><stop offset=".24" stop-color="#fff3ba"/>
    <stop offset=".56" stop-color="#d69753"/><stop offset=".84" stop-color="#ffdf91"/>
    <stop offset="1" stop-color="#ae6638"/>
  </linearGradient>
  <linearGradient id="tail-lining" x2="25%" y2="100%">
    <stop stop-color="#0e162a"/><stop offset=".64" stop-color="#1b3746"/>
    <stop offset="1" stop-color="#498488"/>
  </linearGradient>
  <radialGradient id="tail-canvas">
    <stop stop-color="#547378"/><stop offset="1" stop-color="#203338"/>
  </radialGradient>
  <pattern id="tail-weave" width="6" height="6" patternUnits="userSpaceOnUse">
    <path d="M0 0H6M0 3H6" stroke="#ffe0ab" stroke-opacity=".13"/>
    <path d="M1 0V6M4 0V6" stroke="#08060a" stroke-opacity=".21"/>
  </pattern>
  <path id="tail-star" d="M0-1Q.11-.13 .74 0Q.1.13 0 1Q-.11.13-.74 0Q-.11-.13 0-1" fill="#ffe5a0"/>
  <g id="tail-leaf" fill="#dfb069">
    <path d="M0 0Q-12-5-7-16Q1-12 0 0M0 6Q10 1 7-9Q0-7 0 6"/>
    <path d="M0 12V-14" stroke="#ffd99b" stroke-width="1.5"/>
  </g>
  <g id="tail-side" stroke-linejoin="round">
    <!-- Chalk marks, dart and measuring lines on the work surface. -->
    <path d="M10 230H68M88 127L50 95V341L21 379M180 31L115 74L28 398L153 454L229 468M125 97L66 91M103 125L80 146M210 60L113 61L72 102" fill="none" stroke="#c6d9cd" stroke-width="1.5" opacity=".58" stroke-dasharray="6 4"/>
    <path d="M74 67V99M59 83H90M20 155H80M22 150V160M69 150V160M36 446L75 446M55 428V463M23 219L32 228M23 228L32 219" fill="none" stroke="#e9ddab" stroke-width="1.4" opacity=".6"/>
    <path d="${hem}" fill="#160d1b" transform="translate(0 6)"/>
    <path d="${hem}" fill="url(#tail-velvet)" stroke="#dc9855" stroke-width="3"/>
    <path d="M179 129C114 182 126 316 64 396Q94 383 130 263Q148 172 179 129M224 149Q175 169 143 321Q133 381 106 415Q178 351 179 245Q189 188 224 149" fill="#260d1d" opacity=".68"/>
    <path d="M123 156Q106 230 96 278Q119 237 123 156M173 177Q149 274 116 345Q160 284 173 177M213 180Q206 245 161 355Q213 297 224 185" fill="#ff7465" opacity=".31"/>
    <path d="M116 149Q86 309 45 379L88 402Q113 397 147 422M215 170Q150 322 91 412" fill="none" stroke="#ffce87" stroke-width="1.9" stroke-dasharray="5 6" opacity=".8"/>
    <path d="M29 384Q66 394 91 419Q117 408 146 438L153 419Q122 396 89 400Q65 379 40 374Z" fill="#461728" stroke="url(#tail-gold)" stroke-width="3"/>
    <path d="M39 382Q70 389 91 409Q122 403 148 429" fill="none" stroke="#ffbd72" stroke-width="4" stroke-dasharray="3 7"/>
    <path d="M164 216Q126 307 96 382Q74 356 103 344Q121 340 115 358Q103 369 104 351M109 369Q155 344 159 290" fill="none" stroke="#ce9157" stroke-width="2.4"/>
    <use href="#tail-leaf" transform="translate(136 289) rotate(19)"/>
    <use href="#tail-leaf" transform="translate(124 317) rotate(24)"/>
    <use href="#tail-leaf" transform="translate(144 333) rotate(34)"/>
    <path d="${facing}" fill="url(#tail-lining)" stroke="url(#tail-gold)" stroke-width="4"/>
    <path d="M239 203Q216 347 166 422Q197 415 235 442" fill="none" stroke="#e1b573" stroke-width="2" stroke-dasharray="5 4"/>
    <path d="M246 175Q224 230 227 383L199 405Q230 339 246 175" fill="#10212a" opacity=".6"/>
    <use href="#tail-star" transform="translate(215 355) scale(12)"/>
    <use href="#tail-star" transform="translate(224 320) scale(5)"/>
    <use href="#tail-star" transform="translate(194 387) scale(6)"/>
    <!-- Capelet and pointed hood. -->
    <path d="M240 118Q161 79 113 128L88 199Q116 176 139 190Q157 165 186 181L240 159" fill="#230b19" opacity=".86"/>
    <path d="M240 118Q161 79 113 128L88 190Q116 167 139 181Q157 156 186 172L240 150" fill="url(#tail-velvet)" stroke="url(#tail-gold)" stroke-width="3"/>
    <path d="M105 169Q120 158 137 168Q153 146 188 159L226 147" fill="none" stroke="#f6bd77" stroke-width="2" stroke-dasharray="4 4"/>
    <path d="M113 136Q140 100 195 119Q158 115 126 139L104 166Z" fill="#f35b50" opacity=".52"/>
    <path d="${hood}" fill="url(#tail-velvet)" stroke="#d19157" stroke-width="3"/>
    <path d="M240 33Q188 38 166 117L211 144" fill="none" stroke="#f9c582" stroke-width="2" stroke-dasharray="5 5"/>
    ${stars.map(([x, y, r]) => `<use href="#tail-star" transform="translate(${x} ${y}) scale(${r})"/>`).join("")}
  </g>
  <g id="tail-wing" stroke="url(#tail-gold)" stroke-width="3" stroke-linejoin="round">
    <path d="M0 4Q-4-22-44-26Q-41-1-24 0Q-41 12-23 27Q-7 25 0 4" fill="#492231"/>
    <path d="M-5 0Q-27 4-36-19Q-20-15-5 0M-6 7Q-9 19-23 20Q-27 8-6 7" fill="#e1a955" stroke-width="1.2"/>
    <path d="M0-6Q-3-19-14-23" stroke-width="2" fill="none"/>
    <circle cx="-14" cy="-23" r="2" fill="#ffdfa1" stroke="none"/>
    <circle cx="-25" cy="-11" r="4" fill="#ffefbc" stroke="none"/>
    <circle cx="-17" cy="13" r="3" fill="#fdf9db" stroke="none"/>
  </g>
  <g id="tail-picture">
    <rect width="480" height="480" fill="url(#tail-canvas)"/>
    <rect x="11" y="11" width="458" height="458" fill="none" stroke="#ffd693" stroke-width="2" stroke-dasharray="6 5" opacity=".68"/>
    <use href="#tail-side"/>
    <use href="#tail-side" transform="translate(480 0) scale(-1 1)"/>
    <path d="M240 49Q201 55 187 107L240 151L293 107Q279 55 240 49Z" fill="#180f1d" stroke="url(#tail-gold)" stroke-width="4"/>
    <path d="M193 103Q214 57 240 57Q215 77 218 123ZM287 103Q266 57 240 57Q267 85 262 123Z" fill="#461427"/>
    <path d="M213 116Q240 99 267 116L240 139Z" fill="#682036"/>
    <path d="M240 33V14" stroke="#f6ba65" stroke-width="2"/>
    <use href="#tail-star" transform="translate(240 23) scale(13)"/>
    <path d="M240 164V451" stroke="#211925" stroke-width="6"/>
    <path d="M240 183V449" stroke="#eeb578" stroke-width="2" stroke-dasharray="4 6"/>
    <path d="M227 187Q240 217 253 187Q249 210 240 229Q230 211 227 187Z" fill="url(#tail-gold)"/>
    <path d="M240 227L246 243L240 262L234 243Z" fill="#ffe4a3"/>
    <g transform="translate(240 151)">
      <use href="#tail-wing"/><use href="#tail-wing" transform="scale(-1 1)"/>
      <path d="M0-15L8 0L0 25L-8 0Z" fill="#a82532" stroke="#fff1b6" stroke-width="3"/>
      <circle cy="-3" r="3" fill="#fff9dd"/>
    </g>
    <path d="M187 401L202 375H278L293 401L240 427Z" fill="#381827" stroke="url(#tail-gold)" stroke-width="2.5"/>
    <text x="240" y="404" text-anchor="middle" fill="#ffe7ad" font-family="Ebbe Black,serif" font-size="33">new0</text>
    <rect width="480" height="480" fill="url(#tail-weave)"/>
  </g>
</defs>
</svg>`;

const labels = [
  "верхний левый",
  "верхний правый",
  "нижний левый",
  "нижний правый",
];
const marker = `<svg class="cloth-marker" viewBox="0 0 40 40" aria-hidden="true">
  <circle cx="20" cy="20" r="18" fill="#20191e" stroke="#ceab6d" stroke-width="1.7"/>
  <path d="M30 19A10 10 0 1 0 28 26M30 10L30 19L22 16" fill="none" stroke="#ffdc99" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
const finish = `<svg viewBox="0 0 480 480" class="cloth-thread" aria-hidden="true">
  <path d="M240 0V480M0 240H480" stroke="#ffc981" stroke-width="5" stroke-dasharray="8 5"/>
  <path d="M240 0V480M0 240H480" stroke="#e83935" stroke-width="3.5" stroke-dasharray="8 5"/>
  <text x="240" y="101" font-size="21" text-anchor="middle" fill="#ffe6aa">Ева</text>
  <use class="cloth-glint" href="#tail-star" transform="translate(240 151) scale(49)"/>
</svg>`;

export function bindTailoring(
  bind: (button: HTMLButtonElement, i: number) => void,
) {
  const root = document.getElementById("tailoring")!;
  root.innerHTML = `<div class="cloth-frame" role="group" aria-label="Выкройка плаща">${artwork}
    ${labels
      .map(
        (
          label,
          i,
        ) => `<button id="cloth-${i}" type="button" aria-label="Повернуть ${label} лоскут">
      <svg class="cloth-swatch" viewBox="${(i % 2) * 240} ${i < 2 ? 0 : 240} 240 240" aria-hidden="true"><use href="#tail-picture"/></svg>${marker}
    </button>`,
      )
      .join("")}
    ${finish}
  </div>`;
  root.querySelectorAll("button").forEach((button, i) => bind(button, i));
}

export function drawTailoring(turns: readonly number[], solved: boolean) {
  const root = document.getElementById("tailoring")!;
  root.classList.toggle("tailored", solved);
  for (let i = 0; i < 4; i++) {
    const button = document.getElementById("cloth-" + i) as HTMLButtonElement;
    if (button.disabled !== solved) button.disabled = solved;
    const angle = turns[i] * 90 + "deg";
    if (button.style.getPropertyValue("--turn") !== angle)
      button.style.setProperty("--turn", angle);
  }
}
