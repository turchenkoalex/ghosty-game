// Лесные жители: здороваются и предлагают один грибок.
// Добрые лечат, заколдованные (зелёные глаза, анимация *Evil) дают отраву. E — взять, Q — отказаться.

import { face, isAlive, isHealthy, heal, poison } from "./ghost.js";
import { say, hush, setHint } from "./speech.js";

const TALK_DISTANCE = 190;
const LEAVE_DISTANCE = 260;
const FLY_TIME = 0.35;            // полёт грибка к призраку
const PAW = { x: 28, y: -4 };     // грибок над лапой, относительно центра жителя
const HINT = "E — взять грибок      Q — отказаться";

const LINES = {
	Bear: ["Привет, малыш! Угощайся лесным грибком!", "Приветик, малыш... Съешь мой грибок!"],
	Fox: ["Здравствуй, дружок! Возьми грибок в дорогу.", "Какой ты славный... Грибочек, а?"],
	Wolf: ["Доброе утро! Не бойся, я добрый. Держи грибок!", "Иди сюда, не бойся... Вкусный грибок!"],
	Hare: ["Ой, привет! Я сберёг для тебя грибок!", "Привет-привет! Ешь скорее, ешь!"],
	Raccoon: ["Привет, призрачек! Смотри, какой грибок нашёл!", "Тс-с... Бери грибок, не пожалеешь!"]
};
const THANKS = ["На здоровье! Дом уже близко, лети на восток.", "Хе-хе-хе... Попался!"];
const REFUSED = ["Ну хорошо. Счастливого пути!", "Р-р-р... Догадался!"];
const FULL = "Ты и так полон сил! Приберегу его для тебя.";

let residents = [];
let talking = null;
let wasTake = false;
let wasRefuse = false;

export function setupResidents(runtime) {
	const offers = runtime.objects.Offer.getAllInstances();
	residents = runtime.objects.Resident.getAllInstances().map(inst => {
		const isEvil = inst.animationName.endsWith("Evil");
		const offer = offers.reduce((a, b) => Math.abs(a.x - inst.x) < Math.abs(b.x - inst.x) ? a : b);
		return { inst, offer, isEvil, kind: inst.animationName.replace("Evil", ""), state: "offer", line: null, fly: 0, phase: Math.random() * 6 };
	});
	talking = null;
	wasTake = wasRefuse = false;
}

export function stopTalking() {
	talking = null;
	hush();
	setHint("");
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
			r.line = THANKS[+r.isEvil];
		} else if (refusePressed) {
			r.state = "refused";
			r.line = REFUSED[+r.isEvil];
		}
	}
	// Облачко уходит в сторону от призрака, чтобы его не закрывать
	say(r.inst, r.line, -Math.sign(r.inst.width));
	setHint(r.state === "offer" ? HINT : "");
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

	if (Math.abs(ghost.x - inst.x) > 20)
		face(inst, ghost.x - inst.x);
	r.phase += dt * 3;
	offer.setPosition(inst.x + PAW.x * Math.sign(inst.width), inst.y + PAW.y + Math.sin(r.phase) * 3);
}
