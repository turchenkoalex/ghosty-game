// Монетки, разбросанные по лесу и лаборатории: собираются касанием, а плюшевый друг (outfit.js) сам за ними летает. После гибели взятые не возвращаются

import { isAlive } from "./ghost.js";
import { addCoins } from "./coins.js";
import { distance } from "./geometry.js";

const PICK_RADIUS = 52;
const FLY_TIME = 0.25;

let coins = [];
let isOpen = false;           // монетки можно брать: уровень идёт, а не сцена или меню
let picked = new Set();

const prefix = runtime => `${runtime.layout.name}:`;

export function setupPickups(runtime) {
	coins = [];
	isOpen = false;
	for (const inst of runtime.objects.LooseCoin.getAllInstances()) {
		const id = `${prefix(runtime)}${inst.x},${inst.y}`;
		inst.isVisible = !picked.has(id);
		if (inst.isVisible)
			coins.push({ inst, id, y: inst.y, fly: 0 });
	}
}

export const getPicked = runtime => [...picked].filter(id => id.startsWith(prefix(runtime)));
export const restorePicked = ids => { for (const id of ids) picked.add(id); };

// Новое прохождение: монетки этого уровня снова на местах
export function forgetPickups(runtime) {
	picked = new Set([...picked].filter(id => !id.startsWith(prefix(runtime))));
}

// Ближайшая к spot монетка не дальше reach от призрака
export function nearestCoin(spot, ghost, reach) {
	if (!isOpen)
		return null;
	isOpen = false;           // снова откроет updatePickups в следующем кадре
	let best = null;
	for (const c of coins)
		if (c.fly === 0 && distance(c.inst, ghost) < reach && (!best || distance(c.inst, spot) < distance(best.inst, spot)))
			best = c;
	return best;
}

// Монетку взял taker, к нему она и подлетает
export function takeCoin(coin, taker) {
	picked.add(coin.id);
	coin.taker = taker;
	coin.fly = Number.EPSILON;
}

export function updatePickups(runtime, ghost, dt) {
	isOpen = isAlive();
	coins = coins.filter(c => {
		const { inst } = c;
		if (c.fly === 0) {
			inst.y = c.y + Math.sin(runtime.gameTime * 3 + inst.x * 0.02) * 4;
			if (!isAlive() || distance(inst, ghost) > PICK_RADIUS)
				return true;
			takeCoin(c, ghost);
		}
		// Подлетает и пропадает
		c.fly += dt / FLY_TIME;
		const k = Math.min(1, c.fly);
		inst.setPosition(inst.x + (c.taker.x - inst.x) * k, inst.y + (c.taker.y - inst.y) * k);
		if (k < 1)
			return true;
		inst.isVisible = false;
		addCoins(1);
		return false;
	});
}
