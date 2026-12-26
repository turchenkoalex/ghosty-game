// Мелкие общие расчёты

export const random = (min, max) => min + Math.random() * (max - min);
export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const pick = list => list[Math.floor(Math.random() * list.length)];

// Расстояние от точки до отрезка a-b, например до луча
export function distanceToSegment(p, a, b) {
	const lx = b.x - a.x, ly = b.y - a.y;
	const t = clamp(((p.x - a.x) * lx + (p.y - a.y) * ly) / (lx * lx + ly * ly || 1));
	return Math.hypot(p.x - a.x - lx * t, p.y - a.y - ly * t);
}
