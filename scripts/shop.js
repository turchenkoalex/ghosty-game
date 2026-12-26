// Магазин енота: улучшения, наряды, цвета луча и плюшевый друг за монетки. Мышь, стрелки и Enter; вещь сразу примеряется на призрака

import { GOODS, has, own, wear, wornIn, isLocked } from "./goods.js";
import { getCoins, spendCoins, setupCoins, updateCoins } from "./coins.js";
import { tryOn } from "./outfit.js";
import { setupSparks, updateSparks, burst } from "./sparks.js";
import { sayAt } from "./speech.js";
import { sound } from "./audio.js";

const EXIT_LAYOUT = "Layout 1";    // стартовый экран
const LAYER = "HUD";
const BUBBLE = { x: 170, y: 62 };
const KEYS = {
	left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"], up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"],
	act: ["Enter", "Space", "KeyE"], exit: ["Escape", "KeyQ"]
};
const HELLO = "Заходи, зелёный! Примерка бесплатно.";
const THANKS = { outfit: "Тебе очень идёт!", beam: "Ух, какой цвет! Блеск!", pet: "Береги его, он боится стирки." };
const THANKS_UPGRADE = "Отличный выбор! Пригодится в пути.";
// Слова для слота: [что сделать, что отменить, подпись на карточке]
const WORDS = { outfit: ["надеть", "снять", "надето"], beam: ["включить", "выключить", "включён"], pet: ["позвать", "отпустить", "рядом"] };
const POOR = "Монеток маловато. Загляни в лабораторию, там их полно!";
const LOCKED = "Это трофей. Сперва победи хозяина!";

let cards, keeper, texts, buyButton, backButton, home;
let selected = 0;
let clock = 0;
let line = HELLO;
let mouse = { x: null, y: null };
let held = null;                   // null: первый кадр, клавиши со стартового экрана не считаются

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
	cards = GOODS.map(item => {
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
	held = null;
}

const isOver = (inst, x, y) => Math.abs(x - inst.x) < Math.abs(inst.width) / 2 && Math.abs(y - inst.y) < inst.height / 2;

function readInput(runtime) {
	const down = new Set(Object.values(KEYS).flat().filter(code => runtime.keyboard.isKeyDown(code)));
	if (runtime.mouse.isMouseButtonDown(0))
		down.add("click");
	const fresh = code => held !== null && down.has(code) && !held.has(code);
	const x = runtime.mouse.getMouseX(LAYER);
	const y = runtime.mouse.getMouseY(LAYER);
	const input = Object.fromEntries(Object.entries(KEYS).map(([name, codes]) => [name, codes.some(fresh)]));
	const isClick = fresh("click");
	const pointed = cards.findIndex(c => isOver(c.card, x, y));
	// Мышь выбирает, только когда двигается или щёлкает, иначе она мешала бы стрелкам
	input.pointed = pointed >= 0 && (isClick || x !== mouse.x || y !== mouse.y) ? pointed : null;
	input.act ||= isClick && isOver(buyButton, x, y);
	input.exit ||= isClick && isOver(backButton, x, y);
	mouse = { x, y };
	held = down;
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
	next = Math.max(0, Math.min(GOODS.length - 1, next));
	if (next === selected)
		return;
	selected = next;
	sound("pop", 1.5);
}

const isWorn = item => Boolean(item.slot) && wornIn(item.slot) === item.id;

function act(runtime, ghost) {
	const { item, icon } = cards[selected];
	if (has(item.id)) {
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
		setText(price, has(item.id) ? isWorn(item) ? WORDS[item.slot][2] : "куплено" : isShut ? "трофей" : String(item.price));
	});

	const { item } = cards[selected];
	const isOwned = has(item.id);
	const isShut = isLocked(item) && !isOwned;
	const lack = item.price - getCoins();
	const isActive = isOwned ? Boolean(item.slot) : !isShut && lack <= 0;
	setText(texts.name, item.name);
	setText(texts.about, isShut ? item.locked : item.about);
	setText(texts.buy, isOwned
		? !item.slot ? "Уже твоё" : `Enter — ${WORDS[item.slot][isWorn(item) ? 1 : 0]}`
		: isShut ? "Ещё не продаётся" : lack > 0 ? `Не хватает: ${plural(lack)}` : `Enter — купить за ${item.price}`);
	buyButton.animationFrame = isActive ? 0 : 1;

	// Некупленная вещь примеряется, купленная показана как есть: надета или снята
	const fit = slot => item.slot === slot && !isOwned ? item.id : wornIn(slot);
	tryOn({ outfit: fit("outfit"), pet: fit("pet"), bubble: item.id === "bubble" || has("bubble") });
}
