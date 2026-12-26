// Сети: не ранят, но спутывают. Призрак не может лететь, пока не вырвется; нажатия клавиш движения ускоряют. Луч работает и в сети

import { isAlive } from "./ghost.js";
import { has } from "./goods.js";
import { sound, vary } from "./audio.js";
import { burst } from "./sparks.js";
import { distance, distanceToSegment } from "./geometry.js";

const SPEED = 300;
const LIFE = 3;
const HIT_RADIUS = 42;
const BEAM_RADIUS = 34;
const SNARE_TIME = 1.6;
const STRUGGLE = 0.25;             // на столько секунд сокращает плен каждое нажатие
const AGILE = 2;                   // во столько раз быстрее с Ловкостью из магазина
const IMMUNITY = 1.5;              // после плена сети пролетают мимо
const SIZE = { fly: 60, snare: 116 };
const LAYER = "Layer 0";
const KEYS = ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight"];

let nets = [];
let snare = 0;
let immunity = 0;
let cover = null;                  // сеть поверх призрака
let pressed = new Set();

export function setupNets() {
	nets = [];
	snare = immunity = 0;
	cover = null;
	pressed = new Set();
}

function create(runtime, x, y, size) {
	const inst = runtime.objects.Net.createInstance(LAYER, x, y);
	inst.isVisible = true;
	inst.setSize(size, size);
	return inst;
}

// shift поворачивает бросок на угол, радианы
export function fireNet(runtime, from, ghost, shift = 0) {
	const angle = Math.atan2(ghost.y - from.y, ghost.x - from.x) + shift;
	const inst = create(runtime, from.x, from.y, SIZE.fly * 0.5);
	nets.push({ inst, vx: Math.cos(angle) * SPEED, vy: Math.sin(angle) * SPEED, life: LIFE });
	sound("net", vary());
}

export function updateNets(runtime, ghost, dt) {
	immunity -= dt;
	nets = nets.filter(n => {
		n.life -= dt;
		n.inst.setPosition(n.inst.x + n.vx * dt, n.inst.y + n.vy * dt);
		n.inst.angle += 5 * dt;
		const size = Math.min(SIZE.fly, n.inst.width + 90 * dt);
		n.inst.setSize(size, size);
		const isCaught = isAlive() && snare <= 0 && immunity <= 0 && distance(n.inst, ghost) < HIT_RADIUS;
		if (isCaught)
			tangle(runtime, ghost);
		if (n.life > 0 && !isCaught)
			return true;
		n.inst.destroy();
		return false;
	});

	if (snare <= 0)
		return;
	const speed = has("agile") ? AGILE : 1;
	const now = new Set(KEYS.filter(key => runtime.keyboard.isKeyDown(key)));
	for (const key of now)
		if (!pressed.has(key)) snare -= STRUGGLE * speed;
	pressed = now;
	snare -= dt * speed;
	cover.setPosition(ghost.x + Math.sin(snare * 40) * 3, ghost.y);
	if (snare <= 0 || !isAlive())
		release(runtime, ghost);
}

function tangle(runtime, ghost) {
	const move = ghost.behaviors["8Direction"];
	move.vectorX = move.vectorY = 0;
	move.isEnabled = false;
	snare = SNARE_TIME;
	pressed = new Set(KEYS.filter(key => runtime.keyboard.isKeyDown(key)));
	cover = create(runtime, ghost.x, ghost.y, SIZE.snare);
	sound("pop", 0.6);
}

function release(runtime, ghost) {
	snare = 0;
	immunity = IMMUNITY;
	cover.destroy();
	cover = null;
	burst(runtime, ghost.x, ghost.y, 6);
	if (isAlive())
		ghost.behaviors["8Direction"].isEnabled = true;
}

// Луч рвёт летящие сети
export function shootNets(runtime, a, b) {
	nets = nets.filter(n => {
		if (distanceToSegment(n.inst, a, b) > BEAM_RADIUS)
			return true;
		burst(runtime, n.inst.x, n.inst.y, 6);
		n.inst.destroy();
		return false;
	});
}

export function clearNets(runtime, ghost) {
	for (const n of nets) n.inst.destroy();
	nets = [];
	if (snare > 0)
		release(runtime, ghost);
}
