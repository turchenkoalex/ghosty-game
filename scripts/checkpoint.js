// Сохранение места. Перед боссом: после гибели призрак возрождается у арены, а не в начале пути.
// При выходе из уровня (и на ходу, если игру просто закрыли) место запоминается в хранилище, и уровень потом продолжается оттуда

import { sound } from "./audio.js";
import { isTitle, markPassed } from "./title.js";
import { isAlive, isRetrying, continueAs, getLives, wasHelpUsed } from "./ghost.js";
import { getParts, restoreParts } from "./parts.js";
import { getBroken, restoreBroken } from "./fields.js";
import { getPicked, restorePicked } from "./pickups.js";
import { getPaid, restorePaid } from "./citizens.js";
import { loseCoins } from "./coins.js";

const KEY = "places";
const SAVE_EVERY = 3;         // с
const BEFORE_ARENA = 620;     // точка возрождения, px до центра арены
const TOAST_TIME = 2.5;
const DEATH_PRICE = 5;        // монеток за гибель
const REACHED = "Путь сохранён";
const RESUMED = "Продолжаем путь";

let runtime = null;
let places = {};              // имя сцены → где остановились
let resumed = null;           // место, с которого продолжается уровень
let hero = null;              // призрак, пока уровень идёт, а не сцена
let nextSave = 0;
let isReached = false;        // переживает перезапуск уровня
let isPaidOff = false;        // за эту гибель монетки уже сняты
let toast, arenaX;
let toastTime = 0;

export async function loadPlaces(rt) {
	runtime = rt;
	places = await runtime.storage.getItem(KEY).catch(() => null) ?? {};
}

const store = () => { runtime.storage.setItem(KEY, places).catch(() => {}); };

// Вызывается до подготовки уровня. После гибели всё нужное уже в памяти
export function resumePlace(rt) {
	runtime = rt;
	resumed = null;
	if (isTitle() || isRetrying())
		return;
	resumed = places[runtime.layout.name] ?? null;
	if (!resumed)
		return;
	isReached = resumed.isReached;
	continueAs(resumed.lives, resumed.isHelpUsed);
	restoreParts(resumed.parts);
	restoreBroken(resumed.broken);
	restorePicked(resumed.picked);
	restorePaid(resumed.paid);
}

export function setupCheckpoint(rt, level) {
	arenaX = level.arenaX();
	toast = runtime.objects.Toast.getFirstInstance();
	toast.opacity = 0;
	toastTime = 0;
	hero = null;
	isPaidOff = false;
	nextSave = SAVE_EVERY;
	if (resumed) {
		toast.text = RESUMED;
		toastTime = TOAST_TIME;
	}
	const ghost = runtime.objects.Ghost.getFirstInstance();
	if (isReached) {
		ghost.x = arenaX - BEFORE_ARENA;
		level.retreatAll();         // духи позади не нападают сразу после возрождения
	} else if (resumed?.spot) {
		ghost.setPosition(resumed.spot.x, resumed.spot.y);
	}
}

function savePlace() {
	const { name } = runtime.layout;
	const isWell = isAlive();       // погибший продолжит с начала пути или от арены
	places[name] = {
		isReached,
		spot: isWell ? { x: Math.round(hero.x), y: Math.round(hero.y) } : null,
		lives: isWell ? getLives() : null,
		isHelpUsed: wasHelpUsed(),
		parts: getParts(), broken: getBroken(), picked: getPicked(runtime), paid: getPaid(runtime)
	};
	store();
}

// Выход в меню посреди уровня
export function leaveLevel() {
	if (hero)
		savePlace();
	isReached = false;
	hero = null;
}

// Уровень начинается сначала
export function clearCheckpoint() {
	isReached = false;
	hero = null;
	if (!runtime || !places[runtime.layout.name])
		return;
	delete places[runtime.layout.name];
	store();
}

// Уровень пройден: следующий открывается, а этот снова начнётся сначала. Можно звать каждый кадр
export function passLevel() {
	markPassed(runtime.layout.name);
	clearCheckpoint();
}

// Вызывается, только пока уровень идёт: в сценах место не меняется
export function updateCheckpoint(ghost, dt) {
	hero = ghost;
	if (!isAlive() && !isPaidOff) {
		isPaidOff = true;
		const lost = loseCoins(DEATH_PRICE);
		if (lost > 0) {
			toast.text = `−${lost} ${lost === 1 ? "монетка" : lost < 5 ? "монетки" : "монеток"}`;
			toastTime = TOAST_TIME;
		}
	}
	if (!isReached && ghost.x > arenaX - BEFORE_ARENA) {
		isReached = true;
		nextSave = 0;
		toast.text = REACHED;
		toastTime = TOAST_TIME;
		sound("saved");
	}
	nextSave -= dt;
	if (nextSave <= 0) {
		nextSave = SAVE_EVERY;
		savePlace();
	}
	toastTime = Math.max(0, toastTime - dt);
	toast.opacity = Math.min(1, toastTime * 2);
}
