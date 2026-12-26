import type { ForestChapter } from "./forest";
import { STITCHES } from "./atelier";
import type { API } from "../api";

const el = (id: string) => document.getElementById(id)!;
const needles = ["I", "II", "III", "IV", "V"];
const holes = needles.map((_, i) => [
  50 + 37 * Math.sin((i * Math.PI * 2) / 5),
  50 - 37 * Math.cos((i * Math.PI * 2) / 5),
]);
export function bindEmbroidery(
  bind: (button: HTMLButtonElement, n: number) => void,
) {
  for (const [i, [x, y]] of holes.entries()) {
    const b = document.createElement("button");
    b.id = "eyelet-" + i;
    b.setAttribute("aria-label", "Ушко " + needles[i]);
    b.textContent = needles[i];
    b.style.left = x + "%";
    b.style.top = y + "%";
    el("hoop").append(b);
    bind(b, i);
  }
}
export function atelierPanel(g: ForestChapter) {
  const { screen, atelier: a, wing } = g;
  el("embroidery").hidden = screen !== "seam";
  if (!wing) return;
  el("place").textContent = wing;
  if (screen === "trail") {
    switch (wing) {
      case "Красный проход":
        return [
          "Узел на ручке",
          g.openDoors.has("atelier")
            ? "Коридор соединяет двор и мастерскую."
            : a.key
              ? "Ключ портного точно повторяет вырез в замке."
              : "Красная нить тянется от двора к двери с резными ножницами.",
        ];
      case "Коридор портных":
        return [
          "Под алыми знамёнами",
          !a.key
            ? "В дальнем конце поблёскивает латунь. На камне следы воска."
            : g.openDoors.has("grille")
              ? "Проход к мастерской свободен. Под знамёнами виден свет часовни."
              : "Ключ у тебя. Дверь с ножницами во дворе, напротив колокола.",
        ];
      case "Чёрный ход":
        return [
          "Чёрный ход",
          g.openDoors.has("grille")
            ? "На развилке сверни к часовне. Отсюда рукой подать до лестницы в ризницу."
            : "Засов с другой стороны. Из-за решётки доносится стрекот ножниц.",
        ];
      case "Мастерская":
        if (g.canTailor)
          return [
            "Нить и пряжка",
            "На выкройке проступили четыре лоскута. Вернись к раскройному столу.",
          ];
        return [
          "Мастерская портного",
          g.openDoors.has("curtain")
            ? a.taken
              ? g.openDoors.has("grille")
                ? "Через решётку можно вернуться в часовню, через резную дверь во двор."
                : "Подними засов в глубине зала. За решёткой знакомые алые знамёна."
              : "В проёме за гобеленом мерцает тонкая нить."
            : a.read
              ? "На гобелене поблёскивают пять медных ушек. От пола тянет сквозняком."
              : "На столе лежит выкройка. Край гобелена колышется, хотя окна закрыты.",
        ];
      case "Тайная прядильня":
        return [
          "Тайная прядильня",
          a.taken
            ? "Веретено у тебя. За гобеленом осталась мастерская."
            : "Веретено прядёт без рук. От чёрного золота тянется нить к твоему рукаву.",
        ];
    }
  }
  switch (screen) {
    case "locked":
      return [
        "Дверь с ножницами",
        "Заперто. На ручке клочок алой ткани. Такой же виднеется за решёткой часовни.",
        "Вернуться во двор",
      ];
    case "shears":
      return [
        "Ключ портного",
        a.seenDoor
          ? "На бородке ключа две половинки ножниц. Ты видела их на двери напротив колокола."
          : "К ключу привязана бирка. «Мастерская у колокола. Вход со двора».",
        "Убрать в карман",
      ];
    case "door":
      return [
        "Замок щёлкнул",
        "Пахнет шерстью и горячим утюгом. На столе оставили красную катушку.",
        "В мастерскую",
      ];
    case "tailoring":
      return a.cloak
        ? [
            "Плащ Евы",
            g.promised
              ? "Под подолом вышито «Позови меня один раз. Отпусти лодку по воде. Жди у верхнего колокола»."
              : "Последний стежок лёг на место. В ворот вшито имя Певчей. Плащ ещё хранит её тепло.",
            "Застегнуть пряжку",
          ]
        : [
            "Четыре лоскута",
            "Касайся лоскутов, чтобы повернуть их. Совмести края капюшона, пряжки и подола.",
            "Отложить шитьё",
          ];
    case "pattern":
      if (a.taken && !a.cloak && !g.tower.dawn)
        return [
          "Запись портного",
          g.mimic.hp
            ? "«Пряжку проглотил сундук с зубами. Нить для последнего шва я спрятал в ларце звонаря»."
            : "«На языке колокола осталась красная нить. Ею и сделай последний шов».",
          "Сложить выкройку",
        ];
      return [
        "Стежок за стежком",
        "«Начни сверху. Иди по часовой стрелке, каждый раз пропуская одно ушко. Замкни звезду».",
        "Сложить выкройку",
      ];
    case "seam": {
      const path = STITCHES.slice(0, a.stitches + 1);
      el("thread").setAttribute(
        "points",
        path.map((i) => holes[i].join(",")).join(" "),
      );
      for (const i of holes.keys()) {
        const b = el("eyelet-" + i);
        b.classList.toggle("used", path.includes(i));
        b.classList.toggle("current", path.at(-1) === i);
      }
      el("stock").textContent = "Стежки " + a.stitches + " / 5";
      return [
        "Шов на гобелене",
        a.snag
          ? "Нить выскользнула. Начни снова с верхнего ушка."
          : a.read
            ? "Веди нить по часовой стрелке через одно ушко. Последний стежок верни к первому."
            : "Нить уже продета сверху. На раскройном столе осталась выкройка.",
        "Отойти",
      ];
    }
    case "unstitched":
      return [
        "Подкладка",
        "Узел развязался. Гобелен разошёлся по шву, обнажив ещё одну комнату.",
        "Заглянуть за ткань",
      ];
    case "spindle":
      return [
        "Чёрное веретено",
        "На боку вырезана бабочка. Красная нить потянулась к раскройному столу.",
        "Унести с собой",
      ];
    case "bolt":
      return [
        "Короткий путь",
        "За решёткой коридор портных. Теперь отсюда можно выйти в часовню.",
        "Пройти",
      ];
  }
}

const names = {
  spindle: "Чёрное веретено",
  seals: "Печати с первой попытки",
  mimic: "Костяная пряжка",
  cloak: "Плащ, сшитый в мастерской",
  gift: "Обещание Еве исполнено",
};
type Preview = {
  code: string | null;
  percent: number;
  threads: (keyof typeof names)[];
};
export function finale(api: API, g: ForestChapter) {
  let pending = false,
    settled = false;
  const tag = el("woven-tag"),
    shop = el("collection") as HTMLAnchorElement,
    retry = el("thread-retry");
  const copy = el("thread-copy");
  async function reveal() {
    if (
      pending ||
      settled ||
      g.screen !== "sunrise" ||
      api.config.competition_open
    )
      return;
    pending = true;
    retry.hidden = true;
    try {
      const data = await api.request<Preview>("/atelier/preview", {
        events: g.atelier.events,
      });
      if (
        ![0, 5, 10, 15, 20].includes(data.percent) ||
        !Array.isArray(data.threads) ||
        (data.percent && !data.code?.startsWith("DEMO-"))
      )
        throw Error("Invalid preview");
      if (data.code && data.percent > 0) {
        el("thread-list").replaceChildren(
          ...data.threads
            .filter(
              (id) =>
                !data.threads.includes("cloak") ||
                id === "cloak" ||
                id === "gift",
            )
            .map((id) => {
              const item = document.createElement("li");
              item.textContent = names[id];
              return item;
            }),
        );
        el("thread-percent").textContent = "−" + data.percent + "%";
        el("thread-code").textContent = data.code;
        tag.hidden = false;
      }
      settled = true;
    } catch {
      retry.hidden = false;
    } finally {
      pending = false;
    }
  }
  retry.onclick = () => void reveal();
  copy.onclick = async () => {
    try {
      await navigator.clipboard.writeText(el("thread-code").textContent!);
      copy.textContent = "Скопировано";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(el("thread-code"));
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      copy.textContent = "Код выделен";
    }
  };
  shop.onclick = (e) => {
    const tg = window.Telegram?.WebApp;
    if (tg?.initData && tg.openLink) {
      try {
        tg.openLink(shop.href);
        e.preventDefault();
      } catch {
        /* A regular link also works in a browser. */
      }
    }
  };
  return () => {
    const end = g.screen === "sunrise";
    el("epilogue").hidden = el("collection-row").hidden = !end;
    if (!end) return;
    const target = [api.config.drop_url, api.config.shop_url].find((url) =>
      /^https:\/\//.test(url),
    );
    shop.hidden = !target;
    if (target) shop.href = target;
    void reveal();
  };
}
