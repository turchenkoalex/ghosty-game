// Монетки, разбросанные по лесу и лаборатории: собираются касанием. После гибели взятые не возвращаются

import { isAlive } from "./ghost.js";
import { addCoins } from "./coins.js";
import { distance } from "./geometry.js";

const PICK_RADIUS = 52;
const FLY_TIME = 0.25;

let coins = [];
let picked = new Set();

const prefix = runtime => `${runtime.layout.name}:`;

export function setupPickups(runtime) {
	coins = [];
	for (const inst of runtime.objects.LooseCoin.getAllInstances()) {
		const id = `${prefix(runtime)}${inst.x},${inst.y}`;
		inst.isVisible = !picked.has(id);
		if (inst.isVisible)
			coins.push({ inst, id, y: inst.y, fly: 0 });
	}
}

// Новое прохождение: монетки этого уровня снова на местах
export function forgetPickups(runtime) {
	picked = new Set([...picked].filter(id => !id.startsWith(prefix(runtime))));
}

export function updatePickups(runtime, ghost, dt) {
	coins = coins.filter(c => {
		const { inst } = c;
		if (c.fly === 0) {
			inst.y = c.y + Math.sin(runtime.gameTime * 3 + inst.x * 0.02) * 4;
			if (!isAlive() || distance(inst, ghost) > PICK_RADIUS)
				return true;
			picked.add(c.id);
		}
		// Подлетает к призраку и пропадает
		c.fly += dt / FLY_TIME;
		const k = Math.min(1, c.fly);
		inst.setPosition(inst.x + (ghost.x - inst.x) * k, inst.y + (ghost.y - inst.y) * k);
		if (k < 1)
			return true;
		inst.isVisible = false;
		addCoins(1);
		return false;
	});
}
