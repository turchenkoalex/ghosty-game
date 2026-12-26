// Монетки: копятся между уровнями, гибелями и запусками игры. Тратить их пока не на что (задумка: мерч для призрака)

import { sound } from "./audio.js";

const KEY = "coins";
const BUMP_TIME = 0.3;

let runtime, icon, label, iconSize;
let total = 0;
let isLoaded = false;
let bump = 0;

export function setupCoins(rt) {
	runtime = rt;
	icon = runtime.objects.CoinIcon.getFirstInstance();
	label = runtime.objects.CoinText.getFirstInstance();
	iconSize = icon.width;
	bump = 0;
	show();
	if (!isLoaded) {
		isLoaded = true;
		runtime.storage.getItem(KEY).then(saved => {
			// Прибавляет, а не заменяет: монетку могли взять раньше, чем прочиталась копилка
			total += Number(saved) || 0;
			show();
		}).catch(() => {});
	}
}

const show = () => { label.text = String(total); };

export function addCoins(count) {
	total += count;
	bump = BUMP_TIME;
	show();
	sound("coin");
	runtime.storage.setItem(KEY, total).catch(() => {});
}

export function updateCoins(dt) {
	bump = Math.max(0, bump - dt);
	const size = iconSize * (1 + bump / BUMP_TIME * 0.5);
	icon.setSize(size, size);
}
