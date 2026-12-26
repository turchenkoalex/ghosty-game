// Товары магазина: что куплено, что надето, какие трофеи открыты. Хранится между запусками игры

const KEY = "goods";

// slot: вещь для красоты, надета одна на слот (outfit наряд, beam цвет луча, pet друг); без slot улучшение, действует всегда.
// trophy: продаётся после победы над этим боссом
export const GOODS = [
	{ id: "quick", price: 40, name: "Быстрый грибок", about: "Луч перезаряжается быстрее." },
	{ id: "wide", price: 60, name: "Широкий луч", about: "Луч толще, попасть легче." },
	{ id: "life", price: 80, name: "Четвёртая жизнь", about: "Ещё один грибок в запасе на каждом уровне." },
	{ id: "bubble", price: 50, name: "Пузырь", about: "Гасит первый удар. После гибели надувается снова." },
	{ id: "agile", price: 30, name: "Ловкость", about: "Из сети роботов вырываешься вдвое быстрее." },
	{ id: "scarf", price: 25, slot: "outfit", name: "Шарфик", about: "Полосатый и тёплый. Развевается на лету." },
	{ id: "wizard", price: 40, slot: "outfit", name: "Шляпа волшебника", about: "Колдовать не научит, но звёздочки настоящие." },
	{ id: "cap", price: 60, slot: "outfit", trophy: "hunter", name: "Кепка охотника", about: "Трофей из лаборатории.", locked: "Сначала победи охотника в лаборатории." },
	{ id: "crown", price: 60, slot: "outfit", trophy: "mayor", name: "Корона мэра", about: "Трофей из ратуши.", locked: "Сначала победи духа мэра в городе." },
	{ id: "pink", price: 20, slot: "beam", name: "Розовый луч", about: "Цвета утреннего облака." },
	{ id: "gold", price: 20, slot: "beam", name: "Золотой луч", about: "Блестит, как полная копилка." },
	{ id: "blue", price: 20, slot: "beam", name: "Голубой луч", about: "Прохладный, как лесной ручей." },
	{ id: "plush", price: 70, slot: "pet", name: "Плюшевый призрак", about: "Летает следом и ничего не делает. Зато какой милый!" }
];

let runtime;
let owned = new Set();
let trophies = new Set();
let worn = { outfit: null, beam: null, pet: null };

export const has = id => owned.has(id);
export const wornIn = slot => worn[slot];
export const isLocked = item => Boolean(item.trophy) && !trophies.has(item.trophy);

export async function loadGoods(rt) {
	runtime = rt;
	const saved = await runtime.storage.getItem(KEY).catch(() => null);
	owned = new Set([...owned, ...saved?.owned ?? []]);
	trophies = new Set([...trophies, ...saved?.trophies ?? []]);
	// До цветов луча и друга сохранялся только наряд, прямо в поле outfit
	worn = { ...worn, ...saved?.worn ?? { outfit: saved?.outfit ?? null } };
}

function save() {
	runtime.storage.setItem(KEY, { owned: [...owned], trophies: [...trophies], worn }).catch(() => {});
}

// Новая вещь сразу надевается
export function own(item) {
	owned.add(item.id);
	if (item.slot)
		worn[item.slot] = item.id;
	save();
}

// id: null снимает вещь
export function wear(slot, id) {
	worn[slot] = id;
	save();
}

export function award(trophy) {
	if (trophies.has(trophy))
		return;
	trophies.add(trophy);
	save();
}
