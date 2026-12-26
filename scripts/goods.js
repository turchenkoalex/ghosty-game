// Товары магазина: что куплено, что надето, какие трофеи открыты. Хранится между запусками игры

const KEY = "goods";

// outfit: наряд, только внешний вид; trophy: продаётся после победы над этим боссом
export const GOODS = [
	{ id: "quick", price: 40, name: "Быстрый грибок", about: "Луч перезаряжается быстрее." },
	{ id: "wide", price: 60, name: "Широкий луч", about: "Луч толще, попасть легче." },
	{ id: "life", price: 80, name: "Четвёртая жизнь", about: "Ещё один грибок в запасе на каждом уровне." },
	{ id: "bubble", price: 50, name: "Пузырь", about: "Гасит первый удар. После гибели надувается снова." },
	{ id: "agile", price: 30, name: "Ловкость", about: "Из сети роботов вырываешься вдвое быстрее." },
	{ id: "scarf", price: 25, outfit: true, name: "Шарфик", about: "Полосатый и тёплый. Развевается на лету." },
	{ id: "wizard", price: 40, outfit: true, name: "Шляпа волшебника", about: "Колдовать не научит, но звёздочки настоящие." },
	{ id: "cap", price: 60, outfit: true, trophy: "hunter", name: "Кепка охотника", about: "Трофей из лаборатории.", locked: "Сначала победи охотника в лаборатории." },
	{ id: "crown", price: 60, outfit: true, trophy: "mayor", name: "Корона мэра", about: "Трофей из ратуши.", locked: "Сначала победи духа мэра в городе." }
];

let runtime;
let owned = new Set();
let trophies = new Set();
let outfit = null;

export const has = id => owned.has(id);
export const wornOutfit = () => outfit;
export const isLocked = item => Boolean(item.trophy) && !trophies.has(item.trophy);

export async function loadGoods(rt) {
	runtime = rt;
	const saved = await runtime.storage.getItem(KEY).catch(() => null);
	owned = new Set([...owned, ...saved?.owned ?? []]);
	trophies = new Set([...trophies, ...saved?.trophies ?? []]);
	outfit ??= saved?.outfit ?? null;
}

function save() {
	runtime.storage.setItem(KEY, { owned: [...owned], trophies: [...trophies], outfit }).catch(() => {});
}

// Новый наряд сразу надевается
export function own(item) {
	owned.add(item.id);
	if (item.outfit)
		outfit = item.id;
	save();
}

export function wear(id) {
	outfit = id;
	save();
}

export function award(trophy) {
	if (trophies.has(trophy))
		return;
	trophies.add(trophy);
	save();
}
