// Товары магазина: что куплено, что надето, какие трофеи открыты. Хранится между запусками игры

const KEY = "goods";

// slot: вещь, которую надевают, одна на слот (neck, eyes и hat наряды, beam цвет луча, pet друг); без slot улучшение, действует всегда.
// trophy: продаётся после победы над этим боссом
export const GOODS = [
	{ id: "quick", price: 40, name: "Быстрый грибок", about: "Луч перезаряжается быстрее." },
	{ id: "wide", price: 60, name: "Широкий луч", about: "Луч толще, попасть легче." },
	{ id: "life", price: 80, name: "Четвёртая жизнь", about: "Ещё один грибок в запасе на каждом уровне." },
	{ id: "bubble", price: 50, name: "Пузырь", about: "Гасит первый удар. После гибели надувается снова." },
	{ id: "agile", price: 30, name: "Ловкость", about: "Из сети роботов вырываешься вдвое быстрее." },
	{ id: "scarf", price: 25, slot: "neck", name: "Шарфик", about: "Полосатый и тёплый. Развевается на лету." },
	{ id: "glasses", price: 30, slot: "eyes", name: "Солнечные очки", about: "В них даже гроза кажется закатом." },
	{ id: "wizard", price: 40, slot: "hat", name: "Шляпа волшебника", about: "Колдовать не научит, но звёздочки настоящие." },
	{ id: "cap", price: 60, slot: "hat", trophy: "hunter", name: "Кепка охотника", about: "Трофей из лаборатории.", locked: "Сначала победи охотника в лаборатории." },
	{ id: "crown", price: 60, slot: "hat", trophy: "mayor", name: "Корона мэра", about: "Трофей из ратуши.", locked: "Сначала победи духа мэра в городе." },
	{ id: "pink", price: 20, slot: "beam", name: "Розовый луч", about: "Цвета утреннего облака." },
	{ id: "gold", price: 20, slot: "beam", name: "Золотой луч", about: "Блестит, как полная копилка." },
	{ id: "blue", price: 20, slot: "beam", name: "Голубой луч", about: "Прохладный, как лесной ручей." },
	{ id: "plush", price: 90, slot: "pet", name: "Плюшевый призрак", about: "Собирает монетки и раз за уровень спасает от гибели." }
];

// Части наряда, их носят вместе
export const OUTFIT_SLOTS = ["neck", "eyes", "hat"];

let runtime;
let owned = new Set();
let trophies = new Set();
let worn = { neck: null, eyes: null, hat: null, beam: null, pet: null };

export const has = id => owned.has(id);
export const wornIn = slot => worn[slot];
export const hasTrophy = trophy => trophies.has(trophy);
export const isLocked = item => Boolean(item.trophy) && !trophies.has(item.trophy);

export async function loadGoods(rt) {
	runtime = rt;
	const saved = await runtime.storage.getItem(KEY).catch(() => null);
	owned = new Set([...owned, ...saved?.owned ?? []]);
	trophies = new Set([...trophies, ...saved?.trophies ?? []]);
	// Раньше наряд был один: сначала прямо в поле outfit, потом в слоте outfit
	const { outfit = saved?.outfit, ...slots } = saved?.worn ?? {};
	worn = { ...worn, ...slots };
	const old = GOODS.find(item => item.id === outfit);
	if (old)
		worn[old.slot] = old.id;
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
