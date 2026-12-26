// Облачко речи над персонажем и подсказка внизу экрана

const TYPING_TIME = 0.6;
const TAIL_OFFSET = 100;   // хвостик облачка нарисован слева от его центра

let bubble, bubbleText, hintText;
let speaker = null;
let current = "";

export function setupSpeech(runtime) {
	bubble = runtime.objects.Bubble.getFirstInstance();
	bubbleText = runtime.objects.BubbleText.getFirstInstance();
	hintText = runtime.objects.HintText.getFirstInstance();
	speaker = null;
	current = "";
	setHint("");
	show(false);
}

function show(isVisible) {
	bubble.isVisible = bubbleText.isVisible = isVisible;
}

// side: в какую сторону от говорящего вытянуто облачко, 1 вправо или -1 влево
export function say(inst, text, side) {
	if (speaker === inst && current === text)
		return;
	speaker = inst;
	current = text;
	bubble.width = Math.abs(bubble.width) * side;
	const x = inst.x + TAIL_OFFSET * side;
	const y = inst.y - Math.abs(inst.height) / 2 - bubble.height / 2;
	bubble.setPosition(x, y);
	bubbleText.setPosition(x, y - 7);
	bubbleText.typewriterText(text, TYPING_TIME);
	show(true);
}

export function hush() {
	if (!speaker)
		return;
	speaker = null;
	current = "";
	show(false);
}

export function setHint(text) {
	if (hintText.text !== text)
		hintText.text = text;
	hintText.isVisible = text !== "";
}
