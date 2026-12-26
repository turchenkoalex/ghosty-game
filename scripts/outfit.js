// Наряд и пузырь поверх призрака. Привязаны к нему: двигаются, поворачиваются и уменьшаются вместе с ним

import { hasBubble } from "./ghost.js";
import { wornOutfit } from "./goods.js";

const POP_TIME = 0.25;
const SHIELD_OPACITY = 0.85;

let outfit, shield, shieldSize;
let preview = null;           // примерка в магазине: { outfit, bubble }
let wasBubble = false;
let pop = 0;

export function setupOutfit(runtime) {
	const ghost = runtime.objects.Ghost.getFirstInstance();
	outfit = runtime.objects.Outfit.getFirstInstance();
	shield = runtime.objects.Shield.getFirstInstance();
	shieldSize = shield.width;
	for (const inst of [outfit, shield]) {
		inst.isVisible = false;
		inst.setPosition(ghost.x, ghost.y);
		ghost.addChild(inst, { transformX: true, transformY: true, transformWidth: true, transformHeight: true, transformAngle: true });
	}
	preview = null;
	wasBubble = false;
	pop = 0;
}

export function tryOn(next) {
	preview = next;
}

export function updateOutfit(ghost, dt) {
	const kind = preview ? preview.outfit : wornOutfit();
	outfit.isVisible = ghost.isVisible && kind !== null;
	outfit.opacity = ghost.opacity;
	if (kind && outfit.animationName !== kind)
		outfit.setAnimation(kind);
	outfit.animationFrame = ghost.animationFrame;

	// Лопнувший пузырь раздувается и тает
	const isBubble = preview ? preview.bubble : hasBubble();
	if (wasBubble && !isBubble && !preview)
		pop = POP_TIME;
	wasBubble = isBubble;
	pop = Math.max(0, pop - dt);
	shield.isVisible = ghost.isVisible && (isBubble || pop > 0);
	shield.opacity = SHIELD_OPACITY * (isBubble ? ghost.opacity : pop / POP_TIME);
	if (pop > 0)
		shield.setSize(shieldSize * (1.5 - pop / POP_TIME * 0.5), shieldSize * (1.5 - pop / POP_TIME * 0.5));
}
