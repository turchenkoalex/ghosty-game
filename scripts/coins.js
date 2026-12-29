// Монетки: копятся между уровнями, гибелями и запусками игры. Тратятся в магазине (shop.js)

import { sound } from "./audio.js";
import { has } from "./goods.js";

const KEY = "coins";
const BUMP_TIME = 0.3;
const LIFE_STEP = 42;         // четвёртая жизнь сдвигает монетки вправо

let runtime, icon, label, iconSize;
let total = 0;
let bump = 0;

export const getCoins = () => total;

export async function loadCoins(rt) {
	runtime = rt;
	total += Number(await runtime.storage.getItem(KEY).catch(() => 0)) || 0;
}

export function setupCoins(rt, level) {
	runtime = rt;
	icon = runtime.objects.CoinIcon.getFirstInstance();
	label = runtime.objects.CoinText.getFirstInstance();
	iconSize = icon.width;
	bump = 0;
	if (!level.isScreen && has("life"))
		for (const inst of [icon, label, runtime.objects.CoinPlate.getFirstInstance()]) inst.x += LIFE_STEP;
	show();
}

const show = () => { label.text = String(total); };

export function addCoins(count) {
	change(count);
	bump = BUMP_TIME;
	sound("coin");
}

// Возвращает false, если монеток не хватает
export function spendCoins(count) {
	if (total < count)
		return false;
	change(-count);
	bump = BUMP_TIME;
	return true;
}

// Забирает сколько есть, но не больше count. Возвращает, сколько забрал
export function loseCoins(count) {
	const lost = Math.min(count, total);
	if (lost > 0)
		spendCoins(lost);
	return lost;
}

function change(delta) {
	total += delta;
	show();
	runtime.storage.setItem(KEY, total).catch(() => {});
}

export function updateCoins(dt) {
	bump = Math.max(0, bump - dt);
	const size = iconSize * (1 + bump / BUMP_TIME * 0.5);
	icon.setSize(size, size);
}
