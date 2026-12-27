// Начало уровня на Луне: ракета садится, призрак выходит, мимо проносится тарелка с братишкой.
// После гибели сцена не повторяется, Enter или пробел пропускает. Ракета остаётся стоять

import { face, freeze, release, isAfterDeath } from "./ghost.js";
import { delayBeam } from "./beam.js";
import { sound, music } from "./audio.js";
import { say, sayAt, hush } from "./speech.js";
import { createMenuInput } from "./menuinput.js";
import { SEAT, pose, puff, updateSmoke, resize } from "./flight.js";
import { clamp } from "./geometry.js";

const START = { x: 340, y: 330 };
const FULL_FRAME = 7;              // призрак в иллюминаторе
const EMPTY_FRAME = 6;
const HINT = "Enter — пропустить";
const SKIP_KEYS = { skip: ["Enter", "Space"] };

// Сцена по шагам: [имя, секунд]
const STEPS = [["land", 3.2], ["out", 1.1], ["look", 2.4], ["pass", 3.4], ["vow", 2.8]];

let runtime, rocket, jet, ufo, pad, ghostSize, step, time, clock, readKeys;
let active = false;

export function startLanding(rt) {
	runtime = rt;
	const tagged = (name, tag) => runtime.objects[name].getAllInstances().find(q => q.hasTags(tag));
	rocket = tagged("Rocket", "pad");
	jet = tagged("Flame", "pad");
	ufo = tagged("Ufo", "scene");
	pad = { x: rocket.x, y: rocket.y };
	rocket.animationFrame = EMPTY_FRAME;
	active = !isAfterDeath();
	if (!active)
		return;
	const ghost = runtime.objects.Ghost.getFirstInstance();
	ghostSize = Math.abs(ghost.width);
	freeze(ghost);
	ghost.isVisible = false;
	rocket.animationFrame = FULL_FRAME;
	jet.isVisible = true;
	step = time = clock = 0;
	readKeys = createMenuInput(SKIP_KEYS);
	music("space");
	sound("launch", 1.2);
}

// Возвращает true, пока идёт сцена
export function updateLanding(ghost, dt) {
	if (!active)
		return false;
	updateSmoke(dt);
	time += dt;
	clock += dt;
	if (readKeys(runtime).skip) {
		finish(ghost);
		return false;
	}
	if (time >= STEPS[step][1]) {
		step++;
		time = 0;
		hush();
		if (step === STEPS.length) {
			finish(ghost);
			return false;
		}
		begin(ghost, STEPS[step][0]);
	}
	play(ghost, STEPS[step][0], time / STEPS[step][1]);
	return true;
}

function begin(ghost, name) {
	if (name === "out") {
		jet.isVisible = false;
		pose(rocket, jet, pad.x, pad.y);
		rocket.animationFrame = EMPTY_FRAME;
		ghost.isVisible = true;
		sound("pop", 1.2);
	} else if (name === "pass") {
		ufo.isVisible = true;
		sound("ufo");
	} else if (name === "vow") {
		ufo.isVisible = false;
		music("moon");
	}
}

function play(ghost, name, k) {
	const bob = Math.sin(clock * 2.4) * 5;
	switch (name) {
	case "land": {
		const down = 1 - (1 - k) ** 2;
		pose(rocket, jet, pad.x + Math.sin(clock * 3) * 8 * (1 - k), -190 + (pad.y + 190) * down, Math.sin(clock * 2.4) * 0.07 * (1 - k));
		if (k > 0.55)
			puff(pad.x, 398, 0.06);
		break;
	}
	case "out": {
		const q = 1 - (1 - k) ** 2;
		ghost.setPosition(pad.x + (START.x - pad.x) * q, pad.y + SEAT + (START.y - pad.y - SEAT) * q - Math.sin(q * Math.PI) * 60);
		resize(ghost, ghostSize * (0.25 + 0.75 * q));
		face(ghost, 1);
		break;
	}
	case "look":
		ghost.setPosition(START.x, START.y + bob);
		say(runtime, ghost, "Вот и Луна! Где же ты, братишка?", ghost, HINT);
		break;
	case "pass":
		ghost.setPosition(START.x, START.y + bob);
		ufo.setPosition(-150 + 1200 * k, 150 - 60 * k + Math.sin(clock * 4) * 9);
		if (k > 0.12 && k < 0.85)
			sayAt(ufo, "Бра-а-атик, спаси! Я ту-у-ут!", clamp(ufo.x + 30, 170, 690), 262, HINT, -1);
		else
			hush();
		break;
	case "vow":
		ghost.setPosition(START.x, START.y + bob);
		say(runtime, ghost, "Вон их тарелка! Держись, я лечу!", ghost, HINT);
		break;
	}
}

function finish(ghost) {
	active = false;
	hush();
	jet.isVisible = ufo.isVisible = false;
	pose(rocket, jet, pad.x, pad.y);
	rocket.animationFrame = EMPTY_FRAME;
	ghost.isVisible = true;
	resize(ghost, ghostSize);
	ghost.setPosition(START.x, START.y);
	face(ghost, 1);
	release(ghost);
	delayBeam();
	music("moon");
}
