// Босс завода: дух директора и его помощница бухгалтерша.
// Директор кидает шестерни веером, роняет гайки с потолка, падает прессом и вызывает машины.
// Бухгалтерша летает рядом и бросает отчёты; подбитая, уходит на обед и возвращается.
// wait -> intro -> hover -> (throw | rain | aim -> press -> stuck) -> hover ... -> dying -> dead

import { face, hurtGhost, isAlive } from "./ghost.js";
import { sound, music, vary } from "./audio.js";
import { say, sayAt, hush } from "./speech.js";
import { burst } from "./sparks.js";
import { throwAt, dropAt, shootTrash, clearTrash } from "./trash.js";
import { callCar, fireSpark, clearShots, retreatAll } from "./machines.js";
import { dropEngine } from "./parts.js";
import { random, clamp, distanceToSegment } from "./geometry.js";

const HITS = 14;
const CAR_CALLS = [6];         // при таком остатке сил вызывает машину
const HOME_OFFSET = 230;           // директор висит правее центра арены
const START_DISTANCE = 190;
const HALF = 330;
const HEAD_Y = -45;                // центры головы и туловища относительно центра картинки
const BODY_Y = 55;
const BODY_RADIUS = 78;
const BEAM_RADIUS = 92;
const ATTACKS = ["throw", "press", "rain"];
const PRESS = { aim: 1.2, top: 125, bottom: 285, speed: 950, stuck: 0.9 };
const RAIN = { half: 380, warning: 1.1, count: 3 };
const INTRO_TIME = 2.7;
const DYING_TIME = 5;
const SHOUT_TIME = 1.8;
const INTRO = [
	["boss", "Призрак на заводе? Без пропуска?!"],
	["helper", "Шеф, он вынес пять деталей! Это недостача!"],
	["boss", "Двигатель не отдам! Он на балансе!"]
];
const CAR_SHOUT = "Машину мне! Сверхурочно!";
const LAST_WORDS = "Мой квартальный план... провалился...";
const HELPER_WORDS = "А я... а я в отпуск!";
const ENGINE_OFFSET = -60;

const HELPER = { hits: 3, speed: 130, radius: 46, beam: 56, gap: [4, 5.2], toss: 0.45, lunch: 7, floor: 340 };
const LUNCH = "Обеденный перерыв!";

let boss, helper, size, home, center, state, timer, clock, health, lastShot, flash, scale, turn, shout, line;
let signs = [];

const isFighting = () => ["hover", "aim", "press", "stuck"].includes(state);
export const arenaX = () => center;
export const arenaCenter = () => (state === "wait" ? null : center);
export const isDefeated = () => state === "dead";

export function setupDirector(runtime) {
	boss = runtime.objects.Director.getFirstInstance();
	size = { w: boss.width, h: boss.height };
	home = { x: boss.x, y: boss.y };
	center = boss.x - HOME_OFFSET;
	state = "wait";
	timer = clock = flash = turn = shout = line = 0;
	health = HITS;
	lastShot = -1;
	scale = 1;
	signs = [];
	const inst = runtime.objects.Accountant.getFirstInstance();
	helper = { inst, state: "work", timer: 2, hits: HELPER.hits, lastShot: -1, flash: 0, shout: 0 };
	face(inst, -1);
	face(boss, -1);
}

function enter(next, time) {
	state = next;
	timer = time;
}

// Чем меньше сил, тем злее директор
const rage = () => 1 - health / HITS;

export function updateDirector(runtime, ghost, dt) {
	if (state === "dead")
		return;
	clock += dt;
	timer -= dt;
	flash -= dt;

	// Пока бой идёт, с арены не улететь
	if (state !== "wait") {
		const half = runtime.viewportWidth / 2 - 48;
		ghost.x = clamp(ghost.x, center - half, center + half);
	}

	switch (state) {
	case "wait":
		boss.y = home.y + Math.sin(clock * 1.4) * 8;
		if (ghost.x > center - START_DISTANCE && isAlive()) {
			enter("intro", INTRO_TIME);
			sound("roar", 1.1);
			music("boss");
		}
		break;

	case "intro":
		if (INTRO[line][0] === "boss")
			say(runtime, boss, INTRO[line][1], ghost);
		else
			helperSays(INTRO[line][1], ghost);
		if (timer <= 0) {
			hush();
			timer = INTRO_TIME;
			if (++line === INTRO.length)
				enter("hover", 0.8);
		}
		break;

	case "hover":
		glide(home.x, home.y + Math.sin(clock * 1.4) * 40, 2.4, dt);
		if (timer <= 0 && isAlive())
			attack(runtime, ghost);
		break;

	case "aim":
		// Висит над призраком и дрожит: пора улетать вбок
		glide(clamp(ghost.x, center - HALF, center + HALF), PRESS.top, timer > 0.35 ? 5 : 0, dt);
		boss.x += Math.sin(clock * 60) * 2;
		if (timer <= 0) {
			enter("press", 1);
			sound("charge", 1.2);
		}
		break;

	case "press":
		boss.y = Math.min(PRESS.bottom, boss.y + PRESS.speed * dt);
		if (boss.y === PRESS.bottom) {
			enter("stuck", PRESS.stuck - rage() * 0.3);
			sound("crash", 0.6);
			burst(runtime, boss.x, 410, 14);
			for (const angle of [0, Math.PI]) fireSpark(runtime, boss.x + Math.cos(angle) * 90, 395, angle);
		}
		break;

	case "stuck":
		if (timer <= 0)
			calmDown(1.9 - rage() * 0.6);
		break;

	case "dying":
		dying(runtime, ghost, dt);
		break;
	}

	if (shout > 0) {
		shout -= dt;
		if (shout > 0 && isFighting())
			say(runtime, boss, CAR_SHOUT, ghost);
		else
			hush();
	}

	const side = Math.sign(ghost.x - boss.x) || -1;
	const pulse = 1 + Math.sin(clock * 3) * 0.015;
	const squash = state === "stuck" ? 0.88 + 0.12 * (1 - clamp(timer / PRESS.stuck)) : 1;
	boss.setSize(size.w * scale * pulse / squash * side, size.h * scale * (2 - pulse) * squash);
	boss.colorRgb = flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
	updateSigns(runtime);
	for (const s of signs) s.time -= dt;
	updateHelper(runtime, ghost, dt);

	if (isFighting() && [HEAD_Y, BODY_Y].some(dy => Math.hypot(ghost.x - boss.x, ghost.y - boss.y - dy * scale) < BODY_RADIUS * scale + 25))
		hurtGhost(ghost, boss);
}

function dying(runtime, ghost, dt) {
	const { inst } = helper;
	const isLast = timer < DYING_TIME / 2;
	if (!isLast) {
		say(runtime, boss, LAST_WORDS, ghost);
	} else {
		if (inst.animationName !== "Toss")
			inst.setAnimation("Toss");
		if (timer > 0.4)
			helperSays(HELPER_WORDS, ghost);
		else
			hush();
		if (timer < 1.2)
			inst.setPosition(inst.x + 420 * dt, inst.y - 160 * dt);
	}
	glide(home.x, home.y, 2, dt);
	boss.x += Math.sin(clock * 70) * 3;
	scale = Math.max(0.2, scale - 0.16 * dt);
	boss.opacity = Math.min(1, timer / 1.2);
	if (Math.random() < dt * 9)
		burst(runtime, boss.x + random(-90, 90) * scale, boss.y + random(-90, 90) * scale, 8);
	if (timer > 0)
		return;
	hush();
	burst(runtime, boss.x, boss.y, 30);
	boss.isVisible = inst.isVisible = false;
	state = "dead";
	dropEngine(boss.x, boss.y, center + ENGINE_OFFSET);
}

function calmDown(pause) {
	boss.setAnimation("Idle");
	enter("hover", pause);
}

function glide(x, y, rate, dt) {
	const k = 1 - Math.exp(-rate * dt);
	boss.setPosition(boss.x + (x - boss.x) * k, boss.y + (y - boss.y) * k);
}

function attack(runtime, ghost) {
	switch (ATTACKS[turn++ % ATTACKS.length]) {
	case "throw": {
		const count = 2 + Math.round(rage() * 2);
		const from = { x: boss.x + Math.sign(boss.width) * 130, y: boss.y };
		for (let i = 0; i < count; i++)
			throwAt(runtime, from, ghost, "Gear", (i - (count - 1) / 2) * 160);
		calmDown(2.7 - rage() * 0.7);
		break;
	}
	case "rain":
		boss.setAnimation("Angry");
		sound("roar", 1.5);
		warnRain(runtime, ghost);
		enter("hover", 2.8 - rage() * 0.5);
		break;
	case "press":
		boss.setAnimation("Angry");
		sound("horn", 0.7);
		enter("aim", PRESS.aim - rage() * 0.15);
		break;
	}
}

// Значки вверху показывают, куда упадут гайки; один всегда над призраком
function warnRain(runtime, ghost) {
	const count = RAIN.count + Math.round(rage() * 2);
	for (let i = 0; i < count; i++) {
		const x = i === 0 ? ghost.x : center - RAIN.half + (i - 1 + Math.random()) * RAIN.half * 2 / (count - 1);
		const inst = runtime.objects.DropSign.createInstance("Boss", x, 78);
		inst.isVisible = true;
		signs.push({ inst, time: RAIN.warning + i * 0.12 });
	}
}

function updateSigns(runtime) {
	signs = signs.filter(s => {
		s.inst.isVisible = Math.floor(s.time * 8) % 2 === 0;
		if (s.time > 0 && isFighting())
			return true;
		if (isFighting())
			dropAt(runtime, s.inst.x, "Nut");
		s.inst.destroy();
		return false;
	});
}

// Облачко под бухгалтершей и сбоку от призрака: вверху слева полка с деталями
function helperSays(text, ghost) {
	const { inst } = helper;
	const x = inst.x + (inst.x < ghost.x ? -120 : 120);
	sayAt(inst, text, clamp(x, center - 258, center + 258), Math.max(230, inst.y + 145), "", -1);
}

function setHelper(next, time, animation) {
	helper.state = next;
	helper.timer = time;
	helper.inst.setAnimation(animation);
}

function updateHelper(runtime, ghost, dt) {
	const { inst } = helper;
	helper.timer -= dt;
	helper.flash -= dt;
	inst.colorRgb = helper.flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
	if (!isFighting())
		return;
	face(inst, ghost.x - inst.x);

	if (helper.state === "lunch") {
		inst.y = Math.min(HELPER.floor, inst.y + 260 * dt);
		if (helper.shout > 0) {
			helper.shout -= dt;
			if (helper.shout > 0 && shout <= 0)
				say(runtime, inst, LUNCH, ghost);
			else if (shout <= 0)
				hush();
		}
		if (helper.timer <= 0) {
			helper.hits = HELPER.hits;
			setHelper("work", random(...HELPER.gap), "Count");
		}
		return;
	}

	// Облетает призрака с другой стороны от директора
	const side = boss.x > ghost.x ? -1 : 1;
	const x = clamp(ghost.x + side * 260, center - 370, center + 370);
	const y = 165 + Math.sin(clock * 1.9) * 40;
	const d = Math.hypot(x - inst.x, y - inst.y) || 1;
	const step = Math.min(d, HELPER.speed * dt);
	inst.setPosition(inst.x + (x - inst.x) / d * step, inst.y + (y - inst.y) / d * step);

	if (helper.timer <= 0 && isAlive()) {
		if (helper.state === "work") {
			setHelper("toss", HELPER.toss, "Toss");
		} else {
			throwAt(runtime, { x: inst.x, y: inst.y - 30 }, ghost, "Paper");
			if (rage() > 0.5)
				throwAt(runtime, { x: inst.x, y: inst.y - 30 }, ghost, "Paper", 170);
			setHelper("work", random(...HELPER.gap), "Count");
		}
	}
	if (Math.hypot(ghost.x - inst.x, ghost.y - inst.y) < HELPER.radius + 10)
		hurtGhost(ghost, inst);
}

// Луч сбивает летящие детали и один раз за выстрел ранит директора и бухгалтершу
export function hitDirector(runtime, from, to, shot) {
	shootTrash(runtime, from, to);
	if (!isFighting())
		return;

	if (helper.state !== "lunch" && shot !== helper.lastShot && distanceToSegment(helper.inst, from, to) < HELPER.beam) {
		helper.lastShot = shot;
		helper.flash = 0.18;
		helper.hits--;
		sound("bosshit", vary(1.4));
		burst(runtime, helper.inst.x, helper.inst.y, 6);
		if (helper.hits === 0) {
			setHelper("lunch", HELPER.lunch, "Lunch");
			helper.shout = SHOUT_TIME;
		}
	}

	const isHit = [HEAD_Y, BODY_Y].some(dy => distanceToSegment({ x: boss.x, y: boss.y + dy * scale }, from, to) < BEAM_RADIUS * scale);
	if (shot === lastShot || !isHit)
		return;
	lastShot = shot;
	flash = 0.18;
	health--;
	scale -= 0.012;
	sound("bosshit", vary());
	burst(runtime, boss.x, boss.y, 10);

	if (CAR_CALLS.includes(health)) {
		shout = SHOUT_TIME;
		callCar(runtime, center + (runtime.objects.Ghost.getFirstInstance().x > center ? -400 : 400));
	}
	if (health === 0) {
		hush();
		boss.setAnimation("Angry");
		enter("dying", DYING_TIME);
		setHelper("work", 0, "Count");
		clearTrash(runtime);
		clearShots(runtime);
		retreatAll();
		music("");
		sound("bossdie");
	}
}
