// Лесные жители: здороваются и предлагают один грибок.
// Добрые лечат, заколдованные (зелёные глаза, анимация *Evil) дают отраву. E — взять, Q — отказаться.
// За отказ добрый даёт монетки, один раз за прохождение: после гибели второй раз не платит.
// Заколдованный после отказа замахивается и кидает отраву в призрака, от неё можно увернуться

import { face, isAlive, isHealthy, heal, poison, hurtGhost } from "./ghost.js";
import { sound } from "./audio.js";
import { say, hush } from "./speech.js";
import { addCoins } from "./coins.js";
import { isPaid, markPaid } from "./citizens.js";
import { distance } from "./geometry.js";
import { burst } from "./sparks.js";

const TALK_DISTANCE = 190;
const LEAVE_DISTANCE = 260;
const FLY_TIME = 0.35;            // полёт грибка к призраку
const PAW = { x: 28, y: -4 };     // грибок над лапой, относительно центра жителя
const REFUSE_COINS = 3;
// Бросок: летит по прямой туда, где призрак был в конце замаха
const THROW = { windup: 0.9, lift: 46, speed: 260, spin: 9, radius: 46, ground: 425, reach: 800 };
const HINT = "E — взять        Q — отказаться";

const LINES = {
	Bear: ["Привет, малыш! Угощайся лесным грибком!", "Приветик, малыш... Съешь мой грибок!"],
	Fox: ["Здравствуй, дружок! Возьми грибок в дорогу.", "Какой ты славный... Грибочек, а?"],
	Wolf: ["Доброе утро! Не бойся, я добрый. Держи грибок!", "Иди сюда, не бойся... Вкусный грибок!"],
	Hare: ["Ой, привет! Я сберёг для тебя грибок!", "Привет-привет! Ешь скорее, ешь!"],
	Raccoon: ["Привет, призрачек! Смотри, какой грибок нашёл!", "Тс-с... Бери грибок, не пожалеешь!"]
};
const THANKS = ["На здоровье! Дом уже близко, лети на восток.", "Хе-хе-хе... Попался!"];
const REFUSED = "Ну хорошо. Счастливого пути!";
const REWARD = "Ну хорошо. Тогда вот три монетки в дорогу!";
const THREAT = "Р-р-р... Догадался! Тогда лови!";
const FULL = "Ты и так полон сил! Приберегу его для тебя.";

let runtime;
let residents = [];
let talking = null;
let wasTake = false;
let wasRefuse = false;

export function setupResidents(rt) {
	runtime = rt;
	const offers = runtime.objects.Offer.getAllInstances();
	residents = runtime.objects.Resident.getAllInstances().map(inst => {
		const isEvil = inst.animationName.endsWith("Evil");
		const offer = offers.reduce((a, b) => Math.abs(a.x - inst.x) < Math.abs(b.x - inst.x) ? a : b);
		return { id: `${runtime.layout.name}:${inst.x}`, inst, offer, isEvil, kind: inst.animationName.replace("Evil", ""), state: "offer", line: null, fly: 0, phase: Math.random() * 6 };
	});
	talking = null;
	wasTake = wasRefuse = false;
}

export function stopTalking() {
	talking = null;
	hush();
}

export function updateResidents(runtime, ghost, dt) {
	const keys = runtime.keyboard;
	const take = keys.isKeyDown("KeyE");
	const refuse = keys.isKeyDown("KeyQ");
	const takePressed = take && !wasTake;
	const refusePressed = refuse && !wasRefuse;
	wasTake = take;
	wasRefuse = refuse;

	for (const r of residents) animateOffer(r, ghost, dt);

	if (!isAlive()) {
		stopTalking();
		return;
	}

	const gap = r => Math.abs(r.inst.x - ghost.x);
	if (talking && gap(talking) > LEAVE_DISTANCE)
		stopTalking();
	if (!talking) {
		talking = residents.find(r => r.state === "offer" && gap(r) < TALK_DISTANCE) ?? null;
		if (talking)
			talking.line = LINES[talking.kind][+talking.isEvil];
	}
	if (!talking)
		return;

	const r = talking;
	if (r.state === "offer") {
		if (takePressed && !r.isEvil && isHealthy()) {
			r.line = FULL;
		} else if (takePressed) {
			r.state = "flying";
			sound("pop", 1.3);
			r.line = THANKS[+r.isEvil];
		} else if (refusePressed && r.isEvil) {
			r.state = "windup";
			r.timer = THROW.windup;
			sound("woo", 0.7);
			r.line = THREAT;
		} else if (refusePressed) {
			r.state = "refused";
			sound("pop");
			r.line = isPaid(r.id) ? REFUSED : REWARD;
			if (!isPaid(r.id)) {
				markPaid(r.id);
				addCoins(REFUSE_COINS);
			}
		}
	}
	say(runtime, r.inst, r.line, ghost, r.state === "offer" ? HINT : "");
}

function animateOffer(r, ghost, dt) {
	const { inst, offer } = r;
	if (r.state === "done")
		return;

	if (r.state === "refused") {
		offer.opacity -= 2 * dt;
		if (offer.opacity <= 0) {
			offer.isVisible = false;
			r.state = "done";
		}
		return;
	}

	if (r.state === "flying") {
		r.fly += dt / FLY_TIME;
		const k = Math.min(1, r.fly);
		offer.setPosition(offer.x + (ghost.x - offer.x) * k, offer.y + (ghost.y - offer.y) * k);
		if (k === 1) {
			offer.isVisible = false;
			r.state = "done";
			if (r.isEvil)
				poison(ghost);
			else
				heal();
		}
		return;
	}

	if (r.state === "thrown") {
		fly(r, ghost, dt);
		return;
	}

	if (Math.abs(ghost.x - inst.x) > 20)
		face(inst, ghost.x - inst.x);
	if (r.state === "windup") {
		// Поднимает грибок над головой и трясёт
		r.timer -= dt;
		const k = 1 - Math.max(0, r.timer) / THROW.windup;
		offer.setPosition(inst.x + PAW.x * Math.sign(inst.width) + Math.sin(r.timer * 60) * 3 * k, inst.y + PAW.y - THROW.lift * k);
		if (r.timer <= 0) {
			const d = distance(offer, ghost) || 1;
			r.vx = (ghost.x - offer.x) / d * THROW.speed;
			r.vy = (ghost.y - offer.y) / d * THROW.speed;
			r.state = "thrown";
			sound("throw");
		}
		return;
	}
	r.phase += dt * 3;
	offer.setPosition(inst.x + PAW.x * Math.sign(inst.width), inst.y + PAW.y + Math.sin(r.phase) * 3);
}

function fly(r, ghost, dt) {
	const { inst, offer } = r;
	offer.setPosition(offer.x + r.vx * dt, offer.y + r.vy * dt);
	offer.angle += THROW.spin * dt * Math.sign(r.vx);
	const isHit = distance(offer, ghost) < THROW.radius && hurtGhost(ghost, offer, true);
	if (!isHit && offer.y < THROW.ground && distance(offer, inst) < THROW.reach)
		return;
	offer.isVisible = false;
	r.state = "done";
	if (isHit || offer.y >= THROW.ground)
		burst(runtime, offer.x, offer.y);
}
