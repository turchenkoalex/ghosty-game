// Гоняет все сцены на веб-движке без браузера: призрак летит, стреляет и берёт подарки, скрипты не должны падать.
// Запуск: node web/check.mjs

import { Runtime } from "./engine/runtime.js";
import { loadGame } from "./build.mjs";

const SECONDS = 90;
const audio = { play() {}, setRate() {}, stop() {}, fadeOut() {}, toggle() {} };
const stored = new Map();
const storage = { getItem: async key => stored.get(key) ?? null, setItem: async (key, value) => { stored.set(key, structuredClone(value)); } };

const { game } = loadGame();
const runtime = new Runtime(game, { storage, audio });
globalThis.runOnStartup = f => f(runtime);
await import(`../scripts/${game.mainScript}`);
const { markPassed } = await import("../scripts/title.js");
await runtime.start(game.firstLayout);

// Клавиши, зажатые с первого кадра сцены, игра пропускает, поэтому сначала пустой кадр
const press = (...codes) => {
	runtime.keys = new Set();
	runtime.tick(1 / 60);
	runtime.keys = new Set(codes);
	runtime.tick(1 / 60);
	runtime.keys = new Set();
	runtime.tick(1 / 60);
};
const fail = text => { throw new Error(text); };

// С уровня на стартовый экран через паузу
const leave = () => {
	press("Escape");
	press("ArrowDown");
	press("ArrowDown");
	press("Enter");
	if (!runtime.objects.TitleName.getFirstInstance().isVisible || runtime.layout.name !== "Layout 1")
		fail("Не вышли на стартовый экран");
};

for (let i = 0; i < 6; i++) {
	if (i > 0)
		leave();
	const name = i < 5 ? `Layout ${i + 1}` : "Shop";
	if (i > 0 && i < 5) {
		press(`Digit${i + 1}`);
		if (runtime.layout.name === name)
			fail(`${name}: открылся, хотя предыдущий не пройден`);
		markPassed(`Layout ${i}`);
		runtime.goToLayout("Layout 1");
	}
	press(`Digit${i + 1}`);
	if (runtime.layout.name !== name)
		fail(`Ждали сцену ${name}, а открыта ${runtime.layout.name}`);
	const from = runtime.objects.Ghost.getFirstInstance().x;
	let far = from;
	for (let t = 0; t < SECONDS && runtime.layout.name === name; t += 1 / 60) {
		runtime.keys = new Set(["KeyD", "Space", ...(t % 2 < 0.1 ? ["KeyE", "Enter"] : []), t % 3 < 1.5 ? "KeyW" : "KeyS"]);
		if (name === "Shop")
			runtime.keys.clear();
		runtime.tick(1 / 60);
		const { x, y } = runtime.objects.Ghost.getFirstInstance();
		if (!Number.isFinite(x + y))
			fail(`${name}: призрак потерялся`);
		far = Math.max(far, x);
	}
	if (name !== "Shop" && far - from < 500)
		fail(`${name}: призрак почти не сдвинулся (${Math.round(far - from)})`);
	// Выходим и возвращаемся: призрак на том же месте или у арены
	if (name !== "Shop" && runtime.layout.name === name) {
		for (let t = 0; t < 4; t += 1 / 60) press();
		leave();
		const place = stored.get("places")[name];
		press(`Digit${i + 1}`);
		const { x } = runtime.objects.Ghost.getFirstInstance();
		if (place.spot && !place.isReached && Math.abs(x - place.spot.x) > 5)
			fail(`${name}: сохранилось ${place.spot.x}, а продолжили с ${Math.round(x)}`);
		console.log(`${name}: продолжили с ${Math.round(x)}${place.isReached ? ", у арены" : ""}`);
	}
	console.log(`${name}: ок, пролетел ${Math.round(far - from)}`);
}
runtime.goToLayout("Slots");
for (let i = 0; i < 300; i++) runtime.tick(1 / 60);
console.log("Slots: ок");
