// Наряд и пузырь поверх призрака. Привязаны к нему: двигаются, поворачиваются и уменьшаются вместе с ним.
// Плюшевый друг не привязан: летит следом с опозданием

import { face, hasBubble } from "./ghost.js";
import { wornIn } from "./goods.js";

const POP_TIME = 0.25;
const SHIELD_OPACITY = 0.85;
const PET = { behind: 64, below: 12, follow: 5, sway: 6, far: 500 };     // дальше far появляется рядом сразу

let outfit, shield, shieldSize, pet, petSize, ghostSize;
let clock = 0;
let preview = null;           // примерка в магазине: { outfit, bubble, pet }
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
	pet = runtime.objects.Pet.getFirstInstance();
	pet.isVisible = false;
	petSize = { width: pet.width, height: pet.height };
	ghostSize = Math.abs(ghost.width);
	preview = null;
	wasBubble = false;
	pop = 0;
}

export function tryOn(next) {
	preview = next;
}

export function updateOutfit(ghost, dt) {
	const kind = preview ? preview.outfit : wornIn("outfit");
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

	updatePet(ghost, dt);
}

function updatePet(ghost, dt) {
	clock += dt;
	const isHere = (preview ? preview.pet : wornIn("pet")) !== null;
	pet.isVisible = isHere && ghost.isVisible;
	if (!isHere)
		return;
	// Призрак уменьшается в сценах, друг вместе с ним
	const scale = Math.abs(ghost.width) / ghostSize;
	const x = ghost.x - Math.sign(ghost.width) * PET.behind * scale;
	const y = ghost.y + (PET.below + Math.sin(clock * 2.6) * PET.sway) * scale;
	const isFar = Math.hypot(x - pet.x, y - pet.y) > PET.far;
	const k = isFar ? 1 : 1 - Math.exp(-PET.follow * dt);
	pet.setPosition(pet.x + (x - pet.x) * k, pet.y + (y - pet.y) * k);
	pet.setSize(petSize.width * scale, petSize.height * scale);
	pet.opacity = ghost.opacity;
	face(pet, ghost.width);
}
