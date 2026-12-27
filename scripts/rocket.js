// Финал завода: все детали найдены, призрак собирает ракету, игрок сам нажимает зажигание,
// ракета взлетает, летит через космос и садится на Луну. Дальше будет уровень 5

import { face, freeze } from "./ghost.js";
import { sound, music } from "./audio.js";
import { say, sayAt, hush } from "./speech.js";
import { hideBeam } from "./beam.js";
import { burst } from "./sparks.js";
import { clearCheckpoint } from "./checkpoint.js";
import { resetTitle } from "./title.js";
import { forgetPickups } from "./pickups.js";
import { forgetGifts, stopTalking } from "./citizens.js";
import { arenaX, isDefeated } from "./director.js";
import { PARTS, hasAllParts } from "./parts.js";
import { createMenuInput, isOver } from "./menuinput.js";
import { clamp, random } from "./geometry.js";

const NEXT_LAYOUT = "Layout 1";    // стартовый экран, пока нет уровня на Луне
const LAYER = "Boss";
const PAD = { x: 150, y: 252 };    // ракета на площадке, x от центра арены
const NOZZLE = 134;                // сопло ниже центра ракеты
const SEAT = -24;                  // иллюминатор относительно центра ракеты
const SPOTS = { Engine: 110, Fins: 80, Tank: 56, Hull: -20, Window: -24, Nose: -94 };     // место детали по высоте
const WORK_X = -40;                // где призрак стоит при сборке
const PIECE_TIME = 0.8;            // на одну деталь
const PIECE_FLY = 0.55;
const COUNT = 3;
const HUD = ["Life", "CoinPlate", "CoinIcon", "CoinText", "PathBar", "PathFill", "PathGhost", "PathHome", "PartPlate"];
const COUNT_DIM = 0.45;            // затемнение под цифрами отсчёта
const FULL_FRAME = 7;              // собрана, призрак внутри
const MOON_GROUND_Y = 484;
const LAND_Y = 222;                // ракета стоит на Луне
const WALK = { x: 130, y: 330 };   // куда призрак выходит на Луне
const KEYS = { fire: ["KeyE", "Enter", "Space"] };

// Сцена по шагам: [имя, секунд]
const STEPS = [
	["gather", 2.2], ["build", PARTS.length * PIECE_TIME + 0.3], ["ready", 2.4], ["board", 1.1], ["ignite", Infinity],
	["count", COUNT], ["launch", 4.2], ["space", 9], ["land", 4.4], ["moon", 3.4]
];

let runtime, center, rocket, ship, fire, jet, space, stars, earth, moon, ground, ufo, button, label, title, note, dim;
let ghostSize, step, time, clock, from, placed, piece, readKeys, nextSmoke, counted, isPressed;
let smoke = [];
let active = false;

export const isFlying = () => active;

export function setupRocket(rt) {
	runtime = rt;
	const all = name => runtime.objects[name].getAllInstances();
	const tagged = (name, tag) => all(name).find(q => q.hasTags(tag));
	center = arenaX();
	[rocket, ship] = ["pad", "flight"].map(tag => tagged("Rocket", tag));
	[fire, jet] = ["pad", "flight"].map(tag => tagged("Flame", tag));
	[earth, moon] = ["earth", "moon"].map(tag => tagged("Planet", tag));
	ufo = tagged("Ufo", "flight");
	[space, ground, button, label, title, note] = ["Space", "MoonGround", "Ignite", "KeyLabel", "EndTitle", "EndText"].map(name => all(name)[0]);
	stars = all("Star");
	for (const inst of [rocket, ship, fire, jet, earth, moon, ufo, space, ground, button, label, ...stars]) inst.isVisible = false;
	title.opacity = note.opacity = 0;
	dim = all("Dim")[0];
	dim.opacity = 0;
	active = false;
	smoke = [];
	piece = null;
}

export function checkRocket(ghost) {
	if (active || !isDefeated() || !hasAllParts())
		return;
	active = true;
	step = -1;
	clock = nextSmoke = placed = 0;
	ghostSize = Math.abs(ghost.width);
	stopTalking();
	hideBeam();
	freeze(ghost);
	nextStep(ghost);
}

const current = () => STEPS[step]?.[0] ?? "end";

function nextStep(ghost) {
	step++;
	time = 0;
	from = { x: ghost.x, y: ghost.y };
	hush();
	switch (current()) {
	case "gather":
		sound("home");
		music("factory");
		break;
	case "build":
		rocket.isVisible = true;
		rocket.animationFrame = 0;
		rocket.setPosition(center + PAD.x, PAD.y);
		break;
	case "ready":
		sound("start");
		break;
	case "ignite":
		ghost.isVisible = false;
		rocket.animationFrame = FULL_FRAME;
		sound("pop", 0.8);
		button.isVisible = label.isVisible = true;
		readKeys = createMenuInput(KEYS);
		isPressed = false;
		break;
	case "count":
		button.isVisible = label.isVisible = false;
		sound("button");
		music("");
		counted = COUNT + 1;
		break;
	case "launch":
		title.text = "Пуск!";
		title.opacity = 1;
		fire.isVisible = true;
		sound("launch");
		break;
	case "space":
		title.opacity = 0;
		for (const type of HUD)
			for (const inst of runtime.objects[type].getAllInstances()) inst.isVisible = false;
		for (const inst of runtime.objects.Part.getAllInstances()) inst.isVisible = false;
		for (const inst of [earth, moon, ufo, ship, jet, ...stars]) inst.isVisible = true;
		for (const star of stars) {
			star.setPosition(center + random(-427, 427), random(0, 480));
			star.opacity = random(0.4, 1);
		}
		rocket.isVisible = fire.isVisible = false;
		music("space");
		break;
	case "land":
		earth.isVisible = moon.isVisible = ufo.isVisible = false;
		for (const star of stars) star.isVisible = false;
		ground.isVisible = true;
		sound("launch", 1.2);
		break;
	case "moon":
		jet.isVisible = false;
		ship.animationFrame = FULL_FRAME - 1;
		ghost.isVisible = true;
		face(ghost, 1);
		sound("pop", 1.2);
		break;
	}
}

export function updateRocket(ghost, dt) {
	time += dt;
	clock += dt;
	if (step < STEPS.length && time >= STEPS[step][1])
		nextStep(ghost);
	const name = current();
	SCENES[name](ghost, step < STEPS.length ? clamp(time / STEPS[step][1]) : 1, dt);
	updateSmoke(dt);
}

function resize(inst, size) {
	inst.setSize(size, size);
}

const SCENES = {
	gather(ghost, k, dt) {
		hover(ghost, dt);
		say(runtime, ghost, "Все детали на месте! За работу!", ghost);
	},

	build(ghost, k, dt) {
		// Призрак летает вокруг и ставит детали по одной снизу вверх
		const id = PARTS[placed];
		hover(ghost, dt, id ? PAD.y + SPOTS[id] * 0.8 : 250);
		if (!id)
			return;
		const t = (time - placed * PIECE_TIME) / PIECE_FLY;
		if (!piece) {
			piece = runtime.objects.Part.createInstance(LAYER, ghost.x, ghost.y);
			piece.setAnimation(id);
			piece.isVisible = true;
			piece.colorRgb = [1, 1, 1];
			piece.setSize(80, 80);
			sound("throw", 1.2);
		}
		const q = clamp(t);
		const target = { x: center + PAD.x, y: PAD.y + SPOTS[id] };
		piece.setPosition(ghost.x + (target.x - ghost.x) * q, ghost.y + (target.y - ghost.y) * q - Math.sin(q * Math.PI) * 45);
		piece.angle = (1 - q) * Math.PI * 2;
		if (t < 1)
			return;
		piece.destroy();
		piece = null;
		placed++;
		rocket.animationFrame = placed;
		sound("clank", 0.8 + placed * 0.12);
		burst(runtime, target.x, target.y, 14);
	},

	ready(ghost, k, dt) {
		hover(ghost, dt);
		say(runtime, ghost, "Ракета готова! Братишка, я лечу к тебе!", ghost);
	},

	board(ghost, k) {
		const x = center + PAD.x, y = PAD.y + SEAT;
		ghost.setPosition(from.x + (x - from.x) * k, from.y + (y - from.y) * k - Math.sin(k * Math.PI) * 70);
		resize(ghost, ghostSize * (1 - 0.75 * k));
	},

	ignite() {
		// Ждёт игрока: клавиша или щелчок по кнопке
		const { fire: press, pointer } = readKeys(runtime);
		button.animationFrame = Math.floor(clock * 3) % 2;
		label.y = button.y - 4 + button.animationFrame * 4;
		isPressed ||= press || pointer.isClick && isOver(button, pointer);
		if (isPressed)
			time = Infinity;
	},

	count() {
		const left = COUNT - Math.floor(time);
		if (left !== counted && left > 0) {
			counted = left;
			title.text = String(left);
			sound("pop", 0.7 + (COUNT - left) * 0.2);
		}
		title.opacity = 1 - (time % 1) * 0.5;
		dim.opacity = COUNT_DIM * clamp(time * 3);
		rocket.x = center + PAD.x + Math.sin(clock * 60) * time * 0.8;
		puff(center + PAD.x, 385, 0.16 - time * 0.03);
	},

	launch(ghost, k) {
		const rise = 46 * time * time;
		rocket.setPosition(center + PAD.x + Math.sin(clock * 55) * 2.5, PAD.y - rise);
		fire.setPosition(rocket.x, rocket.y + NOZZLE);
		title.opacity = clamp(2 - time);
		dim.opacity = COUNT_DIM * title.opacity;
		if (rise < 420)
			puff(rocket.x, Math.min(390, rocket.y + NOZZLE + 70), 0.035);
		// Небо темнеет, начинается космос
		space.isVisible = true;
		space.setPosition(center, 240);
		space.opacity = clamp((k - 0.72) / 0.26);
	},

	space(ghost, k, dt) {
		for (const star of stars) {
			star.y += (260 + star.opacity * 380) * dt;
			if (star.y > 490)
				star.setPosition(center + random(-427, 427), -12);
		}
		earth.setPosition(center - 190, 500 + k * 420);
		moon.setPosition(center + 215, -150 + k * 330);
		const enter = 1 - (1 - clamp(k * 5)) ** 3;
		fly(center - 60 + Math.sin(clock * 1.3) * 26, 660 - enter * 390 + Math.sin(clock * 1.9) * 12, 0.12 + Math.sin(clock * 1.3 + 0.6) * 0.1);
		// Тарелка с братишкой обгоняет ракету
		const u = clamp((k - 0.2) / 0.6);
		ufo.setPosition(center - 620 + u * 1250, 330 - u * 210 + Math.sin(clock * 4) * 9);
		if (u > 0.55 && u < 0.9)
			sayAt(ufo, "Бра-а-атик! Я ту-у-ут!", clamp(ufo.x + 40, center - 250, center + 250), ufo.y + 120, "", -1);
		else if (k > 0.8)
			sayAt(ship, "Луна! Они летят туда!", center - 200, 70);
		else
			hush();
	},

	land(ghost, k) {
		// Небо и земля Луны выезжают навстречу, ракета тормозит
		const near = 1 - (1 - clamp(k * 2)) ** 3;
		ground.setPosition(center, MOON_GROUND_Y + 200 * (1 - near));
		const down = 1 - (1 - k) ** 2;
		fly(center - 60 + Math.sin(clock * 3) * 8 * (1 - k), -170 + (LAND_Y + 170) * down, Math.sin(clock * 2.4) * 0.08 * (1 - k));
		if (k > 0.6)
			puff(ship.x, 395, 0.05);
		if (k === 1)
			burst(runtime, ship.x, 390, 10);
	},

	moon(ghost, k) {
		ship.setPosition(center - 60, LAND_Y);
		ship.angle = 0;
		const q = 1 - (1 - clamp(k * 2.6)) ** 2;
		ghost.setPosition(ship.x + WALK.x * q, LAND_Y + SEAT + (WALK.y - LAND_Y - SEAT) * q - Math.sin(q * Math.PI) * 60);
		resize(ghost, ghostSize * (0.25 + 0.75 * q));
		if (k > 0.4)
			say(runtime, ghost, "Вот и Луна. Держись, братишка, я уже близко!", ghost);
	},

	end(ghost) {
		hush();
		ghost.y = WALK.y + Math.sin(clock * 2.4) * 5;
		title.text = "Луна!";
		note.text = "Братишка где-то здесь. Продолжение следует\nEnter — выбор уровня";
		dim.opacity = clamp(time * 0.5, 0, 0.6);
		title.opacity = clamp(time - 0.5);
		note.opacity = clamp(time - 1.2);
		if (time > 1.3 && runtime.keyboard.isKeyDown("Enter")) {
			active = false;
			clearCheckpoint();
			forgetPickups(runtime);
			forgetGifts();
			resetTitle();
			runtime.goToLayout(NEXT_LAYOUT);
		}
	}
};

function hover(ghost, dt, y = 250) {
	const k = 1 - Math.exp(-3.5 * dt);
	ghost.setPosition(ghost.x + (center + WORK_X - ghost.x) * k, ghost.y + (y + Math.sin(clock * 3) * 8 - ghost.y) * k);
	face(ghost, 1);
}

function fly(x, y, angle) {
	ship.setPosition(x, y);
	ship.angle = angle;
	jet.setPosition(x - Math.sin(angle) * NOZZLE, y + Math.cos(angle) * NOZZLE);
	jet.angle = angle;
}

// Клубы дыма расходятся по земле в обе стороны; pause: сколько секунд между ними
function puff(x, y, pause) {
	if (clock < nextSmoke)
		return;
	nextSmoke = clock + pause;
	for (const side of [-1, 1]) {
		const inst = runtime.objects.Smoke.createInstance(LAYER_FRONT[current()] ?? LAYER, x + side * 10, y + random(-6, 6));
		inst.animationFrame = Math.floor(random(0, 3));
		inst.isVisible = true;
		smoke.push({ inst, vx: side * random(70, 210), vy: random(-45, 5), life: random(0.8, 1.5), size: random(50, 80) });
	}
}
const LAYER_FRONT = { land: "Flight" };

function updateSmoke(dt) {
	smoke = smoke.filter(s => {
		s.life -= dt;
		s.vx *= Math.exp(-1.2 * dt);
		s.size += 45 * dt;
		s.inst.setPosition(s.inst.x + s.vx * dt, s.inst.y + s.vy * dt);
		resize(s.inst, s.size);
		s.inst.opacity = clamp(s.life * 1.4);
		if (s.life > 0)
			return true;
		s.inst.destroy();
		return false;
	});
}

// Тряска камеры во время зажигания и взлёта
export function shakeCamera() {
	const power = { count: time * 1.2, launch: 6 * clamp(1.4 - time / 3) }[current()] ?? 0;
	if (power > 0)
		runtime.layout.scrollTo(center + random(-power, power), runtime.layout.height / 2);
}
