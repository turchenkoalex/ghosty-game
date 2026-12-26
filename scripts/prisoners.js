// Призраки в клетках: над ними ставят опыты. Кто-то отдаёт свой грибок (E — взять), остальные просят о помощи

import { face, isAlive, isHealthy, heal } from "./ghost.js";
import { sound } from "./audio.js";
import { say, hush } from "./speech.js";

const TALK_DISTANCE = 160;
const LEAVE_DISTANCE = 230;
const FLY_TIME = 0.4;

const LINES = {
	Sunny: { gift: "Бз-з... меня бьют током! Грибок спрятал, бери!", plea: "Бз-з... Они меряют, сколько во мне искр!" },
	Rose: { gift: "Они меряют мне температуру... Возьми грибок!", plea: "У меня минус сорок, а им всё мало!" },
	Lilac: { gift: "Из меня варят газировку! Держи грибок, беги!", plea: "Буль... Пульт от клеток у охотника!" },
	Peach: { gift: "Не трогай датчики! Лучше возьми грибок.", plea: "Найди красную кнопку, она откроет клетки!" }
};
const HINT = "E — взять грибок";
const THANKS = "Удачи! И возвращайся за нами!";
const FULL = "Ты и так полон сил! Приберегу его для тебя.";

let prisoners = [];
let talking = null;
let wasTake = false;

export const getPrisoners = () => prisoners.map(p => p.inst);

export function setupPrisoners(runtime) {
	const gifts = runtime.objects.Gift.getAllInstances();
	prisoners = runtime.objects.Prisoner.getAllInstances().map(inst => {
		const gift = gifts.find(q => Math.abs(q.x - inst.x) < 100) ?? null;
		const kind = inst.animationName;
		return { inst, gift, home: { x: inst.x, y: inst.y }, state: gift ? "offer" : "plea", line: LINES[kind][gift ? "gift" : "plea"], giftY: gift?.y, fly: 0, phase: Math.random() * 6 };
	});
	talking = null;
	wasTake = false;
}

export function stopTalking() {
	talking = null;
	hush();
}

// isQuiet: во время боя пленники молчат
export function updatePrisoners(runtime, ghost, dt, isQuiet) {
	const take = runtime.keyboard.isKeyDown("KeyE");
	const isPressed = take && !wasTake;
	wasTake = take;

	for (const p of prisoners) animate(p, ghost, dt);

	if (!isAlive() || isQuiet) {
		if (talking)
			stopTalking();
		return;
	}

	const gap = p => Math.abs(p.home.x - ghost.x);
	if (talking && gap(talking) > LEAVE_DISTANCE)
		stopTalking();
	talking ??= prisoners.find(p => gap(p) < TALK_DISTANCE) ?? null;
	if (!talking)
		return;

	const p = talking;
	if (p.state === "offer" && isPressed) {
		if (isHealthy()) {
			p.line = FULL;
		} else {
			p.state = "flying";
			p.line = THANKS;
			sound("pop", 1.3);
		}
	}
	say(runtime, p.inst, p.line, ghost, p.state === "offer" ? HINT : "");
}

function animate(p, ghost, dt) {
	const { inst, gift, home } = p;
	p.phase += dt;
	inst.setPosition(home.x + Math.sin(p.phase * 0.7) * 6, home.y + Math.sin(p.phase * 1.8) * 4);
	if (Math.abs(ghost.x - inst.x) > 20)
		face(inst, ghost.x - inst.x);

	if (p.state === "offer") {
		gift.y = p.giftY + Math.sin(p.phase * 3) * 3;
	} else if (p.state === "flying") {
		p.fly += dt / FLY_TIME;
		const k = Math.min(1, p.fly);
		gift.setPosition(gift.x + (ghost.x - gift.x) * k, gift.y + (ghost.y - gift.y) * k);
		if (k === 1) {
			gift.isVisible = false;
			p.state = "done";
			heal();
		}
	}
}
