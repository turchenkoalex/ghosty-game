// Магазин енота: улучшения, наряды, цвета луча и плюшевый друг за монетки. Мышь, стрелки и Enter; вещь сразу примеряется на призрака.
// Последняя карточка ведёт к однорукому бандиту (slots.js).
// Щелчок выбирает карточку, а купленную вещь надевает или снимает

import { GOODS, OUTFIT_SLOTS, has, own, wear, wornIn, isLocked } from "./goods.js";
import { getCoins, spendCoins, setupCoins, updateCoins } from "./coins.js";
import { tryOn } from "./outfit.js";
import { setupSparks, updateSparks, burst } from "./sparks.js";
import { sayAt } from "./speech.js";
import { createMenuInput, isOver } from "./menuinput.js";
import { sound } from "./audio.js";

const EXIT_LAYOUT = "Layout 1";    // стартовый экран
const SLOTS = { id: "slots", layout: "Slots", name: "Однорукий бандит", about: "Монетка за попытку. Призы: монетки, наряды, лучи!" };
const ITEMS = [...GOODS, SLOTS];
const BUBBLE = { x: 170, y: 62 };
const KEYS = {
	left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"],
	act: ["Enter", "Space", "KeyE"], exit: ["Escape", "KeyQ"]
};
const HELLO = "Заходи, зелёный! Примерка бесплатно.";
const THANKS_OUTFIT = "Тебе очень идёт!";
const THANKS = { neck: THANKS_OUTFIT, eyes: THANKS_OUTFIT, hat: THANKS_OUTFIT, beam: "Ух, какой цвет! Блеск!", pet: "Береги его, и он сбережёт тебя!" };
const THANKS_UPGRADE = "Отличный выбор! Пригодится в пути.";
// Слова для слота: [что сделать, что отменить, подпись на карточке]
const WEAR = ["надеть", "снять", "надето"];
const WORDS = { neck: WEAR, eyes: WEAR, hat: WEAR, beam: ["включить", "выключить", "включён"], pet: ["позвать", "отпустить", "рядом"] };
const PRICE_COLOR = [0.35, 0.25, 0.28];
const WORN_COLOR = [0.13, 0.5, 0.3];
const POOR = "Монеток маловато. Загляни в лабораторию, там их полно!";
const LOCKED = "Это трофей. Сперва победи хозяина!";

let cards, keeper, texts, buyButton, backButton, home;
let selected = 0;
let clock = 0;
let line = HELLO;
let readKeys;

export const shop = {
	isScreen: true,
	before: [setupSparks, setupCoins, setupShop],
	after: [],
	start() {},

	tick(runtime, ghost, dt) {
		clock += dt;
		ghost.setPosition(home.x, home.y + Math.sin(clock * 2) * 6);
		updateSparks(dt);
		updateCoins(dt);

		const input = readInput(runtime);
		if (input.exit) {
			sound("pop", 0.8);
			runtime.goToLayout(EXIT_LAYOUT);
			return;
		}
		move(input);
		if (input.act)
			act(runtime, ghost);
		show();
		sayAt(keeper, line, BUBBLE.x, BUBBLE.y);
	}
};

function setupShop(runtime) {
	const all = name => runtime.objects[name].getAllInstances();
	const near = (list, spot) => list.find(q => Math.abs(q.x - spot.x) < 40 && Math.abs(q.y - spot.y) < 50);
	cards = ITEMS.map(item => {
		const icon = all("ShopIcon").find(q => q.animationName === item.id);
		return { item, icon, card: near(all("ShopCard"), icon), price: near(all("ShopPrice"), icon) };
	});
	texts = Object.fromEntries(["name", "about", "buy"].map(tag => [tag, all("ShopText").find(q => q.hasTags(tag))]));
	buyButton = all("ShopButton").find(q => q.animationName === "Buy");
	backButton = all("ShopButton").find(q => q.animationName === "Back");
	keeper = runtime.objects.Resident.getFirstInstance();
	const ghost = runtime.objects.Ghost.getFirstInstance();
	ghost.behaviors["8Direction"].isEnabled = false;
	home = { x: ghost.x, y: ghost.y };
	line = HELLO;
	readKeys = createMenuInput(KEYS);
}

function readInput(runtime) {
	const input = readKeys(runtime);
	const { pointer } = input;
	const pointed = cards.findIndex(c => isOver(c.card, pointer));
	// Выбирает щелчок, а не наведение: иначе по пути к кнопке выбор перескакивал бы на другие карточки
	input.pointed = pointed >= 0 && pointer.isClick ? pointed : null;
	const isUsed = input.pointed !== null && (has(ITEMS[pointed].id) || Boolean(ITEMS[pointed].layout) && pointed === selected);
	input.act ||= isUsed || pointer.isClick && isOver(buyButton, pointer);
	input.exit ||= pointer.isClick && isOver(backButton, pointer);
	return input;
}

// Ближайшая карточка в соседнем ряду, dir: 1 вниз, -1 вверх
function neighbour(dir) {
	const from = cards[selected].card;
	const others = cards.filter(c => (c.card.y - from.y) * dir > 10);
	const far = c => Math.abs(c.card.y - from.y) * 10 + Math.abs(c.card.x - from.x);
	return others.length ? cards.indexOf(others.reduce((a, b) => far(b) < far(a) ? b : a)) : selected;
}

function move({ left, right, up, down, pointed }) {
	let next = pointed ?? selected + right - left;
	if (up || down)
		next = neighbour(down ? 1 : -1);
	next = Math.max(0, Math.min(ITEMS.length - 1, next));
	if (next === selected)
		return;
	selected = next;
	sound("pop", 1.5);
}

const isWorn = item => Boolean(item.slot) && wornIn(item.slot) === item.id;

function act(runtime, ghost) {
	const { item, icon } = cards[selected];
	if (item.layout) {
		sound("pop", 1.2);
		runtime.goToLayout(item.layout);
	} else if (has(item.id)) {
		if (item.slot) {
			wear(item.slot, isWorn(item) ? null : item.id);
			sound("pop", 1.2);
		}
	} else if (isLocked(item)) {
		line = LOCKED;
		sound("pop", 0.6);
	} else if (!spendCoins(item.price)) {
		line = POOR;
		sound("pop", 0.6);
	} else {
		own(item);
		line = THANKS[item.slot] ?? THANKS_UPGRADE;
		sound("heal");
		burst(runtime, ghost.x, ghost.y, 24);
	}
}

// 1 монетка, 2 монетки, 5 монеток
function plural(n) {
	const tens = n % 100, ones = n % 10;
	const isTeen = tens > 10 && tens < 20;
	return `${n} ${!isTeen && ones === 1 ? "монетка" : !isTeen && ones > 1 && ones < 5 ? "монетки" : "монеток"}`;
}

function setText(inst, text) {
	if (inst.text !== text)
		inst.text = text;
}

function show() {
	cards.forEach(({ item, icon, card, price }, i) => {
		const isShut = isLocked(item) && !has(item.id);
		card.animationFrame = i === selected ? 1 : 0;
		icon.colorRgb = isShut ? [0.35, 0.3, 0.38] : [1, 1, 1];
		price.fontColor = isWorn(item) ? WORN_COLOR : PRICE_COLOR;
		setText(price, item.layout ? "играть" : has(item.id) ? isWorn(item) ? WORDS[item.slot][2] : "куплено" : isShut ? "трофей" : String(item.price));
	});

	const { item } = cards[selected];
	const isOwned = has(item.id);
	const isShut = isLocked(item) && !isOwned;
	const lack = item.price - getCoins();
	const isActive = item.layout ? true : isOwned ? Boolean(item.slot) : !isShut && lack <= 0;
	setText(texts.name, item.name);
	setText(texts.about, isShut ? item.locked : item.about);
	setText(texts.buy, item.layout ? "Enter — играть" : isOwned
		? !item.slot ? "Уже твоё" : `Enter — ${WORDS[item.slot][isWorn(item) ? 1 : 0]}`
		: isShut ? "Ещё не продаётся" : lack > 0 ? `Не хватает: ${plural(lack)}` : `Enter — купить за ${item.price}`);
	buyButton.animationFrame = isActive ? 0 : 1;

	// Некупленная вещь примеряется, купленная показана как есть: надета или снята
	const fit = slot => item.slot === slot && !isOwned ? item.id : wornIn(slot);
	tryOn({ outfit: Object.fromEntries(OUTFIT_SLOTS.map(slot => [slot, fit(slot)])), pet: fit("pet"), bubble: item.id === "bubble" || has("bubble") });
}
