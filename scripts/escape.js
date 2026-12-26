// Финал лаборатории: из охотника выпадает пульт, призрак жмёт красную кнопку, клетки открываются,
// освобождённые призраки благодарят героя и вместе улетают через дверь на волю

import { face, freeze, isAlive } from "./ghost.js";
import { sound, music } from "./audio.js";
import { say, hush } from "./speech.js";
import { hideBeam } from "./beam.js";
import { clearCheckpoint } from "./checkpoint.js";
import { resetTitle } from "./title.js";
import { arenaX, isDefeated, getHunter } from "./huntboss.js";
import { getPrisoners, stopTalking } from "./prisoners.js";
import { forgetPickups } from "./pickups.js";
import { clamp } from "./geometry.js";

const NEXT_LAYOUT = "Layout 1";    // там стартовый экран с выбором уровня
const FRONT = "Layer 0";
const REMOTE_Y = 412;
const REMOTE_FLIGHT = 0.8;
const REACH = 150;                 // с такого расстояния можно нажать кнопку
const GROAN_TIME = 2.6;
const GROAN = "Ох... Мой пульт! Только не красная кнопка!";
const QUESTION = "Красная кнопка! Интересно, что она делает?";
const HINT = "E — нажать кнопку";
const GHOST_SPOT = { x: -20, y: 250 };
const DOOR = { x: 344, y: 320 };   // куда улетают, от центра арены
const EXIT_GAP = 0.22;             // пауза между улетающими
const EXIT_TIME = 1.1;

// Места освобождённых вокруг героя, от центра арены
const SEATS = [[-350, 190], [-270, 330], [-190, 215], [-130, 350], [110, 350], [170, 140], [250, 330], [300, 180]];

// Сцена по шагам: [имя, секунд, кто говорит, реплика]
const STEPS = [
	["press", 1],
	["open", 3],
	["thanks", 2.6, 0, "Мы свободны! Спасибо тебе!"],
	["thanks", 2.6, 1, "Ты настоящий герой, зелёный!"],
	["thanks", 2.6, 2, "Больше никаких опытов! Ура-а-а!"],
	["thanks", 2.4, "ghost", "Летим домой, друзья!"],
	["leave", 3.6]
];

let remote, door, sign, bars, prisoners, freed, center, from, clock, phase, step, time, hearts, nextHeart, hero;
let active = false;
let wasPress = false;

export const isEscaping = () => active;

export function setupEscape(runtime) {
	const first = name => runtime.objects[name].getFirstInstance();
	[remote, door, sign] = ["Remote", "ExitDoor", "DropSign"].map(first);
	remote.isVisible = sign.isVisible = false;
	bars = runtime.objects.CellBars.getAllInstances().map(inst => ({ inst, height: inst.height }));
	for (const name of ["Dim", "EndTitle", "EndText"]) first(name).opacity = 0;
	active = false;
	phase = "wait";
	clock = 0;
	hearts = [];
	freed = null;
	wasPress = false;
}

// После победы управление остаётся у игрока: пульт надо найти и нажать самому
export function updateRemote(runtime, ghost, dt) {
	const press = runtime.keyboard.isKeyDown("KeyE");
	const isPressed = press && !wasPress;
	wasPress = press;
	if (!isDefeated() || !isAlive())
		return;

	if (phase === "wait") {
		phase = "drop";
		center = arenaX();
		const hunter = getHunter();
		from = { x: hunter.x, y: hunter.y };
		remote.isVisible = true;
		stopTalking();
	}

	clock += dt;
	const k = Math.min(1, clock / REMOTE_FLIGHT);
	const x = from.x + (from.x > center ? -130 : 130);
	remote.setPosition(from.x + (x - from.x) * k, from.y + (REMOTE_Y - from.y) * k - Math.sin(k * Math.PI) * 120);
	remote.angle = k < 1 ? k * Math.PI * 2 : 0;
	if (k < 1)
		return;

	sign.isVisible = Math.floor(clock * 4) % 2 === 0;
	sign.setPosition(remote.x, remote.y - 50 + Math.sin(clock * 4) * 5);
	if (clock < GROAN_TIME) {
		say(runtime, getHunter(), GROAN, ghost);
		return;
	}
	if (Math.hypot(ghost.x - remote.x, ghost.y - remote.y) > REACH) {
		hush();
		return;
	}
	say(runtime, remote, QUESTION, ghost, HINT);
	if (isPressed)
		begin(runtime, ghost);
}

function begin(runtime, ghost) {
	active = true;
	step = -1;
	hero = { inst: ghost, width: Math.abs(ghost.width), height: ghost.height };
	sign.isVisible = false;
	hush();
	hideBeam();
	freeze(ghost);
	nextStep(runtime, ghost);
}

const current = () => STEPS[step]?.[0] ?? "end";

function nextStep(runtime, ghost) {
	step++;
	time = 0;
	switch (current()) {
	case "press":
		remote.setAnimation("Pressed");
		sound("button");
		break;
	case "open":
		sound("door");
		music("forest");
		gather(runtime);
		break;
	case "thanks":
		hush();
		if (step === 2)
			sound("home");
		break;
	case "leave":
		hush();
		door.setAnimation("Open");
		sound("door", 1.2);
		face(ghost, 1);
		break;
	}
}

// Пленники с арены вылетают из клеток, остальные прилетают из глубины лаборатории
function gather(runtime) {
	prisoners = getPrisoners();
	const near = prisoners.filter(p => Math.abs(p.x - center) < 427);
	const far = prisoners.filter(p => !near.includes(p));
	far.forEach((p, i) => p.setPosition(center - 520 - i * 80, 160 + (i % 3) * 90));
	const front = runtime.layout.getLayer(FRONT);
	freed = [...near, ...far].map((inst, i) => {
		inst.moveToLayer(front);        // перед дверью, клетками и охотником
		inst.setAnimation(`${inst.animationName}Free`);
		return { inst, seat: SEATS[i % SEATS.length], delay: near.includes(inst) ? 0.9 : 0.3 + i * 0.12, phase: i * 1.3, width: Math.abs(inst.width), height: inst.height };
	});
	nextHeart = 0;
}

export function updateEscape(runtime, ghost, dt) {
	time += dt;
	clock += dt;
	if (step < STEPS.length && time >= STEPS[step][1])
		nextStep(runtime, ghost);

	const name = current();
	const isLeaving = name === "leave" || name === "end";
	const line = STEPS[step];

	if (!isLeaving) {
		const glide = 1 - Math.exp(-2.5 * dt);
		const spot = name === "press" ? { x: remote.x, y: remote.y - 70 } : { x: center + GHOST_SPOT.x, y: GHOST_SPOT.y + Math.sin(clock * 2) * 6 };
		ghost.setPosition(ghost.x + (spot.x - ghost.x) * glide, ghost.y + (spot.y - ghost.y) * glide);
	}

	if (name === "open") {
		// Решётки уезжают вверх
		for (const b of bars) b.inst.height = Math.max(1, b.height * (1 - time / 0.9));
		if (time >= 0.9)
			for (const b of bars) b.inst.isVisible = false;
	}

	if (freed && step > 0) {
		freed.forEach((f, i) => isLeaving ? leave(f, i) : join(f, ghost, dt));
		updateHearts(runtime, !isLeaving, dt);
	}
	if (name === "thanks")
		say(runtime, line[2] === "ghost" ? ghost : freed[line[2]].inst, line[3], ghost);
	if (isLeaving)
		leave(hero, freed.length);

	const end = name === "end" ? time : 0;
	const one = type => runtime.objects[type].getFirstInstance();
	one("Dim").opacity = clamp(end * 0.5, 0, 0.6);
	one("EndTitle").opacity = clamp(end - 0.5);
	one("EndText").opacity = clamp(end - 1.2);
	if (end > 1.3 && runtime.keyboard.isKeyDown("Enter")) {
		active = false;
		clearCheckpoint();
		forgetPickups(runtime);
		resetTitle();
		runtime.goToLayout(NEXT_LAYOUT);
	}
}

function join(f, ghost, dt) {
	f.delay -= dt;
	if (f.delay > 0)
		return;
	const k = 1 - Math.exp(-2.6 * dt);
	const x = center + f.seat[0], y = f.seat[1] + Math.sin(clock * 3 + f.phase) * 10;
	f.inst.setPosition(f.inst.x + (x - f.inst.x) * k, f.inst.y + (y - f.inst.y) * k);
	face(f.inst, ghost.x - f.inst.x);
}

// По очереди летят в дверь, уменьшаясь
function leave(who, order) {
	const { inst } = who;
	const t = current() === "end" ? Infinity : time - 0.5 - order * EXIT_GAP;
	if (t <= 0)
		return;
	const s = who.start ??= { x: inst.x, y: inst.y };
	const k = clamp(t / EXIT_TIME) ** 1.5;
	inst.setPosition(s.x + (center + DOOR.x - s.x) * k, s.y + (DOOR.y - s.y) * k);
	inst.setSize(who.width * (1 - 0.65 * k), who.height * (1 - 0.65 * k));
	inst.opacity = clamp((1 - k) * 6);
}

function updateHearts(runtime, isJoy, dt) {
	nextHeart -= dt;
	if (isJoy && nextHeart <= 0 && step > 1) {
		nextHeart = 0.25;
		const f = freed[Math.floor(Math.random() * freed.length)].inst;
		const inst = runtime.objects.Heart.createInstance(FRONT, f.x, f.y - 40);
		inst.isVisible = true;
		hearts.push({ inst, life: 1.6 });
	}
	hearts = hearts.filter(h => {
		h.life -= dt;
		h.inst.y -= 45 * dt;
		h.inst.opacity = clamp(h.life);
		if (h.life > 0)
			return true;
		h.inst.destroy();
		return false;
	});
}
