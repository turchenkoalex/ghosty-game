// Призрак: направление взгляда, жизни, лечение и отрава, отбрасывание, неуязвимость, гибель

import { sound } from "./audio.js";
import { has, wornIn } from "./goods.js";

const BASE_LIVES = 3;         // четвёртый грибок покупается в магазине
const INVULNERABLE_TIME = 2;
const KNOCKBACK_SPEED = 620;
const KNOCKBACK_FADE = 6;     // чем больше, тем короче отлёт
const DEATH_TIME = 1.6;
const POISON_TIME = 1.5;       // сколько видна зелень отравления

let slots = [];               // грибки на экране слева направо
let lives = 0;
let lifeSize = 0;
let poisoned = 0;
let invulnerable = 0;
let knock = { x: 0, y: 0 };
let death = 0;
let bubble = false;           // пузырь из магазина, гасит один удар
let isHelpUsed = false;       // плюшевый друг уже отдал грибок на этом уровне
let afterDeath = false;
let isRetry = false;          // уровень перезапущен после гибели: помощь не возвращается
let resumeLives = null;       // сколько жизней было при выходе из уровня

// Уровень начат заново после гибели, а не с начала
export const isAfterDeath = () => afterDeath;
export const isRetrying = () => isRetry;
export const getLives = () => lives;
export const wasHelpUsed = () => isHelpUsed;
export const hasBubble = () => bubble;
// Плюшевый друг летит рядом и ещё не отдал свой грибок
export const canPetHelp = () => wornIn("pet") !== null && !isHelpUsed;
export const isAlive = () => death === 0;
export const isHealthy = () => lives === slots.length;

// Продолжение после выхода: как перезапуск после гибели, но с прежними жизнями (null: с полными)
export function continueAs(count, isUsed) {
	isRetry = true;
	isHelpUsed = isUsed;
	resumeLives = count ?? Infinity;
}

export function setupGhost(runtime) {
	slots = runtime.objects.Life.getAllInstances().sort((a, b) => a.x - b.x);
	if (!has("life"))
		for (const extra of slots.splice(BASE_LIVES)) extra.destroy();
	bubble = has("bubble");
	isHelpUsed = isHelpUsed && isRetry;
	afterDeath = isRetry;
	isRetry = false;
	lives = Math.min(resumeLives ?? Infinity, slots.length);
	for (const lost of slots.slice(lives)) lost.opacity = 0;
	lifeSize = slots[0].width;
	poisoned = 0;
	invulnerable = resumeLives === null ? 0 : INVULNERABLE_TIME;      // рядом может оказаться враг
	resumeLives = null;
	knock = { x: 0, y: 0 };
	death = 0;
}

// Спрайты нарисованы лицом вправо
export function face(inst, dx) {
	if (dx !== 0)
		inst.width = Math.abs(inst.width) * Math.sign(dx);
}

export function updateGhost(runtime, ghost, dt) {
	// Потерянный грибок раздувается и тает, полученный появляется большим и сжимается
	slots.forEach((life, i) => {
		const isOwned = i < lives;
		const size = isOwned ? Math.max(lifeSize, life.width - 60 * dt) : life.width + 60 * dt;
		life.setSize(size, size);
		life.opacity = isOwned ? 1 : Math.max(0, life.opacity - 2.5 * dt);
	});

	if (!isAlive()) {
		death += dt;
		ghost.y -= 45 * dt;
		ghost.opacity = Math.max(0, 1 - death / DEATH_TIME);
		if (death >= DEATH_TIME) {
			death = -Infinity;   // перезапуск запрашивается один раз
			isRetry = true;
			runtime.goToLayout(runtime.layout.name);
		}
		return;
	}

	const keys = runtime.keyboard;
	const left = keys.isKeyDown("KeyA") || keys.isKeyDown("ArrowLeft");
	const right = keys.isKeyDown("KeyD") || keys.isKeyDown("ArrowRight");
	face(ghost, right - left);

	ghost.x += knock.x * dt;
	ghost.y += knock.y * dt;
	const fade = Math.exp(-KNOCKBACK_FADE * dt);
	knock.x *= fade;
	knock.y *= fade;

	if (poisoned > 0) {
		poisoned -= dt;
		ghost.colorRgb = poisoned > 0 ? [0.75, 0.85, 0.2] : [1, 1, 1];
	}

	invulnerable = Math.max(0, invulnerable - dt);
	ghost.opacity = invulnerable > 0 && Math.floor(invulnerable * 10) % 2 ? 0.3 : 1;
}

function stop(ghost) {
	const move = ghost.behaviors["8Direction"];
	move.vectorX = move.vectorY = 0;
	return move;
}

function loseLife(ghost) {
	lives--;
	const move = stop(ghost);
	// Вместо гибели друг подкидывает грибок (полёт показывает outfit.js)
	if (lives === 0 && canPetHelp()) {
		isHelpUsed = true;
		lives = 1;
		slots[0].setSize(lifeSize * 1.8, lifeSize * 1.8);
		invulnerable = INVULNERABLE_TIME;
	}
	if (lives === 0) {
		death = Number.EPSILON;
		sound("death");
		move.isEnabled = false;
	}
}

export function heal() {
	if (isHealthy())
		return;
	slots[lives].setSize(lifeSize * 1.8, lifeSize * 1.8);
	lives++;
	sound("heal");
}

export function poison(ghost) {
	poisoned = POISON_TIME;
	sound("poison");
	loseLife(ghost);
}

// Отключает управление для финальной сцены
export function freeze(ghost) {
	stop(ghost).isEnabled = false;
	ghost.opacity = 1;
	ghost.colorRgb = [1, 1, 1];
}

// Возвращает управление после сцены
export function release(ghost) {
	stop(ghost).isEnabled = true;
}

// Возвращает true, если удар засчитан. isPoison: призрак ещё и зеленеет
export function hurtGhost(ghost, from, isPoison = false) {
	if (!isAlive() || invulnerable > 0)
		return false;

	if (bubble) {
		bubble = false;
		sound("pop", 0.7);
	} else {
		if (isPoison)
			poisoned = POISON_TIME;
		sound(isPoison ? "poison" : "hurt");
		loseLife(ghost);
		if (!isAlive())
			return true;
	}

	const dx = ghost.x - from.x;
	const dy = ghost.y - from.y;
	const d = Math.hypot(dx, dy);
	knock = d > 1
		? { x: dx / d * KNOCKBACK_SPEED, y: dy / d * KNOCKBACK_SPEED }
		: { x: -Math.sign(ghost.width) * KNOCKBACK_SPEED, y: 0 };
	invulnerable = INVULNERABLE_TIME;
	return true;
}
