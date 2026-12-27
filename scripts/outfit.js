// Наряд (шарф, очки и шляпа вместе) и пузырь поверх призрака. Привязаны к нему: двигаются, поворачиваются и уменьшаются вместе с ним.
// Плюшевый друг не привязан: летит следом с опозданием и слетает за монетками поблизости. В лапках грибок, пока он может помочь

import { face, hasBubble, canPetHelp } from "./ghost.js";
import { OUTFIT_SLOTS, wornIn } from "./goods.js";
import { sound } from "./audio.js";
import { burst } from "./sparks.js";
import { nearestCoin, takeCoin } from "./pickups.js";
import { distance, moveTo } from "./geometry.js";

const POP_TIME = 0.25;
const SHIELD_OPACITY = 0.85;
const PET = { behind: 64, below: 12, follow: 5, sway: 6, far: 500 };     // дальше far появляется рядом сразу
const FETCH = { reach: 270, speed: 430, take: 26 };     // за монетками: не дальше reach от призрака

const GIFT = { x: 24, y: 8, time: 0.45, arc: 50, grow: 0.8 };             // грибок в лапках и его полёт к призраку

let runtime, gift, giftSize, giftFrom;
let wasReady = false;
let flight = 0;               // сколько ещё лететь подброшенному грибку, секунды
let outfits, shield, shieldSize, pet, petSize, ghostSize;
let clock = 0;
let petSpot = null;           // в сцене друг ждёт на этом месте, а не летит следом
let preview = null;           // примерка в магазине: { outfit: { слот: вещь }, bubble, pet }
let wasBubble = false;
let pop = 0;

export function setupOutfit(rt) {
	runtime = rt;
	const ghost = runtime.objects.Ghost.getFirstInstance();
	const parts = runtime.objects.Outfit.getAllInstances();
	outfits = OUTFIT_SLOTS.map(slot => ({ slot, inst: parts.find(q => q.hasTags(slot)) }));
	shield = runtime.objects.Shield.getFirstInstance();
	shieldSize = shield.width;
	for (const inst of [...outfits.map(o => o.inst), shield]) {
		inst.isVisible = false;
		inst.setPosition(ghost.x, ghost.y);
		ghost.addChild(inst, { transformX: true, transformY: true, transformWidth: true, transformHeight: true, transformAngle: true });
	}
	pet = runtime.objects.Pet.getFirstInstance();
	pet.isVisible = false;
	gift = runtime.objects.PetGift.getFirstInstance();
	gift.isVisible = false;
	giftSize = gift.width;
	wasReady = false;
	flight = 0;
	petSize = { width: pet.width, height: pet.height };
	ghostSize = Math.abs(ghost.width);
	preview = null;
	petSpot = null;
	wasBubble = false;
	pop = 0;
}

export function tryOn(next) {
	preview = next;
}

// spot: { x, y } или null, чтобы снова летел за призраком
export function holdPet(spot) {
	petSpot = spot;
}

export function updateOutfit(ghost, dt) {
	for (const { slot, inst } of outfits) {
		const kind = preview ? preview.outfit[slot] : wornIn(slot);
		inst.isVisible = ghost.isVisible && kind !== null;
		inst.opacity = ghost.opacity;
		if (kind && inst.animationName !== kind)
			inst.setAnimation(kind);
		inst.animationFrame = ghost.animationFrame;
	}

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
	if (!isHere) {
		gift.isVisible = false;
		return;
	}
	// Призрак уменьшается в сценах, друг вместе с ним
	const scale = Math.abs(ghost.width) / ghostSize;
	const coin = preview || petSpot ? null : nearestCoin(pet, ghost, FETCH.reach);
	const x = petSpot?.x ?? ghost.x - Math.sign(ghost.width) * PET.behind * scale;
	const y = (petSpot?.y ?? ghost.y + PET.below * scale) + Math.sin(clock * 2.6) * PET.sway * scale;
	const isFar = Math.hypot(x - pet.x, y - pet.y) > PET.far;
	const k = isFar ? 1 : 1 - Math.exp(-PET.follow * dt);
	if (coin && !isFar) {
		moveTo(pet, coin.inst.x, coin.inst.y, FETCH.speed * dt);
		if (distance(pet, coin.inst) < FETCH.take)
			takeCoin(coin, pet);
	} else {
		pet.setPosition(pet.x + (x - pet.x) * k, pet.y + (y - pet.y) * k);
	}
	pet.setSize(petSize.width * scale, petSize.height * scale);
	pet.opacity = ghost.opacity;
	face(pet, petSpot ? 1 : coin ? coin.inst.x - pet.x : ghost.width);
	updateGift(ghost, dt, scale);
}

function updateGift(ghost, dt, scale) {
	const isReady = preview !== null || canPetHelp();
	if (wasReady && !isReady) {
		flight = GIFT.time;
		giftFrom = { x: gift.x, y: gift.y };
		sound("throw", 1.3);
	}
	wasReady = isReady;
	gift.isVisible = ghost.isVisible && (isReady || flight > 0);

	if (flight > 0) {
		flight = Math.max(0, flight - dt);
		const k = 1 - flight / GIFT.time;
		const size = giftSize * (1 + GIFT.grow * k);
		gift.setPosition(giftFrom.x + (ghost.x - giftFrom.x) * k, giftFrom.y + (ghost.y - giftFrom.y) * k - Math.sin(k * Math.PI) * GIFT.arc);
		gift.setSize(size, size);
		gift.opacity = 1;
		if (flight === 0) {
			gift.isVisible = false;
			sound("heal");
			burst(runtime, ghost.x, ghost.y, 16);
		}
	} else if (isReady) {
		gift.setPosition(pet.x + GIFT.x * scale * Math.sign(pet.width), pet.y + GIFT.y * scale);
		gift.setSize(giftSize * scale, giftSize * scale);
		gift.opacity = pet.opacity;
	}
}
