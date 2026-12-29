// Финал: призрак долетает до дома-мухомора, семья встречает его

import { face, freeze } from "./ghost.js";
import { sound } from "./audio.js";
import { say, hush } from "./speech.js";
import { hideBeam } from "./beam.js";
import { retreatAll } from "./spirits.js";
import { passLevel } from "./checkpoint.js";
import { forgetPickups } from "./pickups.js";
import { forgetGifts } from "./citizens.js";
import { stopTalking } from "./residents.js";

const TRIGGER = 440;                  // px до дома, где начинается сцена
const MEETING = { x: -262, y: 380 };  // место встречи: x от дома, y на сцене
const LINE_TIME = 2.8;
const SCRIPT = [
	["Grandpa", "Внучок! Наконец-то ты дома!"],
	["Kid", "Ура-а-а! Ты вернулся!"],
	["Mom", "Мы так тебя ждали, родной!"],
	["Ghost", "Я дома!"],
	["Grandpa", "Отдохни, внучок. Завтра нужно выручать город!"]
];

export const finishX = runtime => runtime.objects.House.getFirstInstance().x + MEETING.x;

let house, cast, time, hearts, nextHeart;
let active = false;

export const isEnding = () => active;

export function setupEnding(runtime) {
	house = runtime.objects.House.getFirstInstance();
	cast = {};
	for (const inst of runtime.objects.Family.getAllInstances()) {
		cast[inst.animationName] = inst;
		face(inst, -1);
	}
	active = false;
	hearts = [];
	for (const name of ["Dim", "EndTitle", "EndText"]) runtime.objects[name].getFirstInstance().opacity = 0;
}

export function checkEnding(ghost) {
	if (active || ghost.x < house.x - TRIGGER)
		return;
	active = true;
	time = -1;                          // секунда на подлёт
	nextHeart = 0;
	cast.Ghost = ghost;
	stopTalking();
	hideBeam();
	retreatAll();
	freeze(ghost);
	sound("home");
}

export function updateEnding(runtime, ghost, dt) {
	time += dt;
	const k = 1 - Math.exp(-2.2 * dt);
	ghost.x += (house.x + MEETING.x - ghost.x) * k;
	ghost.y += (MEETING.y - ghost.y) * k;
	face(ghost, 1);
	const layout = runtime.layout;
	layout.scrollX += (layout.width - runtime.viewportWidth / 2 - layout.scrollX) * k;

	updateHearts(runtime, dt);
	if (time < 0)
		return;

	const line = SCRIPT[Math.floor(time / LINE_TIME)];
	if (line) {
		say(runtime, cast[line[0]], line[1], ghost);
		return;
	}

	hush();
	const t = time - SCRIPT.length * LINE_TIME;
	runtime.objects.Dim.getFirstInstance().opacity = Math.min(0.6, t * 0.5);
	runtime.objects.EndTitle.getFirstInstance().opacity = clamp(t - 0.6);
	runtime.objects.EndText.getFirstInstance().opacity = clamp(t - 1.4);
	if (t > 0)
		passLevel();
	if (t > 1.4 && runtime.keyboard.isKeyDown("Enter")) {
		active = false;
		forgetPickups(runtime);
		forgetGifts();
		runtime.goToLayout("Layout 2");
	}
}

const clamp = v => Math.max(0, Math.min(1, v));

function updateHearts(runtime, dt) {
	nextHeart -= dt;
	if (time > 0 && nextHeart <= 0) {
		nextHeart = 0.35;
		const all = Object.values(cast);
		const from = all[Math.floor(Math.random() * all.length)];
		const inst = runtime.objects.Heart.createInstance("Layer 0", from.x + (Math.random() - 0.5) * 60, from.y - 30);
		inst.isVisible = true;
		hearts.push({ inst, life: 1.8, phase: Math.random() * 6 });
	}
	hearts = hearts.filter(h => {
		h.life -= dt;
		if (h.life <= 0) {
			h.inst.destroy();
			return false;
		}
		h.inst.setPosition(h.inst.x + Math.sin(h.life * 5 + h.phase) * 25 * dt, h.inst.y - 45 * dt);
		h.inst.opacity = Math.min(1, h.life);
		return true;
	});
}
