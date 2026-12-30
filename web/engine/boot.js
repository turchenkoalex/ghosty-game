// Запуск в браузере: загрузка сборки, ввод, размер экрана, цикл кадров

import { Runtime } from "./runtime.js";
import { Renderer } from "./render.js";
import { AudioPlayer } from "./audio.js";
import { TouchControls } from "./touch.js";

const ROOT = new URL("../", import.meta.url);
const STORAGE_PREFIX = "ghosty.";
const GAME_KEYS = /^(Arrow|Space$|Tab$)/;      // чтобы страница не прокручивалась

const canvas = document.querySelector("canvas");
const bar = document.querySelector("#bar");
const note = document.querySelector("#note");

const storage = {
	async getItem(key) { return JSON.parse(localStorage.getItem(STORAGE_PREFIX + key)); },
	async setItem(key, value) { localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value)); }
};

async function get(path) {
	const response = await fetch(new URL(path, ROOT));
	if (!response.ok)
		throw new Error(`${path}: ${response.status}`);
	return response;
}

async function download(path, size, onProgress) {
	const bytes = new Uint8Array(size);
	const reader = (await get(path)).body.getReader();
	let done = 0;
	for (let part; !(part = await reader.read()).done; done += part.value.length) {
		bytes.set(part.value, done);
		onProgress(done / size);
	}
	if (done !== size)
		throw new Error(`${path}: загружено ${done} из ${size}`);
	return bytes.buffer;
}

// Safari приближает страницу двойным касанием и щипком даже при touch-action: none, а назад уже не уменьшить.
// Работает с самой загрузки; ссылка на экране загрузки должна нажиматься
function blockZoom() {
	const block = e => {
		if (e.cancelable && !e.target.closest?.("a"))
			e.preventDefault();
	};
	for (const name of ["touchend", "touchmove", "gesturestart", "gesturechange", "gestureend", "dblclick"])
		document.addEventListener(name, block, { passive: false });
	document.addEventListener("touchstart", e => {
		if (e.touches.length > 1)
			block(e);
	}, { passive: false });
}

function listen(runtime) {
	window.addEventListener("keydown", e => {
		if (GAME_KEYS.test(e.code) && !e.metaKey && !e.ctrlKey && !e.altKey)
			e.preventDefault();
		runtime.keys.add(e.code);
	});
	window.addEventListener("keyup", e => {
		runtime.keys.delete(e.code);
		if (e.key === "Meta")
			runtime.keys.clear();     // macOS не присылает отпускание клавиш, нажатых вместе с Cmd
	});
	const move = e => {
		const box = canvas.getBoundingClientRect();
		runtime.pointer = { x: (e.clientX - box.left) / box.width * runtime.viewportWidth, y: (e.clientY - box.top) / box.height * runtime.viewportHeight };
	};
	window.addEventListener("pointermove", move);
	window.addEventListener("pointerdown", e => {
		move(e);
		runtime.buttons.add(e.button);
	});
	window.addEventListener("pointerup", e => runtime.buttons.delete(e.button));
	window.addEventListener("pointercancel", () => runtime.buttons.clear());
	window.addEventListener("contextmenu", e => e.preventDefault());
	window.addEventListener("blur", () => {
		runtime.keys.clear();
		runtime.buttons.clear();
	});
}

function fit(runtime, touch) {
	const box = touch.arrange(window.innerWidth, window.innerHeight, runtime.viewportWidth / runtime.viewportHeight);
	Object.assign(canvas.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.width}px`, height: `${box.height}px` });
	const width = Math.round(box.width * devicePixelRatio), height = Math.round(box.height * devicePixelRatio);
	if (canvas.width !== width || canvas.height !== height)
		Object.assign(canvas, { width, height });
}

async function start() {
	const game = await (await get("game.json")).json();
	const pack = await download("assets.bin", game.packSize, k => { bar.style.width = `${k * 100}%`; });
	const slice = ([from, size]) => pack.slice(from, from + size);
	const audio = new AudioPlayer();
	const images = new Map();
	await Promise.all([
		...Object.entries(game.images).map(async ([name, place]) =>
			images.set(name, await createImageBitmap(new Blob([slice(place)], { type: "image/png" }), { colorSpaceConversion: "none" }))),
		...Object.entries(game.sounds).map(([name, place]) => audio.load(name, slice(place))),
		...Object.entries(game.fonts).map(async ([name, place]) => document.fonts.add(await new FontFace(name, slice(place)).load()))
	]);

	const runtime = new Runtime(game, { storage, audio });
	const startups = [];
	globalThis.runOnStartup = f => startups.push(f);
	await import(new URL(`scripts/${game.mainScript}`, ROOT));
	await Promise.all(startups.map(f => f(runtime)));
	const renderer = new Renderer(canvas, runtime, images);
	listen(runtime);
	const touch = new TouchControls();
	await runtime.start(game.firstLayout);
	globalThis.game = { runtime };     // для отладки из консоли

	note.parentElement.remove();
	let last = performance.now();
	const frame = now => {
		requestAnimationFrame(frame);
		fit(runtime, touch);
		touch.update(runtime);
		touch.showSound(audio.isSilent);
		runtime.tick(Math.max(0, now - last) / 1000);
		last = now;
		renderer.draw();
	};
	requestAnimationFrame(frame);
}

blockZoom();
start().catch(error => {
	console.error(error);
	note.textContent = "Не получилось загрузить игру. Обнови страницу.";
});
