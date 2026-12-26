// Вороны: редкие быстрые пролёты справа налево по верху карты, чтобы там не было безопасно.
// Перед пролётом каркают, у правого края мигает значок на их высоте

import { isAlive } from "./ghost.js";
import { arenaX } from "./boss.js";
import { sound, vary } from "./audio.js";
import { addFlyer } from "./spirits.js";

const FLIGHTS = [1, 2, 3, 3, 4];    // сколько ворон в каждом пролёте, пролёты равномерно по пути
const CALM_DISTANCE = 900;          // перед ареной ворон нет
const WARNING_TIME = 1;
const SPEED = 420;                  // обычный дух 130, призрак 260
const SIZE = { w: 60, h: 48 };
const LOW_SKY = 210;                // если призрак выше, вороны летят прямо на его высоте
const TOP = 48;
const ROW = { x: 75, y: 50 };       // шаг клина

let sign;
let next = 0;
let warning = 0;
let lane = 0;

const flightX = i => (i + 0.5) / FLIGHTS.length * (arenaX() - CALM_DISTANCE);

export function setupCrows(runtime) {
	const ghost = runtime.objects.Ghost.getFirstInstance();
	sign = runtime.objects.CrowSign.getFirstInstance();
	sign.isVisible = false;
	warning = 0;
	next = 0;
	while (next < FLIGHTS.length && flightX(next) < ghost.x) next++;
}

export function updateCrows(runtime, ghost, dt) {
	if (warning > 0) {
		warning -= dt;
		sign.isVisible = warning > 0 && Math.floor(warning * 8) % 2 === 0;
		if (warning <= 0)
			launch(runtime, FLIGHTS[next++]);
		return;
	}
	if (next < FLIGHTS.length && ghost.x > flightX(next) && isAlive()) {
		warning = WARNING_TIME;
		lane = ghost.y < LOW_SKY ? Math.max(TOP, ghost.y) : 70 + Math.random() * 100;
		sign.y = lane;
		sound("caw", vary());
	}
}

function launch(runtime, count) {
	const x = runtime.layout.scrollX + runtime.viewportWidth / 2 + SIZE.w;
	for (let i = 0; i < count; i++) {
		// Клин; у самого верха выстраивается только вниз
		const row = Math.ceil(i / 2);
		const side = i % 2 ? 1 : -1;
		const y = lane - ROW.y * row < TOP ? lane + ROW.y * i : lane + ROW.y * row * side;
		const inst = runtime.objects.Spirit.createInstance("Spirits", x + ROW.x * (y === lane ? 0 : i), y);
		inst.setAnimation("Crow");
		inst.setSize(-SIZE.w, SIZE.h);
		addFlyer(inst, -SPEED);
	}
}
