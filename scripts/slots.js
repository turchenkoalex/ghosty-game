// Однорукий бандит в магазине: бросить одну монетку или сразу пять, дёрнуть ручку. Выпадают монетки, а три подарка дают наряд или цвет луча.
// Исход выбирается сразу по шансам из PAYS, барабаны только показывают его.
// ready -> coin (монетка летит в щель) -> armed -> pull -> spin -> show -> ready

import { GOODS, OUTFIT_SLOTS, has, own, wornIn } from "./goods.js";
import { addCoins, getCoins, spendCoins, setupCoins, updateCoins } from "./coins.js";
import { tryOn } from "./outfit.js";
import { face } from "./ghost.js";
import { setupSparks, updateSparks, burst } from "./sparks.js";
import { sayAt } from "./speech.js";
import { createMenuInput, isOver } from "./menuinput.js";
import { sound } from "./audio.js";
import { clamp, pick, random } from "./geometry.js";

const SHOP_LAYOUT = "Shop";
const BETS = { act: 1, five: 5 };   // ставка для каждой кнопки
const SYMBOLS = ["Mushroom", "Coin", "Ghost", "Star", "Gift"];

// Выигрыш в монетках и шансы для ставок в одну и в пять монеток. Призы одинаковые, но пять монеток сразу дают
// крупный выигрыш или подарок чаще, чем пять попыток по одной. Монетками возвращается 80% ставок при любой ставке,
// поэтому копить лучше на уровнях, а здесь ловить удачу. Когда выигрывать больше нечего, вместо вещи дают GIFT_COINS
// (вместе 94-96%). Выигрыши повторены в таблице на экране: PAYS в tools/slots.py
export const PAYS = [
	{ id: "Star", coins: 40, chance: { 1: 0.0025, 5: 0.025 } },
	{ id: "Gift", coins: 0, chance: { 1: 0.012, 5: 0.065 } },
	{ id: "Ghost", coins: 12, chance: { 1: 0.01, 5: 0.08 } },
	{ id: "Coin", coins: 6, chance: { 1: 0.03, 5: 0.2 } },
	{ id: "Mushroom", coins: 3, chance: { 1: 0.08, 5: 0.25 } },
	{ id: "Pair", coins: 1, chance: { 1: 0.16, 5: 0.1 } }         // два грибка в любых окнах
];
export const GIFT_COINS = 12;

const CELL = 72;                   // шаг картинок на барабане
const HIDE = 88;                   // дальше от середины окна картинку закрывает автомат
const TURNS = [12, 18, 24];        // сколько картинок пролетает на каждом барабане
const SPIN_TIME = [0.9, 1.35, 1.8];
const COIN_TIME = 0.4;
const COIN_GAP = 0.13;             // между монетками, когда их пять
const PULL_TIME = 0.45;
const SHOW_TIME = { lose: 0.35, win: 0.9, gift: 2.8 };
const SLOT = { x: 436, y: 361 };   // щель для монетки
const TRAY = { x: 292, y: 372 };
const KNOBS = [[22, 11], [25, 33], [25, 57], [25, 78], [22, 98]];           // шар ручки по кадрам, как KNOB в tools/slots_art.py
const GRIP = { x: 40, y: -4 };     // призрак относительно шара
const PRIZE = { x: 330, y: 261, scale: 1.1 };       // в среднем окне вместо подарка
const FOUNTAIN = 14;               // не больше стольких монеток вылетает из лотка
const BUBBLE = { x: 170, y: 62 };
const KEYS = { act: ["Enter", "Space", "KeyE"], five: ["Digit5", "Numpad5"], exit: ["Escape", "KeyQ"] };

const LINES = {
	hello: "Испытай удачу! С пятью монетками шансы выше!",
	armed: { 1: "Монетка внутри. Дёргай ручку!", 5: "Пять монеток! Удача уже близко. Дёргай!" },
	spin: "Крутится, вертится...",
	poor: { 1: "Монетки кончились. Поищи на уровнях!", 5: "На пять не хватает. Попробуй с одной!" },
	lose: ["Эх, мимо! Ещё разок?", "Почти-почти!", "Не повезло. Бывает!", "Автомат сегодня вредничает!"],
	Pair: "Монетка вернулась!",
	Mushroom: "Три грибка! Держи три монетки!",
	Coin: "Звон монет! Шесть штук!",
	Ghost: "Три призрака! Дюжина монеток!",
	Star: "Джекпот! Сорок монеток!",
	empty: `У тебя уже всё есть! Держи ${GIFT_COINS} монеток.`
};
const ACTIONS = { ready: { act: "Enter — 1 монетка", five: "5 — сразу 5 монеток" }, armed: { act: "Enter — дёрнуть!" } };

let runtime, keeper, machine, lever, leverTop, buttons, backButton, halo, icon, iconSize, readKeys;
let reels, state, timer, clock, line, outcome, coins, bet, knob;
let fountain = [];

export const slots = {
	isScreen: true,
	before: [setupSparks, setupCoins, setupSlots],
	after: [],
	start() {},

	tick(rt, ghost, dt) {
		clock += dt;
		timer += dt;
		updateSparks(dt);
		updateCoins(dt);
		updateFountain(dt);

		const input = readInput();
		// Пока барабаны крутятся, уйти нельзя: выигрыш пропал бы
		if (input.exit && (state === "ready" || state === "armed")) {
			if (state === "armed")
				addCoins(bet);
			sound("pop", 0.8);
			runtime.goToLayout(SHOP_LAYOUT);
			return;
		}
		STATES[state](ghost, input);
		holdLever(ghost, dt);
		showReels();
		show();
		sayAt(keeper, line, BUBBLE.x, BUBBLE.y);
	}
};

function setupSlots(rt) {
	runtime = rt;
	const all = name => runtime.objects[name].getAllInstances();
	keeper = all("Resident")[0];
	machine = all("SlotMachine")[0];
	lever = all("SlotLever")[0];
	leverTop = { x: lever.x - lever.width / 2, y: lever.y - lever.height / 2 };
	buttons = Object.keys(BETS).map(id => ({ id, button: all("ShopButton").find(q => q.hasTags(id)), text: all("ShopText").find(q => q.hasTags(id)) }));
	backButton = all("ShopButton").find(q => q.animationName === "Back");
	halo = all("Halo")[0];
	icon = all("ShopIcon")[0];
	iconSize = { w: icon.width, h: icon.height };
	halo.isVisible = icon.isVisible = false;
	const symbols = all("SlotSymbol");
	reels = [0, 1, 2].map(r => {
		const insts = symbols.filter(q => q.hasTags(`reel${r}`));
		return { insts, y: insts[1].y, strip: [0, 1, 2].map(k => SYMBOLS[(r * 2 + k) % 4]), pos: 1, isStopped: true };
	});
	runtime.objects.Ghost.getFirstInstance().behaviors["8Direction"].isEnabled = false;
	readKeys = createMenuInput(KEYS);
	fountain = [];
	coins = [];
	outcome = null;
	bet = 1;
	clock = knob = 0;
	line = LINES.hello;
	enter("ready");
}

function enter(next) {
	state = next;
	timer = 0;
}

function readInput() {
	const input = readKeys(runtime);
	const { pointer } = input;
	for (const { id, button } of buttons) input[id] ||= pointer.isClick && isOver(button, pointer);
	input.act ||= pointer.isClick && [lever, machine].some(inst => isOver(inst, pointer));
	input.exit ||= pointer.isClick && isOver(backButton, pointer);
	return input;
}

const STATES = {
	ready(ghost, { act, five }) {
		if (!act && !five)
			return;
		const count = five ? BETS.five : BETS.act;
		if (!spendCoins(count)) {
			line = LINES.poor[getCoins() > 0 ? count : 1];
			sound("pop", 0.6);
			return;
		}
		bet = count;
		coins = Array.from({ length: bet }, (_, i) => ({ ...createCoin(ghost.x, ghost.y), from: { x: ghost.x, y: ghost.y }, delay: i * COIN_GAP }));
		for (const { inst } of coins) inst.isVisible = false;
		enter("coin");
	},

	// Монетки по очереди летят в щель
	coin() {
		coins = coins.filter(({ inst, from, delay }) => {
			const k = clamp((timer - delay) / COIN_TIME);
			if (k > 0 && !inst.isVisible) {
				inst.isVisible = true;
				sound("throw", 1.4);
			}
			inst.setPosition(from.x + (SLOT.x - from.x) * k, from.y + (SLOT.y - from.y) * k - Math.sin(k * Math.PI) * 70);
			if (k < 1)
				return true;
			inst.destroy();
			sound("coin");
			return false;
		});
		if (coins.length)
			return;
		line = LINES.armed[bet];
		enter("armed");
	},

	armed(ghost, { act }) {
		if (!act)
			return;
		sound("lever");
		enter("pull");
	},

	pull() {
		if (timer < PULL_TIME)
			return;
		outcome = roll(bet);
		faces(outcome).forEach((id, r) => spinReel(reels[r], id, TURNS[r]));
		line = LINES.spin;
		enter("spin");
	},

	spin(ghost) {
		reels.forEach((reel, r) => {
			const k = clamp(timer / SPIN_TIME[r]);
			const passed = Math.floor(reel.pos);
			reel.pos = 1 + TURNS[r] * (1 - (1 - k) ** 2.2);
			if (r === reels.findIndex(q => !q.isStopped) && Math.floor(reel.pos) !== passed && k < 0.85)
				sound("pop", 1.7);
			if (k === 1 && !reel.isStopped) {
				reel.isStopped = true;
				sound("reel", 0.9 + r * 0.12);
			}
		});
		if (reels.every(reel => reel.isStopped))
			finish(ghost);
	},

	show() {
		if (timer < SHOW_TIME[outcome.show])
			return;
		halo.isVisible = icon.isVisible = false;
		enter("ready");
	}
};

// null: проигрыш
export function roll(bet, luck = Math.random()) {
	for (const pay of PAYS) {
		luck -= pay.chance[bet];
		if (luck < 0)
			return { ...pay };
	}
	return { id: null, coins: 0 };
}

// Что покажут три барабана
export function faces({ id }) {
	if (id === "Pair") {
		const list = ["Mushroom", "Mushroom", "Mushroom"];
		list[Math.floor(Math.random() * 3)] = pick(SYMBOLS.slice(1));
		return list;
	}
	if (id)
		return [id, id, id];
	for (;;) {
		const list = [0, 1, 2].map(() => pick(SYMBOLS));
		if (list.filter(q => q === "Mushroom").length < 2 && new Set(list).size > 1)
			return list;
	}
}

// Лента: то, что видно сейчас, случайные картинки, в конце нужная
function spinReel(reel, id, turns) {
	const at = Math.round(reel.pos);
	const seen = [-1, 0, 1].map(k => reel.strip[at + k]);
	reel.strip = [...seen, ...Array.from({ length: turns - 2 }, () => pick(SYMBOLS)), id, pick(SYMBOLS)];
	reel.pos = 1;
	reel.isStopped = false;
}

function showReels() {
	reels.forEach(({ insts, y, strip, pos }, r) => {
		const middle = Math.round(pos);
		insts.forEach((inst, i) => {
			const at = middle + i - 1;
			const shift = (pos - at) * CELL;
			inst.y = y + shift;
			const isPrize = icon.isVisible && r === 1 && i === 1;
			inst.isVisible = Math.abs(shift) < HIDE && !isPrize;
			if (inst.animationName !== strip[at])
				inst.setAnimation(strip[at]);
		});
	});
}

// Вещи, которые можно выиграть: наряды и цвета луча, кроме трофеев и уже купленных
const prizes = () => GOODS.filter(item => (OUTFIT_SLOTS.includes(item.slot) || item.slot === "beam") && !item.trophy && !has(item.id));

function finish(ghost) {
	outcome.show = outcome.id ? "win" : "lose";
	line = outcome.id ? LINES[outcome.id] : pick(LINES.lose);
	if (outcome.id === "Gift")
		giveGift(ghost);
	if (outcome.coins > 0) {
		addCoins(outcome.coins);
		pour(Math.min(FOUNTAIN, outcome.coins));
	}
	if (outcome.id === "Star" || outcome.id === "Ghost" || outcome.id === "Gift") {
		sound("jackpot");
		burst(runtime, machine.x, machine.y - 20, 30);
	} else if (outcome.coins > 1) {
		sound("heal");
	}
	enter("show");
}

function giveGift(ghost) {
	const list = prizes();
	if (!list.length) {
		outcome.coins = GIFT_COINS;
		line = LINES.empty;
		return;
	}
	const item = pick(list);
	own(item);                     // сохраняется и сразу надевается
	outcome.show = "gift";
	line = `Подарок! Держи: ${item.name.toLowerCase()}!`;
	icon.setAnimation(item.id);
	halo.isVisible = icon.isVisible = true;
	burst(runtime, ghost.x, ghost.y, 16);
}

function createCoin(x, y) {
	const inst = runtime.objects.LooseCoin.createInstance("Layer 0", x, y);
	inst.isVisible = true;
	return { inst };
}

function pour(count) {
	for (let i = 0; i < count; i++)
		fountain.push({ ...createCoin(TRAY.x + random(-50, 50), TRAY.y), vx: random(-130, 130), vy: random(-420, -240), delay: i * 0.05 });
}

function updateFountain(dt) {
	fountain = fountain.filter(c => {
		c.delay -= dt;
		c.inst.isVisible = c.delay <= 0;
		if (c.delay > 0)
			return true;
		c.vy += 900 * dt;
		c.inst.setPosition(c.inst.x + c.vx * dt, c.inst.y + c.vy * dt);
		if (c.inst.y < 500)
			return true;
		c.inst.destroy();
		return false;
	});
}

// Призрак держит ручку и опускается вместе с ней
function holdLever(ghost, dt) {
	const goal = state === "pull" ? Math.sin(clamp(timer / PULL_TIME) * Math.PI / 2) * (KNOBS.length - 1) : 0;
	knob += (goal - knob) * (state === "pull" ? 1 : 1 - Math.exp(-9 * dt));
	const frame = Math.round(knob);
	lever.animationFrame = frame;
	const [x, y] = KNOBS[frame];
	ghost.setPosition(leverTop.x + x * 2 + GRIP.x, leverTop.y + y * 2 + GRIP.y + (frame ? 0 : Math.sin(clock * 2) * 4));
	face(ghost, -1);
}

function show() {
	for (const { id, button, text } of buttons) {
		const action = ACTIONS[state]?.[id] ?? "";
		if (text.text !== action)
			text.text = action;
		button.animationFrame = action && (state !== "ready" || getCoins() >= BETS[id]) ? 0 : 1;
	}

	const isWin = state === "show" && outcome.id;
	machine.colorRgb = isWin && Math.floor(clock * 10) % 2 ? [1, 0.92, 0.7] : [1, 1, 1];
	if (icon.isVisible) {
		const k = 1 - (1 - clamp(timer * 2.5)) ** 3;
		const y = PRIZE.y - Math.sin(clock * 3) * 5;
		icon.setPosition(PRIZE.x, y);
		icon.setSize(iconSize.w * PRIZE.scale * k, iconSize.h * PRIZE.scale * k);
		halo.setPosition(PRIZE.x, y);
		halo.setSize(256 * k, 256 * k);
	}
	tryOn({ outfit: Object.fromEntries(OUTFIT_SLOTS.map(slot => [slot, wornIn(slot)])), pet: null, bubble: false });
}
