// Облачко речи: стоит сбоку от призрака, со стороны говорящего, и никогда его не закрывает

import { sound } from "./audio.js";

// Высота голоса по имени анимации; заколдованные говорят ниже
const VOICES = { Bear: 0.7, Fox: 1.2, Wolf: 0.85, Hare: 1.5, Raccoon: 1.1, Grandpa: 0.75, Mom: 1.15, Kid: 1.7, Fly: 1.4, Idle: 0.45, Angry: 0.45,
	Postman: 0.9, Baker: 0.85, Student: 1.15, Granny: 1.2, Lady: 1.25, Boy: 1.6, Worker: 0.8, Engineer: 1.2, Ufo: 1.9, Count: 1.45, Toss: 1.45, Lunch: 1.45, Stand: 0.7, Walk: 0.7, Down: 0.65,
	MoonHare: 1.5, MoonMouse: 1.8, Bip: 2, Bup: 1.7,
	Sunny: 1.4, Rose: 1.6, Lilac: 1.1, Peach: 1.3 };
const EVIL_VOICE = 0.75;
const TYPING_TIME = 0.6;
const GHOST_GAP = 62;        // отступ от центра призрака до края облачка
const SCREEN_GAP = 8;
const TALL = 250;             // выше этого облачко стоит под говорящим, чтобы не закрывать его
const SIDE_SWITCH = 30;      // призрак должен пролететь настолько дальше говорящего, чтобы облачко сменило сторону

let bubble, tail, bubbleText, hintText;
let speaker = null;
let current = "";
let side = 1;

export function setupSpeech(runtime) {
	bubble = runtime.objects.Bubble.getFirstInstance();
	tail = runtime.objects.BubbleTail.getFirstInstance();
	bubbleText = runtime.objects.BubbleText.getFirstInstance();
	hintText = runtime.objects.HintText.getFirstInstance();
	speaker = null;
	hush();
}

export function hush() {
	speaker = null;
	current = "";
	for (const inst of [bubble, tail, bubbleText, hintText]) inst.isVisible = false;
}

// Вызывается каждый кадр, пока персонаж говорит
export function say(runtime, inst, text, ghost, hint = "") {
	if (speaker !== inst) {
		speaker = inst;
		current = "";
		side = inst.x < ghost.x ? -1 : 1;
	}
	if ((inst.x - ghost.x) * side < -SIDE_SWITCH)
		side = -side;

	const half = bubble.width / 2;
	const screen = runtime.layout.scrollX;
	const screenHalf = runtime.viewportWidth / 2 - SCREEN_GAP - half;
	let x = Math.max(screen - screenHalf, Math.min(screen + screenHalf, inst.x + side * (half - 60)));
	if (inst !== ghost)
		x = side > 0 ? Math.max(x, ghost.x + GHOST_GAP + half) : Math.min(x, ghost.x - GHOST_GAP - half);

	const isBelow = inst.height > TALL;
	const tailHeight = Math.abs(tail.height);
	const reach = inst.height / 2 + tailHeight + bubble.height / 2;
	// Облачко не вылезает за края экрана
	const y = isBelow
		? Math.min(runtime.layout.height - SCREEN_GAP - bubble.height / 2, inst.y + reach)
		: Math.max(60 + bubble.height / 2, inst.y - reach);
	place(inst, text, x, y, isBelow ? -1 : 1, hint);
}

// Облачко на заданном месте; down: 1 над говорящим, -1 под ним
export function sayAt(inst, text, x, y, hint = "", down = 1) {
	if (speaker !== inst)
		current = "";
	speaker = inst;
	place(inst, text, x, y, down, hint);
}

// down: 1 хвостик вниз, -1 вверх
function place(inst, text, x, y, down, hint) {
	const half = bubble.width / 2;
	const tailHeight = Math.abs(tail.height);
	bubble.setPosition(x, y);
	tail.setPosition(Math.max(x - half + 24, Math.min(x + half - 24, inst.x)), y + down * (bubble.height / 2 + tailHeight / 2 - 2));
	tail.height = tailHeight * down;
	bubbleText.setPosition(x, hint ? y - 12 : y);
	hintText.setPosition(x, y + 33);

	if (current !== text) {
		current = text;
		const voice = inst.animationName;
		sound("talk", (VOICES[voice.replace(/Evil|Free|Act|Sad/, "")] ?? 1) * (voice.endsWith("Evil") ? EVIL_VOICE : 1));
		bubbleText.typewriterText(text, TYPING_TIME);
	}
	if (hintText.text !== hint)
		hintText.text = hint;
	bubble.isVisible = tail.isVisible = bubbleText.isVisible = true;
	hintText.isVisible = hint !== "";
}
