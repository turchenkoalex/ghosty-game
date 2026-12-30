// Собирает веб-версию из файлов проекта Construct в _site/. Проект только читает.
// Запуск: node web/build.mjs, посмотреть: python3 -m http.server -d _site

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { PLUGINS, BEHAVIORS, EVENTS, keyCode } from "./engine/runtime.js";

const WEB = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.dirname(WEB);
const OUT = path.join(ROOT, "_site");

const json = file => JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8"));
const names = ({ items, subfolders }) => [...items, ...subfolders.flatMap(names)];
const problems = [];
const check = (isFine, text) => { if (!isFine) problems.push(text); };

export function loadGame() {
	const project = json("project.c3proj");
	const objectTypes = names(project.objectTypes).map(name => json(`objectTypes/${name}.json`));
	const layouts = names(project.layouts).map(name => json(`layouts/${name}.json`));
	const eventSheets = names(project.eventSheets).map(name => json(`eventSheets/${name}.json`));
	const files = { images: {}, sounds: {}, fonts: {} };      // имя → путь
	const plugins = Object.fromEntries(objectTypes.map(t => [t.name, t["plugin-id"]]));
	const behaviors = Object.fromEntries(objectTypes.flatMap(t => (t.behaviorTypes ?? []).map(b => [`${t.name}.${b.name}`, b.behaviorId])));

	for (const type of objectTypes) {
		check(PLUGINS.includes(type["plugin-id"]), `плагин ${type["plugin-id"]} (${type.name})`);
		check(!type.effectTypes?.length, `эффекты у ${type.name}`);
		for (const b of type.behaviorTypes ?? []) check(BEHAVIORS.includes(b.behaviorId), `поведение ${b.behaviorId} (${type.name})`);
		check(!type.animations?.subfolders.length, `папки анимаций у ${type.name}`);
		for (const animation of type.animations?.items ?? []) {
			check(!animation.isPingPong && animation.speed >= 0 && animation.repeatCount === 1, `пинг-понг, повторы или обратный ход: ${type.name}, ${animation.name}`);
			animation.frames = animation.frames.map(({ width, height, originX, originY, duration }, i) => {
				const image = `${type.name}-${animation.name}-${String(i).padStart(3, "0")}`.toLowerCase();
				files.images[image] = `images/${image}.png`;
				return { image, width, height, originX, originY, duration };
			});
		}
	}
	for (const layout of layouts) {
		check(!layout.effectTypes.length, `эффекты у ${layout.name}`);
		for (const layer of layout.layers) {
			check(!layer.subLayers.length && !layer.effectTypes.length && layer.blendMode === "normal" && layer.scaleRate === 1 && !layer.global && !layer.zElevation,
				`подслои, эффекты, смешивание, масштаб, глобальность или высота слоя ${layer.name} (${layout.name})`);
			layer.instances = layer.instances.map(({ type, properties, tags, world, behaviors }) => ({ type, properties, tags, world, behaviors }));
		}
	}
	for (const { events, name } of eventSheets)
		for (const event of events) {
			check(["comment", "block", "function-block"].includes(event.eventType) && !event.children?.length, `событие ${event.eventType} или вложенные события (${name})`);
			for (const c of event.conditions ?? []) {
				check(EVENTS.conditions.includes(`${plugins[c.objectClass]}.${c.id}`) && !c.isInverted, `условие ${c.objectClass}.${c.id}`);
				check(keyCode(c.parameters?.key), `клавиша ${c.parameters?.key}`);
			}
			for (const a of event.actions ?? []) {
				const owner = a.behaviorType ? behaviors[`${a.objectClass}.${a.behaviorType}`] : plugins[a.objectClass];
				check(EVENTS.actions.includes(`${owner}.${a.id}`), `действие ${a.objectClass}.${a.id}`);
			}
		}

	for (const file of fs.readdirSync(path.join(ROOT, "sounds"))) files.sounds[path.parse(file).name.toLowerCase()] = `sounds/${file}`;
	for (const file of fs.readdirSync(path.join(ROOT, "fonts"))) files.fonts[path.parse(file).name] = `fonts/${file}`;
	for (const file of Object.values(files.images)) check(fs.existsSync(path.join(ROOT, file)), `нет файла ${file}`);
	const main = names(project.rootFileFolders.script).find(f => f["script-info"]?.purpose === "main");
	check(main, "не указан главный скрипт");

	const { viewportWidth, viewportHeight, firstLayout } = project;
	if (problems.length)
		throw new Error(`Веб-движок этого не умеет, допиши web/engine:\n- ${[...new Set(problems)].join("\n- ")}`);
	return { files, game: { viewportWidth, viewportHeight, firstLayout, mainScript: main.name, objectTypes, layouts, eventSheets } };
}

function build() {
	const { files, game } = loadGame();
	const parts = [];
	game.packSize = 0;
	for (const [kind, list] of Object.entries(files))
		game[kind] = Object.fromEntries(Object.entries(list).map(([name, file]) => {
			const bytes = fs.readFileSync(path.join(ROOT, file));
			const place = [game.packSize, bytes.length];
			parts.push(bytes);
			game.packSize += bytes.length;
			return [name, place];
		}));
	const output = { "game.json": JSON.stringify(game), "assets.bin": Buffer.concat(parts) };
	for (const [to, from] of [["scripts", path.join(ROOT, "scripts")], ["engine", path.join(WEB, "engine")]])
		for (const file of fs.readdirSync(from).filter(f => f.endsWith(".js"))) output[`${to}/${file}`] = fs.readFileSync(path.join(from, file));
	output["icon.png"] = fs.readFileSync(path.join(ROOT, "images/ghost-fly-000.png"));

	// Папка с хешем: браузер не смешает файлы разных версий
	const hash = createHash("sha256");
	for (const [name, data] of Object.entries(output)) hash.update(name).update(data);
	const root = `v/${hash.digest("hex").slice(0, 10)}/`;
	fs.rmSync(OUT, { recursive: true, force: true });
	for (const [name, data] of Object.entries(output)) {
		const file = path.join(OUT, root, name);
		fs.mkdirSync(path.dirname(file), { recursive: true });
		fs.writeFileSync(file, data);
	}
	const preload = Object.keys(output).filter(f => f.endsWith(".js")).map(f => `<link rel="modulepreload" href="${root}${f}">`).join("\n");
	fs.writeFileSync(path.join(OUT, "index.html"), fs.readFileSync(path.join(WEB, "index.html"), "utf8").replaceAll("{{root}}", root).replace("{{preload}}", preload));
	// Значок и манифест для «На экран «Домой»»: оттуда игра открывается без панелей браузера
	fs.copyFileSync(path.join(ROOT, "icons/icon-512.png"), path.join(OUT, "touch-icon.png"));
	fs.writeFileSync(path.join(OUT, "manifest.webmanifest"), JSON.stringify({
		name: "Ghosty", lang: "ru", start_url: ".", display: "fullscreen", background_color: "#1d1626", theme_color: "#1d1626",
		icons: [{ src: "touch-icon.png", sizes: "512x512", type: "image/png" }]
	}));
	fs.copyFileSync(path.join(ROOT, "tools/OFL-Handjet.txt"), path.join(OUT, "OFL-Handjet.txt"));
	console.log(`_site готов: ${Object.keys(files.images).length} кадров, ${Object.keys(files.sounds).length} звуков, ${(game.packSize / 2 ** 20).toFixed(1)} МБ`);
}

if (process.argv[1] === fileURLToPath(import.meta.url))
	build();
