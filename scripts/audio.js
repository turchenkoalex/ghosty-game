// Звуки и музыка. Проигрывает объект Audio через функции листа событий. M: выключить или включить звук

const VOLUME = {              // дБ
	caw: -9, beam: -14, poof: -11, woo: -20, hurt: -8, heal: -9, poison: -9, talk: -16, pop: -12, start: -9, saved: -9,
	death: -9, roar: -5, spit: -10, charge: -7, bosshit: -9, bossdie: -4, home: -6, thunder: -5,
	throw: -16, clank: -20, coin: -9, trap: -7,
	zap: -15, net: -13, crash: -11, button: -6, door: -9, glass: -7, horn: -14, part: -7, ufo: -10, launch: -5, lever: -10, reel: -14, jackpot: -7, laser: -14, field: -8
};
const AMBIENCE_VOLUME = { rain: -21, vacuum: -14 };
const MUSIC_VOLUME = { forest: -17, city: -18, lab: -17, factory: -17, space: -15, moon: -16, boss: -15 };

let runtime;
let track = "";
let background = "";
let wasMute = false;

export function setupAudio(rt) {
	runtime = rt;
}

// rate меняет высоту: 1 как записано, больше 1 выше
export function sound(name, rate = 1) {
	runtime.callFunction("playSound", name, VOLUME[name], rate);
}

// Лёгкий разброс высоты, чтобы частые звуки не надоедали
export const vary = (rate = 1) => rate * (0.92 + Math.random() * 0.16);

export function music(name) {
	if (name === track)
		return;
	track = name;
	if (name)
		runtime.callFunction("playMusic", name, MUSIC_VOLUME[name]);
	else
		runtime.callFunction("stopMusic");
}

// Фоновый шум поверх музыки, пустое имя плавно выключает
export function ambience(name) {
	if (name === background)
		return;
	background = name;
	if (name)
		runtime.callFunction("playAmbience", name, AMBIENCE_VOLUME[name]);
	else
		runtime.callFunction("stopAmbience");
}

export function updateAudio() {
	const isMute = runtime.keyboard.isKeyDown("KeyM");
	if (isMute && !wasMute)
		runtime.callFunction("toggleSound");
	wasMute = isMute;
}
