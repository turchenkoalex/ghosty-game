// Горожане, рабочие завода и лунные зверушки: помогают призраку. Дают грибок (лечит) или монетки. E — взять, Q — отказаться от грибка.

import { face, isAlive, isHealthy, heal } from "./ghost.js";
import { sound } from "./audio.js";
import { say, hush } from "./speech.js";
import { addCoins } from "./coins.js";

const TALK_DISTANCE = 170;
const LEAVE_DISTANCE = 240;
const FLY_TIME = 0.35;             // полёт подарка к призраку
const HAND = { x: 30, y: -14 };    // подарок над ладонью, относительно центра горожанина
const BOY_HAND_Y = 6;              // мальчик ниже остальных
const COINS = { Postman: 2, Baker: 2, Student: 1, Granny: 3, Lady: 3, Boy: 1, Worker: 3, Engineer: 3, MoonHare: 3, MoonMouse: 3 };

const LINES = {
	Postman: { Coin: "Срочная доставка! Две монетки лично в руки.", Mushroom: "Вам посылка: свежий грибок!" },
	Baker: { Coin: "За смелость! Держи пару монеток.", Mushroom: "Грибок для пирога, но тебе он нужнее!" },
	Student: { Coin: "Стипендия! Одна монетка твоя.", Mushroom: "Ух ты, призрак! Хочешь грибок?" },
	Granny: { Coin: "Худенький какой! Возьми на гостинцы.", Mushroom: "Скушай грибочек, милок!" },
	Lady: { Coin: "Прогони этих хулиганов! Вот монетки.", Mushroom: "Ты ранен? Возьми грибок!" },
	Boy: { Coin: "Ты крутой! Держи монетку из копилки!", Mushroom: "Я нашёл грибок! Это тебе!" },
	Worker: { Coin: "Машины взбесились! Вот монетки, выручай!", Mushroom: "Мой обед! Но тебе грибок нужнее.", Thanks: "Удачи! Директор на площадке." },
	Engineer: { Coin: "Держи премию! Детали открывают ворота.", Mushroom: "Ракету строишь? Возьми грибок!", Thanks: "Последняя деталь у директора!" },
	MoonHare: { Coin: "Эти пришельцы топчут мои кратеры! Держи.", Mushroom: "Лунный грибок! Сам вырастил, угощайся!", Thanks: "Их тарелка за последним полем!" },
	MoonMouse: { Coin: "Нашла под камнем! Тебе нужнее.", Mushroom: "Пи! Возьми грибок, он из лунного сыра!", Thanks: "Поле гаснет, если сломать генератор!" }
};
const HINTS = { Coin: "E — взять монетки", OneCoin: "E — взять монетку", Mushroom: "E — взять        Q — отказаться" };
const REFUSE_COINS = 3;            // за отказ от грибка, в лесу и лаборатории тоже
const REFUSED = "Тогда вот три монетки. Удачи!";
const REFUSED_AGAIN = "Ну хорошо. Удачи!";
const THANKS = { Coin: "Береги себя! Мэр где-то у ратуши.", Mushroom: "На здоровье! Мы за тебя!" };
const FULL = "Ты и так полон сил! Приберегу его для тебя.";
const EMPTY = "Монеток больше нет. Удачи!";

let citizens = [];
let talking = null;
let wasTake = false;
let wasRefuse = false;
let paid = new Set();              // кто уже отдал монетки: после гибели второй раз не платят

export function setupCitizens(runtime) {
	const gifts = runtime.objects.Gift.getAllInstances();
	citizens = runtime.objects.Citizen.getAllInstances().map(inst => {
		const gift = gifts.reduce((a, b) => Math.abs(a.x - inst.x) < Math.abs(b.x - inst.x) ? a : b);
		const id = `${runtime.layout.name}:${inst.x}`;
		const isDone = paid.has(id);
		gift.isVisible = !isDone;
		return { inst, gift, id, kind: inst.animationName, what: gift.animationName, state: isDone ? "done" : "offer", line: isDone ? EMPTY : null, fly: 0, phase: Math.random() * 6 };
	});
	talking = null;
	wasTake = wasRefuse = false;
}

export const getPaid = runtime => [...paid].filter(id => id.startsWith(`${runtime.layout.name}:`));
export const restorePaid = ids => { for (const id of ids) paid.add(id); };

// Плата за отказ от грибка, один раз за прохождение. Возвращает false, если уже платили
export function payRefusal(id) {
	const key = `${id}:refuse`;
	if (paid.has(key))
		return false;
	paid.add(key);
	addCoins(REFUSE_COINS);
	return true;
}

// Новое прохождение: горожане снова щедрые
export function forgetGifts() {
	paid = new Set();
}

export function stopTalking() {
	talking = null;
	hush();
}

export function updateCitizens(runtime, ghost, dt) {
	const take = runtime.keyboard.isKeyDown("KeyE");
	const isPressed = take && !wasTake;
	wasTake = take;
	const refuse = runtime.keyboard.isKeyDown("KeyQ");
	const isRefusing = refuse && !wasRefuse;
	wasRefuse = refuse;

	for (const c of citizens) animate(c, ghost, dt);

	if (!isAlive()) {
		stopTalking();
		return;
	}

	const gap = c => Math.abs(c.inst.x - ghost.x);
	if (talking && gap(talking) > LEAVE_DISTANCE)
		stopTalking();
	if (!talking) {
		talking = citizens.find(c => gap(c) < TALK_DISTANCE) ?? null;
		if (talking?.state === "offer")
			talking.line = LINES[talking.kind][talking.what];
	}
	if (!talking)
		return;

	const c = talking;
	if (c.state === "offer" && c.what === "Mushroom" && isRefusing) {
		c.state = "done";
		c.gift.isVisible = false;
		sound("pop");
		c.line = payRefusal(c.id) ? REFUSED : REFUSED_AGAIN;
	}
	if (c.state === "offer" && isPressed) {
		if (c.what === "Mushroom" && isHealthy()) {
			c.line = FULL;
		} else {
			c.state = "flying";
			c.line = LINES[c.kind].Thanks ?? THANKS[c.what];
			sound("pop", 1.3);
		}
	}
	say(runtime, c.inst, c.line, ghost, c.state === "offer" ? HINTS[c.what === "Coin" && COINS[c.kind] === 1 ? "OneCoin" : c.what] : "");
}

function animate(c, ghost, dt) {
	const { inst, gift } = c;
	if (Math.abs(ghost.x - inst.x) > 20)
		face(inst, ghost.x - inst.x);

	if (c.state === "offer") {
		c.phase += dt * 3;
		const y = c.kind === "Boy" ? BOY_HAND_Y : HAND.y;
		gift.setPosition(inst.x + HAND.x * Math.sign(inst.width), inst.y + y + Math.sin(c.phase) * 3);
	} else if (c.state === "flying") {
		c.fly += dt / FLY_TIME;
		const k = Math.min(1, c.fly);
		gift.setPosition(gift.x + (ghost.x - gift.x) * k, gift.y + (ghost.y - gift.y) * k);
		if (k < 1)
			return;
		gift.isVisible = false;
		c.state = "done";
		if (c.what === "Mushroom") {
			heal();
		} else {
			paid.add(c.id);
			addCoins(COINS[c.kind]);
		}
	}
}
