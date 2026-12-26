// Призрак: направление взгляда, жизни, отбрасывание, неуязвимость, гибель

const INVULNERABLE_TIME = 2;
const KNOCKBACK_SPEED = 620;
const KNOCKBACK_FADE = 6;     // чем больше, тем короче отлёт
const DEATH_TIME = 1.6;

let lives = [];               // грибки на экране, последний пропадает первым
let losing = [];              // грибки, которые сейчас исчезают
let invulnerable = 0;
let knock = { x: 0, y: 0 };
let death = 0;

export const isAlive = () => death === 0;

export function setupGhost(runtime) {
	lives = runtime.objects.Life.getAllInstances().sort((a, b) => a.x - b.x);
	losing = [];
	invulnerable = 0;
	knock = { x: 0, y: 0 };
	death = 0;
}

// Спрайты нарисованы лицом вправо
export function face(inst, dx) {
	if (dx !== 0)
		inst.width = Math.abs(inst.width) * Math.sign(dx);
}

export function updateGhost(runtime, ghost, dt) {
	for (const life of losing) {
		life.width += 60 * dt;
		life.height += 60 * dt;
		life.opacity -= 2.5 * dt;
	}

	if (!isAlive()) {
		death += dt;
		ghost.y -= 45 * dt;
		ghost.opacity = Math.max(0, 1 - death / DEATH_TIME);
		if (death >= DEATH_TIME) {
			death = -Infinity;   // перезапуск запрашивается один раз
			runtime.goToLayout("Layout 1");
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

	invulnerable = Math.max(0, invulnerable - dt);
	ghost.opacity = invulnerable > 0 && Math.floor(invulnerable * 10) % 2 ? 0.3 : 1;
}

// Возвращает true, если удар засчитан
export function hurtGhost(ghost, from) {
	if (!isAlive() || invulnerable > 0)
		return false;

	losing.push(lives.pop());

	const move = ghost.behaviors["8Direction"];
	move.vectorX = move.vectorY = 0;

	if (lives.length === 0) {
		death = Number.EPSILON;
		move.isEnabled = false;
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
