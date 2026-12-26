// Злые духи животных. Начальная позиция Spirit в редакторе — его укрытие за деревом.
// hide (спрятан) -> peek (выглядывает) -> hunt (летит к призраку) -> home (возвращается) -> hide

const PEEK_OFFSET = 66;     // насколько высовывается из-за дерева
const PEEK_SPEED = 90;
const HUNT_SPEED = 95;      // медленнее призрака (260)
const HOME_SPEED = 130;
const TURN_RATE = 2.5;      // плавность поворота в погоне
const NOTICE_RADIUS = 450;  // ближе этого дух выходит из укрытия
const LEASH_RADIUS = 550;   // дальше этого от дерева не гонится

const random = (min, max) => min + Math.random() * (max - min);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

let spirits = [];
let isTicking = false;

export function setupSpirits(runtime) {
	spirits = runtime.objects.Spirit.getAllInstances().map((inst, i) => {
		inst.opacity = 0;
		return {
			inst,
			home: { x: inst.x, y: inst.y },
			state: "hide",
			timer: 1 + i * 0.8 + random(0, 1),
			side: 1,
			vx: 0,
			vy: 0
		};
	});

	if (!isTicking) {
		isTicking = true;
		runtime.addEventListener("tick", () => {
			const ghost = runtime.objects.Ghost.getFirstInstance();
			if (ghost)
				for (const s of spirits) update(s, ghost, runtime.dt);
		});
	}
}

function enter(s, state, timer) {
	s.state = state;
	s.timer = timer;
}

// Двигает духа к точке, возвращает true по прибытии
function moveTo(inst, x, y, step) {
	const d = Math.hypot(x - inst.x, y - inst.y);
	if (d <= step) {
		inst.setPosition(x, y);
		return true;
	}
	inst.setPosition(inst.x + (x - inst.x) / d * step, inst.y + (y - inst.y) / d * step);
	return false;
}

// Спрайт нарисован лицом вправо
function face(inst, dx) {
	if (Math.abs(dx) > 2)
		inst.width = Math.abs(inst.width) * Math.sign(dx);
}

function update(s, ghost, dt) {
	const { inst, home } = s;
	const targetOpacity = s.state === "hide" ? 0 : 1;
	inst.opacity += Math.max(-dt * 4, Math.min(dt * 4, targetOpacity - inst.opacity));

	switch (s.state) {
	case "hide":
		s.timer -= dt;
		if (s.timer <= 0) {
			s.side = ghost.x < home.x ? -1 : 1;
			face(inst, s.side * 10);
			enter(s, "peek", random(0.9, 1.6));
		}
		break;

	case "peek":
		if (moveTo(inst, home.x + s.side * PEEK_OFFSET, home.y, PEEK_SPEED * dt)) {
			face(inst, ghost.x - inst.x);
			s.timer -= dt;
			if (s.timer <= 0) {
				if (distance(ghost, home) < NOTICE_RADIUS && Math.random() < 0.65) {
					s.vx = s.vy = 0;
					enter(s, "hunt", random(5, 8));
				} else {
					enter(s, "home", 0);
				}
			}
		}
		break;

	case "hunt": {
		const d = distance(ghost, inst) || 1;
		const k = Math.min(1, TURN_RATE * dt);
		// У самого призрака останавливается, чтобы не дрожать на месте
		const speed = d > 8 ? HUNT_SPEED : 0;
		s.vx += ((ghost.x - inst.x) / d * speed - s.vx) * k;
		s.vy += ((ghost.y - inst.y) / d * speed - s.vy) * k;
		inst.setPosition(inst.x + s.vx * dt, inst.y + s.vy * dt);
		face(inst, ghost.x - inst.x);
		s.timer -= dt;
		if (s.timer <= 0 || distance(inst, home) > LEASH_RADIUS)
			enter(s, "home", 0);
		break;
	}

	case "home":
		face(inst, home.x - inst.x);
		if (moveTo(inst, home.x, home.y, HOME_SPEED * dt))
			enter(s, "hide", random(2, 5));
		break;
	}
}
