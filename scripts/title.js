// Стартовый экран: название, управление, выбор уровня и вход в магазин (мышь, клавиши 1–6, стрелки и Enter).
// Показывается при запуске игры и после финала последнего уровня. Уровень открывается, когда пройден предыдущий

import { sound } from "./audio.js";
import { hasTrophy } from "./goods.js";

const TITLE_TYPES = ["TitlePanel", "TitleName", "TitleSub", "TitleStart", "Keycap", "KeyLabel", "LevelCard", "LevelName", "ShopSign", "ShopSignText"];
const HUD_TYPES = ["Life", "PathBar", "PathFill", "PathGhost", "PathHome", "CoinPlate", "CoinIcon", "CoinText"];
const GHOST_SPOT = { x: 190, y: 82 };          // рядом с названием, чтобы не закрывать карточки
const SHOP = "Shop";
const LAYOUTS = ["Layout 1", "Layout 2", "Layout 3", "Layout 4", "Layout 5", SHOP];      // карточки слева направо и вывеска магазина
const NAMES = ["Лес", "Город", "Лаборатория", "Завод", "Луна"];
const LAYER = "HUD";
const KEY = "passed";
const SHUT_COLOR = [0.35, 0.3, 0.38];
const SHUT_OPACITY = 0.5;

let runtime;
let passed = new Set();       // пройденные уровни, имена сцен
let names = [];               // подписи карточек
let help = "";                // подсказка внизу, пока выбран открытый уровень
let isStarted = false;        // переживает перезапуск уровня
let clock = 0;
let cards = [];
let selected = 0;
let mouseX = null;
let lastStep = 0;
let wasPressed = true;        // клавиша, зажатая до показа, не запускает игру

export const isTitle = () => !isStarted;

// Вызывается после загрузки трофеев: до появления этой записи пройденное видно только по ним
export async function loadPassed(rt) {
	runtime = rt;
	const byTrophies = hasTrophy("hunter") ? 3 : hasTrophy("mayor") ? 2 : 0;
	passed = new Set([...LAYOUTS.slice(0, byTrophies), ...await runtime.storage.getItem(KEY).catch(() => null) ?? []]);
}

export function markPassed(layout) {
	if (passed.has(layout))
		return;
	passed.add(layout);
	runtime.storage.setItem(KEY, [...passed]).catch(() => {});
}

const isOpen = i => i === 0 || LAYOUTS[i] === SHOP || passed.has(LAYOUTS[i - 1]);

// Снова показать стартовый экран при следующем запуске первого уровня
export function resetTitle() {
	isStarted = false;
	wasPressed = true;
}

export function setupTitle(runtime) {
	cards = runtime.objects.LevelCard.getAllInstances().sort((a, b) => a.x - b.x);
	cards.push(runtime.objects.ShopSign.getFirstInstance());
	names = runtime.objects.LevelName.getAllInstances().sort((a, b) => a.x - b.x);
	names.forEach((name, i) => {
		cards[i].colorRgb = isOpen(i) ? [1, 1, 1] : SHUT_COLOR;
		name.opacity = isOpen(i) ? 1 : SHUT_OPACITY;
	});
	help = runtime.objects.TitleStart.getFirstInstance().text;
	toggle(runtime, TITLE_TYPES, !isStarted);
	toggle(runtime, HUD_TYPES, isStarted);
	runtime.objects.Ghost.getFirstInstance().behaviors["8Direction"].isEnabled = isStarted;
}

function toggle(runtime, types, isVisible) {
	for (const type of types)
		for (const inst of runtime.objects[type].getAllInstances()) inst.isVisible = isVisible;
}

// Возвращает имя выбранного уровня или магазина в момент выбора, до этого null
export function updateTitle(runtime, ghost, dt) {
	clock += dt;
	ghost.setPosition(GHOST_SPOT.x, GHOST_SPOT.y + Math.sin(clock * 2) * 6);
	runtime.objects.TitleStart.getFirstInstance().opacity = 0.8 + Math.sin(clock * 4) * 0.2;

	const keys = runtime.keyboard;
	const isDown = (...codes) => codes.some(code => keys.isKeyDown(code));
	const x = runtime.mouse.getMouseX(LAYER);
	const y = runtime.mouse.getMouseY(LAYER);
	const pointed = cards.findIndex(c => Math.abs(x - c.x) < Math.abs(c.width) / 2 && Math.abs(y - c.y) < c.height / 2);

	// Мышь выбирает карточку, только когда двигается, иначе она мешала бы стрелкам
	if (pointed >= 0 && x !== mouseX)
		selected = pointed;
	mouseX = x;
	const step = isDown("ArrowRight", "KeyD") - isDown("ArrowLeft", "KeyA");
	if (step !== lastStep)
		selected = Math.max(0, Math.min(cards.length - 1, selected + step));
	lastStep = step;

	const digit = cards.findIndex((_, i) => isDown(`Digit${i + 1}`, `Numpad${i + 1}`));
	const isClick = pointed >= 0 && runtime.mouse.isMouseButtonDown(0);
	const isPressed = digit >= 0 || isClick || isDown("Enter", "Space");
	const isStarting = isPressed && !wasPressed;
	// Нажатие мимо карточек тоже запоминается: старт только с нового нажатия
	wasPressed = isPressed || runtime.mouse.isMouseButtonDown(0);
	if (isStarting)
		selected = digit >= 0 ? digit : isClick ? pointed : selected;

	cards.forEach((card, i) => { card.animationFrame = i === selected ? 1 : 0; });
	const note = isOpen(selected) ? help : `Закрыто: сначала пройди уровень «${NAMES[selected - 1]}»`;
	const start = runtime.objects.TitleStart.getFirstInstance();
	if (start.text !== note)
		start.text = note;
	if (!isStarting)
		return null;
	if (!isOpen(selected)) {
		sound("pop", 0.5);
		return null;
	}

	isStarted = LAYOUTS[selected] !== SHOP;
	sound(isStarted ? "start" : "pop");
	return LAYOUTS[selected];
}
