// Погода: в бою с боссом темнеет, идёт дождь и бьют молнии, после победы выходит солнце и радуга

import { bossPhase } from "./boss.js";
import { sound, vary, ambience } from "./audio.js";

const DARKEN_TIME = 2.5;
const CLEAR_TIME = 4;
const SHADE = 0.62;               // непрозрачность в разгар грозы
const RAIN = 0.6;
const RAIN_SPEED = { x: -170, y: 760 };
const LIGHTNING_GAP = [4, 8];     // секунд между молниями; чаще нельзя, вспышки утомляют глаза
const BOLT_TIME = 0.35;
const FLASH = 0.45;
const RAINBOW_DELAY = 1.5;        // от победы до радуги
const RAINBOW_TIME = 4;
const RAINBOW = 0.6;

const random = (min, max) => min + Math.random() * (max - min);
const clamp = v => Math.max(0, Math.min(1, v));

let shade, flash, bolt, rays, rainbow, clouds, drops;
let storm, nextBolt, boltTime, thunder, sunTime, clock, isRaining;

export function setupWeather(runtime) {
	const one = name => runtime.objects[name].getFirstInstance();
	const all = name => runtime.objects[name].getAllInstances().map(inst => ({ inst, x: inst.x, y: inst.y }));
	[shade, flash, bolt, rays, rainbow] = ["StormShade", "Flash", "Bolt", "SunRays", "Rainbow"].map(one);
	clouds = all("StormCloud");
	drops = all("Rain");
	storm = boltTime = sunTime = clock = 0;
	nextBolt = 0.4;               // первая молния вместе с рёвом
	thunder = Infinity;
	isRaining = false;
	ambience("");
	draw();
}

export function updateWeather(dt) {
	const phase = bossPhase();
	clock += dt;
	storm = clamp(storm + (phase === "fight" ? dt / DARKEN_TIME : -dt / CLEAR_TIME));
	if (phase === "won")
		sunTime += dt;

	if (isRaining !== (phase === "fight")) {
		isRaining = !isRaining;
		ambience(isRaining ? "rain" : "");
	}

	boltTime = Math.max(0, boltTime - dt);
	if (phase === "fight") {
		nextBolt -= dt;
		if (nextBolt <= 0) {
			nextBolt = random(...LIGHTNING_GAP);
			boltTime = BOLT_TIME;
			thunder = random(0.25, 0.9);    // гром отстаёт от вспышки
			bolt.x = random(90, 760);
			bolt.width = Math.abs(bolt.width) * (Math.random() < 0.5 ? -1 : 1);
		}
	}
	thunder -= dt;
	if (thunder <= 0) {
		thunder = Infinity;
		sound("thunder", vary());
	}
	draw();
}

function draw() {
	shade.opacity = storm * SHADE;
	bolt.opacity = clamp(boltTime / BOLT_TIME * 1.5);
	flash.opacity = (boltTime / BOLT_TIME) ** 2 * FLASH;
	for (const c of clouds) {
		c.inst.opacity = clamp(storm * 1.5);
		c.inst.setPosition(c.x + Math.sin(clock * 0.3 + c.x) * 14, c.y - (1 - storm) * 170);
	}
	// Плитки дождя 428x480 едут по кругу и стыкуются без шва
	for (const d of drops) {
		d.inst.opacity = storm * RAIN;
		d.inst.setPosition(d.x + clock * RAIN_SPEED.x % 428, d.y + clock * RAIN_SPEED.y % 480);
	}
	const sun = clamp(sunTime / CLEAR_TIME);
	rays.opacity = sun * (0.4 + Math.sin(clock * 1.5) * 0.08);
	rays.angle = clock * 0.06;
	rainbow.opacity = clamp((sunTime - RAINBOW_DELAY) / RAINBOW_TIME) * RAINBOW;
}
