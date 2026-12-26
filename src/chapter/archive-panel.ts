import { POURS, nextPour, straight, type ArchiveAction } from "./archive";
import type { ForestChapter } from "./forest";
const el = (id: string) => document.getElementById(id)!;
const btn = (id: string) => el(id) as HTMLButtonElement;

const actions = [
  "Наполнить",
  "Наполнить",
  "В малую",
  "В большую",
  "Вылить",
  "Вылить",
];
const names = ["север", "восток", "юг", "запад"];

export function bindArchive(
  bind: (button: HTMLButtonElement, action: ArchiveAction) => void,
) {
  for (let i = 0; i < 9; i++) {
    const disk = document.createElement("button");
    disk.id = "disk-" + i;
    const channel = straight(i) ? "M50 0V100" : "M50 0V22Q50 50 78 50H100";
    disk.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="44" stroke="#181c1d" stroke-width="8" fill="#353c3b"/>
      <circle cx="50" cy="50" r="44" stroke="#c4a471" stroke-width="2" fill="none"/>
      <circle cx="50" cy="50" r="39" stroke="#a2855b" stroke-width="4" stroke-dasharray="1 5.13" fill="none"/>
      <circle cx="50" cy="50" r="34" stroke="#6b614f" fill="none"/>
      <g fill="#c1a677"><path d="M22 22l6 -2 -1 6 -6 2Z M78 78l-6 2 1 -6 6 -2Z M22 78l6 2 -1 -6 -6 -2Z M78 22l-6 -2 1 6 6 2Z"/></g>
      <g fill="none" stroke-width="23" stroke="#b09a6d">
        <path d="${channel}"/><path d="${channel}" stroke="#111a1b" stroke-width="18"/>
        <path class="stream" d="${channel}" stroke-width="11"/>
        <path class="glint" d="${channel}" stroke-width="3" stroke-dasharray="14 5 4 9"/>
      </g>
    </svg>`;
    el("disks").append(disk);
    bind(disk, i);
  }
  for (const [i, action] of POURS.entries()) {
    const b = document.createElement("button");
    b.id = action;
    b.textContent = actions[i];
    b.setAttribute(
      "aria-label",
      actions[i] + " · " + (i % 2 ? "правая колба" : "левая колба"),
    );
    el("measures").append(b);
    bind(b, action);
  }
  for (const id of ["hint", "release", "keep"] as const) bind(btn(id), id);
}

export function archivePanel(game: ForestChapter) {
  const { screen, archive: a } = game;
  const board = screen === "channels",
    measuring = screen === "vessels";
  el("sluice-board").hidden = !board;
  el("measures").hidden = !measuring || (a.balanced && !a.busy);
  el("fates").hidden = screen !== "letter";
  el("hint").hidden = !(
    (board && !a.path.solved) ||
    (measuring && !a.balanced)
  );
  btn("hint").disabled = !!a.busy;
  btn("hint").textContent = a.hint ? "Скрыть" : "Подсказка";
  if (game.quest !== "archive") return;
  if (game.player.z < -103)
    el("place").textContent = game.forestVision
      ? "Чёрные ворота"
      : "Затопленный архив";
  const stock = el("stock");
  if (screen === "trail") {
    stock.textContent = a.balanced
      ? "Купель"
      : a.path.solved
        ? "Колбы"
        : "Шлюз";
    if (!a.path.solved)
      return game.player.z > -103
        ? [
            "За помянником",
            "За плитами поднялась решётка. Из глубины тянет речной водой.",
          ]
        : [
            "Затопленный архив",
            "Вода подпирает решётку. Слева от неё мерцают медные диски.",
          ];
    if (!a.balanced)
      return [
        "Мера воды",
        game.player.z < -119
          ? "У входа в зал остались две колбы. На большой золотом отмечены четыре меры."
          : "За шлюзом справа стоят две стеклянные колбы. На большой блестит золотая риска.",
      ];
    return [
      "Бумажный кораблик",
      "Под дальним витражом наполнилась купель. Что-то белеет на воде.",
    ];
  }
  if (board) {
    stock.textContent = "Шлюз";
    for (const [i, r] of a.turns.entries()) {
      const disk = btn("disk-" + i);
      const wet = a.path.wet.includes(i);
      disk.classList.toggle("wet", wet);
      disk.classList.toggle("hinted", a.hint && i === a.nextDisk);
      disk.disabled = a.path.solved;
      disk.style.setProperty("--turn", a.angle(i) * 90 + "deg");
      disk.setAttribute(
        "aria-label",
        `Диск ${i + 1}, ${names[r % 4]} и ${names[(r + (straight(i) ? 2 : 1)) % 4]}${wet ? ", вода" : ""}`,
      );
    }
    el("sluice-board").classList.toggle("connected", a.path.solved);
    return [
      "Русло реки",
      a.path.solved
        ? "Вода повернула колесо. Под плитами щёлкнул затвор."
        : a.hint
          ? "Поверни отмеченный диск по часовой стрелке."
          : "Касайся дисков. Проведи воду от капли слева вверху к стоку справа внизу.",
      "Отойти",
    ];
  }
  if (screen === "flood") {
    stock.textContent = "Шлюз";
    return [
      "Шлюз открыт",
      "За воротами открывается сток. Воронка затягивает воду под бронзовую решётку.",
    ];
  }
  if (measuring) {
    stock.textContent = "Колбы";
    el("big-level").textContent = "Левая · " + a.large + " / 5";
    el("small-level").textContent = "Правая · " + a.small + " / 3";
    const hint = a.hint ? nextPour(a.large, a.small) : undefined;
    for (const id of POURS) {
      btn(id).disabled = !!a.busy || !a.canPour(id);
      btn(id).classList.toggle("hinted", id === hint);
      btn(id).classList.toggle("pouring", !!a.busy && a.lastPour === id);
    }
    el("chapter").classList.toggle("measured", a.balanced && !a.busy);
    if (a.balanced && !a.busy)
      return [
        "Четыре меры",
        "Вода коснулась золотой риски. У дальней стены зажурчала купель.",
        "К купели",
      ];
    return [
      "Четыре меры",
      a.hint
        ? "Следующий шаг отмечен золотом."
        : "Оставь 4 меры в левой колбе. Вода льётся до края или до последней капли.",
      "Отойти",
    ];
  }
  if (screen === "letter") {
    stock.textContent = "Купель";
    return [
      game.memorial === "inscribe" ? "Письмо Саввы" : "Письмо без подписи",
      "«Ева, я научился складывать лодки. Пустишь мою в лес? Я забыл, как там пахнет после дождя».",
      "Отойти",
    ];
  }
  if (screen === "aftermath") {
    stock.textContent = game.forestVision ? "Ева" : "Купель";
    const release = a.fate === "release";
    return [
      release ? "Вниз по течению" : "Хранительница писем",
      release
        ? game.promised
          ? "Над корнями всплыла белая лодка. Ева узнала почерк. «Всё так же пахнет, Савва. Землёй и грибами»."
          : "За стеной лодку подхватил ручей. К рассвету на белом парусе лежало серое перо."
        : game.memorial === "inscribe"
          ? "Ты спрятала письмо у сердца. При следующем звоне четвёртый голос спросил, далеко ли ещё до леса."
          : "Ты спрятала письмо у сердца. Наутро сквозь ткань проступил след детской ладони.",
      "К восточной башне",
    ];
  }
}

export function animateArchive(game: ForestChapter) {
  const a = game.archive;
  if (game.screen === "channels" && a.lastDisk !== -1) {
    const disk = btn("disk-" + a.lastDisk);
    disk.style.setProperty("--turn", a.angle(a.lastDisk) * 90 + "deg");
  }
  if (game.screen === "aftermath" && a.fate === "release" && game.promised) {
    const t = Math.max(0, 1 - Math.abs(a.busy - 1.54) / 0.54);
    el("mist").style.opacity = String(Math.min(1, t * 1.15));
  }
}
