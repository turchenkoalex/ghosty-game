// Гоняет все сцены на веб-движке без браузера: призрак летит, стреляет и берёт подарки, скрипты не должны падать.
// Запуск: node web/check.mjs

import { Runtime } from "./engine/runtime.js";
import { loadGame } from "./build.mjs";

const SECONDS = 90;
const audio = { play() {}, setRate() {}, stop() {}, fadeOut() {}, toggle() {} };
const storage = { getItem: async () => null, setItem: async () => {} };

const { game } = loadGame();
const runtime = new Runtime(game, { storage, audio });
globalThis.runOnStartup = f => f(runtime);
await import(`../scripts/${game.mainScript}`);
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

for (let i = 0; i < 6; i++) {
	// С любой сцены выходим на стартовый экран через паузу, оттуда выбираем уровень цифрой
	if (i > 0) {
		press("Escape");
		press("ArrowDown");
		press("Enter");
	}
	press(`Digit${i + 1}`);
	const name = i < 5 ? `Layout ${i + 1}` : "Shop";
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
	console.log(`${name}: ок, пролетел ${Math.round(far - from)}`);
}
runtime.goToLayout("Slots");
for (let i = 0; i < 300; i++) runtime.tick(1 / 60);
console.log("Slots: ок");
