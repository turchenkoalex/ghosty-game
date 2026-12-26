// Облачко речи: стоит сбоку от призрака, со стороны говорящего, и никогда его не закрывает

const TYPING_TIME = 0.6;
const GHOST_GAP = 62;        // отступ от центра призрака до края облачка
const SCREEN_GAP = 8;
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

	// У высоких персонажей облачко не вылезает за верхний край
	const bottom = Math.max(60 + bubble.height, inst.y - Math.abs(inst.height) / 2 - tail.height);
	const y = bottom - bubble.height / 2;
	bubble.setPosition(x, y);
	tail.setPosition(Math.max(x - half + 24, Math.min(x + half - 24, inst.x)), bottom + tail.height / 2 - 2);
	bubbleText.setPosition(x, hint ? y - 12 : y);
	hintText.setPosition(x, y + 33);

	if (current !== text) {
		current = text;
		bubbleText.typewriterText(text, TYPING_TIME);
	}
	if (hintText.text !== hint)
		hintText.text = hint;
	bubble.isVisible = tail.isVisible = bubbleText.isVisible = true;
	hintText.isVisible = hint !== "";
}
