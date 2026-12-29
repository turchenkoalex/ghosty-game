// Детали ракеты: пять лежат в цехах, каждая открывает ворота своего участка, двигатель выпадает из директора.
// Собранное видно на полке под жизнями. После гибели найденные детали остаются

import { isAlive, isAfterDeath } from "./ghost.js";
import { sound } from "./audio.js";
import { say, hush } from "./speech.js";
import { burst } from "./sparks.js";
import { distance } from "./geometry.js";

export const PARTS = ["Engine", "Fins", "Tank", "Hull", "Window", "Nose"];     // в порядке сборки
const NAMES = { Fins: "крылья ракеты", Tank: "топливный бак", Hull: "корпус ракеты", Window: "иллюминатор", Nose: "нос ракеты" };
const PICK_RADIUS = 85;
const FLY_TIME = 0.35;
const ICON = 40;
const DARK = [0.16, 0.13, 0.2];
const GATE = { stop: 72, talk: 130, lift: 300, time: 1.1 };
const DROP = { y: 330, time: 0.9, arc: 130 };

let found = new Set();             // переживает перезапуск уровня после гибели
let items, gates, icons, engine, drop;
let isHinting = false;

export const getParts = () => [...found];
export const restoreParts = ids => { found = new Set(ids); };
export const hasAllParts = () => PARTS.every(id => found.has(id));

export function setupParts(runtime) {
	if (!isAfterDeath())
		found = new Set();
	const all = name => runtime.objects[name].getAllInstances();
	const halos = all("Halo");
	const parts = all("Part");
	icons = parts.filter(q => q.hasTags("icon")).map(inst => ({ inst, id: inst.animationName, pop: 0 }));
	items = parts.filter(q => q.hasTags("world")).map(inst => ({
		inst, id: inst.animationName, halo: halos.find(h => Math.abs(h.x - inst.x) < 2), y: inst.y, fly: 0, isTaken: false
	}));
	engine = items.find(item => item.id === "Engine");
	drop = null;
	const doors = all("Shutter").sort((a, b) => a.x - b.x);
	const way = items.filter(item => item !== engine).sort((a, b) => a.inst.x - b.inst.x);
	gates = doors.map((inst, i) => ({ inst, id: way[i].id, y: inst.y, lift: 0 }));
	for (const item of items) {
		item.isTaken = item !== engine && found.has(item.id);
		item.inst.isVisible = item.halo.isVisible = item !== engine && !item.isTaken;
	}
	for (const gate of gates) {
		if (!found.has(gate.id))
			continue;
		gate.lift = 1;
		place(gate);
	}
	isHinting = false;
	showIcons(0);
}

// Двигатель выпадает из побеждённого директора
export function dropEngine(x, y, to) {
	drop = { x, y, to, time: 0 };
	engine.inst.isVisible = engine.halo.isVisible = true;
}

export function updateParts(runtime, ghost, dt) {
	for (const item of items) updateItem(runtime, item, ghost, dt);
	updateGates(runtime, ghost, dt);
	showIcons(dt);
}

function updateItem(runtime, item, ghost, dt) {
	const { inst, halo } = item;
	if (!inst.isVisible)
		return;
	if (item === engine && drop && drop.time < DROP.time) {
		drop.time = Math.min(DROP.time, drop.time + dt);
		const k = drop.time / DROP.time;
		inst.setPosition(drop.x + (drop.to - drop.x) * k, drop.y + (DROP.y - drop.y) * k - Math.sin(k * Math.PI) * DROP.arc);
		item.y = DROP.y;
	} else if (!item.isTaken) {
		inst.y = item.y + Math.sin(runtime.gameTime * 2.5) * 7;
		if (isAlive() && distance(inst, ghost) < PICK_RADIUS) {
			item.isTaken = true;
			halo.isVisible = false;
			sound("part");
			burst(runtime, inst.x, inst.y, 16);
		}
	} else {
		item.fly = Math.min(1, item.fly + dt / FLY_TIME);
		inst.setPosition(inst.x + (ghost.x - inst.x) * item.fly, inst.y + (ghost.y - inst.y) * item.fly);
		if (item.fly === 1) {
			inst.isVisible = false;
			found.add(item.id);
			icons.find(q => q.id === item.id).pop = 1;
		}
	}
	halo.setPosition(inst.x, inst.y);
}

function place(gate) {
	gate.inst.y = gate.y - GATE.lift * gate.lift;
}

function updateGates(runtime, ghost, dt) {
	let near = null;
	for (const gate of gates) {
		if (found.has(gate.id)) {
			if (gate.lift === 0) {
				gate.inst.setAnimation("Open");
				sound("door");
			}
			gate.lift = Math.min(1, gate.lift + dt / GATE.time);
			place(gate);
			continue;
		}
		const gap = gate.inst.x - ghost.x;
		// Ворота не пропускают дальше
		if (gap < GATE.stop)
			ghost.x = gate.inst.x - GATE.stop;
		if (gap < GATE.talk)
			near = gate;
	}
	if (near && isAlive()) {
		say(runtime, ghost, `Закрыто! Сначала нужно найти ${NAMES[near.id]}. Ищи рядом!`, ghost);
		isHinting = true;
	} else if (isHinting) {
		hush();
		isHinting = false;
	}
}

function showIcons(dt) {
	for (const icon of icons) {
		icon.pop = Math.max(0, icon.pop - dt * 2);
		icon.inst.colorRgb = found.has(icon.id) ? [1, 1, 1] : DARK;
		const size = ICON * (1 + Math.sin(icon.pop * Math.PI) * 0.6);
		icon.inst.setSize(size, size);
	}
}
