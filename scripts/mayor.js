// Босс города: дух мэра у ратуши. Кидается мусором веером, роняет мусор с неба, бросается сам и зовёт охрану.
// wait -> intro -> hover -> (throw | windup -> charge | rain) -> hover ... -> dying -> dead

import { award } from "./goods.js";
import { hurtGhost, isAlive } from "./ghost.js";
import { sound, music, vary } from "./audio.js";
import { say, hush } from "./speech.js";
import { burst } from "./sparks.js";
import { throwAt, dropAt, shootTrash, clearTrash } from "./trash.js";
import { summon, retreatAll } from "./cityspirits.js";
import { random, clamp, distanceToSegment } from "./geometry.js";

const HITS = 14;
const GUARD_CALLS = [6];           // при таком остатке сил зовёт двух охранников
const HOME_OFFSET = 230;           // мэр висит правее центра арены
const START_DISTANCE = 190;
const HEAD_Y = -45;                // центры головы и туловища относительно центра картинки
const BODY_Y = 55;
const BODY_RADIUS = 80;
const BEAM_RADIUS = 95;
const CHARGE_SPEED = 470;
const RAIN_HALF = 380;             // мусор падает на такую ширину от центра арены
const RAIN_WARNING = 1;            // сколько мигают значки до падения
const ATTACKS = ["throw", "rain", "throw", "charge"];
const INTRO = "Призрак? В моём городе? Без прописки?! Вон!";
const LAST_WORDS = "Мой город... Кто же теперь... насорит?..";
const GUARDS = "Охрана! Вышвырнуть его!";
const INTRO_TIME = 3;
const SHOUT_TIME = 1.8;
const DYING_TIME = 3;

let boss, size, home, center, state, timer, clock, health, lastShot, flash, angle, scale, turn, shout;
let signs = [];

const isFighting = () => state === "hover" || state === "windup" || state === "charge";
export const arenaX = () => center;
// Камера остаётся у ратуши и после победы: там финальная сцена
export const arenaCenter = () => (state === "wait" ? null : center);
export const isDefeated = () => state === "dead";

export function setupMayor(runtime) {
	boss = runtime.objects.Mayor.getFirstInstance();
	size = { w: boss.width, h: boss.height };
	home = { x: boss.x, y: boss.y };
	center = boss.x - HOME_OFFSET;
	state = "wait";
	timer = clock = flash = angle = turn = shout = 0;
	health = HITS;
	lastShot = -1;
	scale = 1;
	signs = [];
}

function enter(next, time) {
	state = next;
	timer = time;
}

// Чем меньше сил, тем злее мэр
const rage = () => 1 - health / HITS;

export function updateMayor(runtime, ghost, dt) {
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
		if (ghost.x > center - START_DISTANCE && isAlive()) {
			enter("intro", INTRO_TIME);
			sound("roar", 1.2);
			music("boss");
		}
		break;

	case "intro":
		say(runtime, boss, INTRO, ghost);
		if (timer <= 0) {
			hush();
			enter("hover", 0.8);
		}
		break;

	case "hover":
		glide(home.x, home.y + Math.sin(clock * 1.4) * 45, 2.5, dt);
		if (timer <= 0 && isAlive())
			attack(runtime, ghost);
		break;

	case "windup":
		// Дрожит и пятится: пора уворачиваться
		boss.x = home.x + 25 + Math.sin(clock * 60) * 5;
		if (timer <= 0) {
			angle = Math.atan2(ghost.y - boss.y - 10, ghost.x - boss.x);
			enter("charge", 0.95);
			sound("charge");
		}
		break;

	case "charge": {
		const speed = CHARGE_SPEED * (1 + rage() * 0.3);
		boss.x = clamp(boss.x + Math.cos(angle) * speed * dt, center - 330, center + 330);
		boss.y = clamp(boss.y + Math.sin(angle) * speed * dt, 110, 310);
		if (timer <= 0)
			calmDown(2 - rage() * 0.7);
		break;
	}

	case "dying":
		say(runtime, boss, LAST_WORDS, ghost);
		boss.x += Math.sin(clock * 70) * 3;
		scale = Math.max(0.2, scale - 0.25 * dt);
		boss.opacity = Math.min(1, timer / 1.2);
		if (Math.random() < dt * 9)
			burst(runtime, boss.x + random(-90, 90) * scale, boss.y + random(-90, 90) * scale, 8);
		if (timer <= 0) {
			hush();
			burst(runtime, boss.x, boss.y, 30);
			boss.isVisible = false;
			state = "dead";
		}
		break;
	}

	if (shout > 0) {
		shout -= dt;
		if (shout > 0 && isFighting())
			say(runtime, boss, GUARDS, ghost);
		else
			hush();
	}

	const side = state === "charge" ? Math.sign(Math.cos(angle)) || -1 : Math.sign(ghost.x - boss.x) || -1;
	const pulse = 1 + Math.sin(clock * 3) * 0.015;
	boss.setSize(size.w * scale * pulse * side, size.h * scale * (2 - pulse));
	boss.colorRgb = flash > 0 ? [0.55, 1, 0.6] : [1, 1, 1];
	updateSigns(runtime, dt);

	if (isFighting() && [HEAD_Y, BODY_Y].some(dy => Math.hypot(ghost.x - boss.x, ghost.y - boss.y - dy * scale) < BODY_RADIUS * scale + 25))
		hurtGhost(ghost, boss);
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
		const from = { x: boss.x + Math.sign(boss.width) * -130, y: boss.y - 20 };
		for (let i = 0; i < count; i++)
			throwAt(runtime, from, ghost, null, (i - (count - 1) / 2) * 160);
		calmDown(2.6 - rage() * 0.7);
		break;
	}
	case "rain":
		boss.setAnimation("Angry");
		sound("roar", 1.6);
		warnRain(runtime, ghost);
		enter("hover", 2.9 - rage() * 0.5);
		break;
	case "charge":
		boss.setAnimation("Angry");
		sound("roar", 1.35);
		enter("windup", 0.9 - rage() * 0.2);
		break;
	}
}

// Значки вверху показывают, куда упадёт мусор; один всегда над призраком
function warnRain(runtime, ghost) {
	const count = 4 + Math.round(rage() * 2);
	for (let i = 0; i < count; i++) {
		const x = i === 0 ? ghost.x : center - RAIN_HALF + (i - 1 + Math.random()) * RAIN_HALF * 2 / (count - 1);
		const inst = runtime.objects.DropSign.createInstance("Boss", x, 78);
		inst.isVisible = true;
		signs.push({ inst, time: RAIN_WARNING + i * 0.12 });
	}
}

function updateSigns(runtime, dt) {
	signs = signs.filter(s => {
		s.time -= dt;
		s.inst.isVisible = Math.floor(s.time * 8) % 2 === 0;
		if (s.time > 0 && isFighting())
			return true;
		if (isFighting())
			dropAt(runtime, s.inst.x);
		s.inst.destroy();
		return false;
	});
}

// Луч сбивает мусор и один раз за выстрел ранит мэра
export function hitMayor(runtime, from, to, shot) {
	shootTrash(runtime, from, to);
	const isHit = [HEAD_Y, BODY_Y].some(dy => distanceToSegment({ x: boss.x, y: boss.y + dy * scale }, from, to) < BEAM_RADIUS * scale);
	if (!isFighting() || shot === lastShot || !isHit)
		return;

	lastShot = shot;
	flash = 0.18;
	health--;
	scale -= 0.015;
	sound("bosshit", vary());
	burst(runtime, boss.x, boss.y, 10);

	if (GUARD_CALLS.includes(health)) {
		shout = SHOUT_TIME;
		for (const side of [-1, 1]) summon(runtime, center + side * 340, 110);
	}
	if (health === 0) {
		award("mayor");
		boss.setAnimation("Angry");
		enter("dying", DYING_TIME);
		clearTrash(runtime);
		retreatAll();
		music("");
		sound("bossdie");
	}
}
