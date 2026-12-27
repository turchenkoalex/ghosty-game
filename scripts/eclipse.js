// Затмение на Луне: с началом боя с боссом Солнце заходит за Землю, вокруг неё горит красная корона, а грунт темнеет.
// После победы Солнце выходит с другой стороны. Призрак, босс и снаряды остаются яркими, чтобы их было видно

import { arenaPhase } from "./invaders.js";
import { sound } from "./audio.js";
import { clamp } from "./geometry.js";

const HIDE_TIME = 6.5;             // за сколько Солнце заходит за Землю
const SHOW_TIME = 6;
const FROM = { x: -470, y: -30 };  // Солнце относительно Земли до затмения и после
const TO = { x: 265, y: -75 };
const TOUCH = 215;                 // на этом расстоянии край Солнца касается Земли, и начинает темнеть
const TOTAL = 90;                  // ближе темно полностью
const SKY = [0.62, 0.42, 0.5];     // цвета в полной темноте
const LAND = [0.5, 0.27, 0.3];
const LANDS = ["FarMoon", "MoonBase", "MoonField", "MoonProp", "Mound", "Citizen"];

let sun, corona, earth, night, sky, lands, hidden, shown, clock, drawn, isTotal;

export function setupEclipse(runtime) {
	const all = name => runtime.objects[name].getAllInstances();
	sun = all("Sun")[0];
	corona = all("Corona")[0];
	[earth, night] = ["sky", "night"].map(tag => all("Planet").find(q => q.hasTags(tag)));
	sky = all("Space").filter(q => !q.hasTags("flight"));
	lands = LANDS.flatMap(all);
	hidden = shown = clock = 0;
	drawn = -1;
	isTotal = false;
	draw();
}

export function updateEclipse(dt) {
	const phase = arenaPhase();
	clock += dt;
	if (phase !== "wait")
		hidden = clamp(hidden + dt / HIDE_TIME);
	if (phase === "won")
		shown = clamp(shown + dt / SHOW_TIME);
	draw();
}

function draw() {
	const ease = k => k * (2 - k);
	const away = 1 - ease(hidden), out = shown * shown * (3 - 2 * shown);
	const x = FROM.x * away + TO.x * out, y = FROM.y * away + TO.y * out;
	sun.setPosition(earth.x + x, earth.y + y);
	const dark = clamp((TOUCH - Math.hypot(x, y)) / (TOUCH - TOTAL));
	night.opacity = dark;
	corona.opacity = dark * (0.88 + Math.sin(clock * 1.7) * 0.12);
	corona.angle = clock * 0.03;
	if (dark === 1 && !isTotal) {
		isTotal = true;
		sound("field", 0.5);
	}
	if (dark === drawn)
		return;
	drawn = dark;
	tint(sky, SKY, dark);
	tint(lands, LAND, dark);
}

function tint(list, color, dark) {
	const rgb = color.map(c => 1 - (1 - c) * dark);
	for (const inst of list) inst.colorRgb = rgb;
}
