// Мусор, которым кидаются городские духи и мэр, а на заводе гайки, шестерни и отчёты: летит по дуге, сбивается лучом, на асфальте безвреден

import { hurtGhost } from "./ghost.js";
import { sound, vary } from "./audio.js";
import { burst } from "./sparks.js";
import { random, clamp, distance, distanceToSegment, pick } from "./geometry.js";

const KINDS = ["Can", "Banana", "Bag", "Bottle", "Paper", "Fish"];
const GRAVITY = 420;
const SPEED = 330;                 // по прямой до цели, определяет время полёта
const FLIGHT_TIME = [0.8, 1.5];
const LEAD = [0.1, 1];             // какую часть пути призрака учитывает бросок: то в него, то наперерез
const DROP_SPEED = 170;
const GROUND_Y = 440;
const HIT_RADIUS = 34;
const BEAM_RADIUS = 30;
const LITTER_TIME = 1.5;           // сколько лежит на земле
const LAYER = "Layer 0";

let pieces = [];

export function setupTrash() {
	pieces = [];
}

function create(runtime, kind, x, y, vx, vy) {
	const inst = runtime.objects.Trash.createInstance(LAYER, x, y);
	inst.setAnimation(kind ?? pick(KINDS));
	inst.isVisible = true;
	pieces.push({ inst, vx, vy, spin: random(4, 9) * (vx < 0 ? -1 : 1), rest: 0 });
}

// Бросок дугой в призрака; shift сдвигает точку прицела по горизонтали
export function throwAt(runtime, from, ghost, kind, shift = 0) {
	const time = clamp(distance(from, ghost) / SPEED, ...FLIGHT_TIME);
	const move = ghost.behaviors["8Direction"];
	const lead = random(...LEAD) * time;
	const dx = ghost.x + move.vectorX * lead + shift - from.x;
	const dy = ghost.y + move.vectorY * lead - from.y;
	create(runtime, kind, from.x, from.y, dx / time, dy / time - GRAVITY * time / 2);
	sound("throw", vary());
}

// Падает с неба отвесно; без kind случайный мусор
export function dropAt(runtime, x, kind = null) {
	create(runtime, kind, x, -20, 0, DROP_SPEED);
}

export function updateTrash(ghost, dt) {
	pieces = pieces.filter(p => {
		const { inst } = p;
		if (p.rest > 0) {
			p.rest -= dt;
			inst.opacity = Math.min(1, p.rest * 2);
			if (p.rest <= 0)
				inst.destroy();
			return p.rest > 0;
		}

		p.vy += GRAVITY * dt;
		inst.setPosition(inst.x + p.vx * dt, inst.y + p.vy * dt);
		inst.angle += p.spin * dt;
		if (distance(inst, ghost) < HIT_RADIUS && hurtGhost(ghost, inst)) {
			inst.destroy();
			return false;
		}
		if (inst.y >= GROUND_Y) {
			inst.y = GROUND_Y;
			p.rest = LITTER_TIME;
			if (Math.abs(inst.x - ghost.x) < 500)
				sound("clank", vary());
		}
		return true;
	});
}

// Сбивает летящий мусор вдоль луча a-b
export function shootTrash(runtime, a, b) {
	pieces = pieces.filter(p => {
		if (p.rest > 0 || distanceToSegment(p.inst, a, b) > BEAM_RADIUS)
			return true;
		burst(runtime, p.inst.x, p.inst.y, 6);
		p.inst.destroy();
		return false;
	});
}

export function clearTrash(runtime) {
	for (const p of pieces) {
		burst(runtime, p.inst.x, p.inst.y, 4);
		p.inst.destroy();
	}
	pieces = [];
}
