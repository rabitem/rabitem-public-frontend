import { rabbitFeet, rabbitTriangles, seeded } from './rabbit'
import { swing, viewer, type Color, type Face, type Vector } from './stage'

// The paper models of the hero animation. The rabbit is the logo with a body: two mirrored sides
// built from the logo's triangles, joined along the back, so from the front it is still the logo.

export const paper: Color = [250, 248, 238]
export const dust: Color = [128, 130, 122]
export const orange: Color = [255, 146, 54]
export const green: Color = [95, 191, 74]
export const teal: Color = [24, 178, 182]
export const violet: Color = [128, 98, 240]
export const gold: Color = [242, 201, 76]
export const pink: Color = [240, 100, 128]

const shaded = (color: Color, shade: number): Color => [color[0] * shade, color[1] * shade, color[2] * shade]

// How far each corner of the logo stands out to the side.
const widths: Record<string, number> = {
	'200,450': 14, '300,350': 48, '340,350': 52, '380,350': 52, '350,450': 82, '450,400': 72,
	'650,450': 98, '750,600': 62, '850,580': 8, '820,650': 26, '730,650': 78,
	'450,550': 135, '600,650': 140, '300,550': 66, '450,700': 84, '400,700': 88,
	'300,800': 66, '400,800': 78, '550,800': 84, '700,800': 88,
}
// The logo's two ears become one on each side.
const nearEar = 2
const farEar = 3
// The seams between the two sides: along the back, down the chest and under the belly.
const seams = [
	[[200, 450], [300, 350]], [[300, 350], [380, 350]], [[380, 350], [450, 400]],
	[[450, 400], [650, 450]], [[650, 450], [750, 600]], [[750, 600], [850, 580]],
	[[200, 450], [350, 450]], [[350, 450], [300, 550]], [[400, 700], [450, 700]], [[820, 650], [850, 580]],
] as const

type Part = { points: Vector[], shade: number, index: number, distance: number }

const random = seeded(11)
const parts: Part[] = []

function add (points: Vector[], shade: number, index: number, side: number) {
	// How far the loose piece floats from the viewer: the near side in front, the far side behind.
	const distance = side > 0 ? .55 + random() * .45 : 1.06 + random() * .85
	parts.push({ points, shade: .62 + .38 * shade, index, distance })
}

for (const side of [1, -1]) {
	rabbitTriangles.forEach(([x1, y1, x2, y2, x3, y3, shade], index) => {
		if (index === nearEar || index === farEar) return
		add([[x1, y1], [x2, y2], [x3, y3]].map(([x, y]): Vector => [x, y, side * widths[`${x},${y}`]]), shade, index, side)
	})
}
for (const [index, side] of [[nearEar, 1], [farEar, -1]] as const) {
	const [x1, y1, x2, y2, x3, y3, shade] = rabbitTriangles[index]
	const tip: Vector = [x2, y2, side * 85]
	const base: Vector[] = [[x1, y1, side * 22], [x3, y3, side * 62], [(x1 + x3) / 2 + 12, y1, side * 4]]
	base.forEach((corner, at) => add([corner, tip, base[(at + 1) % 3]], shade - at * .12, index, side))
}
for (const [[x1, y1], [x2, y2]] of seams) {
	const [a, b] = [widths[`${x1},${y1}`], widths[`${x2},${y2}`]]
	add([[x1, y1, a], [x2, y2, b], [x2, y2, -b], [x1, y1, -a]], .8, -1, -1)
}

export type Gesture = {
	// 1 lowers the head to the ground.
	nod: number
	// 1 stretches the legs out as in a leap, -1 gathers them under the body.
	stretch: number
	// Positive lays the ears back.
	ears: number
	// Height of the body: below 1 it is squashed.
	squash: number
	// 1 takes the paper apart. Seen exactly from the front, loose pieces still form the rabbit.
	loose: number
	// The size of the wizard hat, 0 for none.
	hat: number
	// 1 is wide open, 0 has none: the logo has no eyes, the living rabbit does.
	eyes: number
	color: Color
	bandaged: boolean
}

export const rabbitMiddle = 350
const neck = { x: 410, y: 450 }

const lean = (x: number, y: number, gesture: Gesture, share = 1) => swing(x, y, neck.x, neck.y, -gesture.nod * .95 * share)

function bend ([x, y, z]: Vector, gesture: Gesture): Vector {
	if (y < 200) [x, y] = swing(x, y, 340, 350, gesture.ears)
	if (y > 690 && x < 540) [x, y] = swing(x, y, 370, 560, gesture.stretch * (y - 600) / 200 * .75)
	else if (y > 790) [x, y] = swing(x, y, 620, 620, -gesture.stretch * .85)
	if (x < 385 && y < 460) [x, y] = lean(x, y, gesture, x === 350 ? .3 : 1)
	return [x, y, z]
}

// The eyes lie on the two large triangles of the head, a little above the paper.
const eyes = [1, -1].flatMap(side => {
	const at = (x: number, y: number, raised: number): Vector =>
		[x, y, side * (widths['200,450'] + .453 * (x - 200) + .113 * (y - 450) + raised)]
	const shape = (radius: number, x: number, y: number, raised: number) =>
		[[-1, 0], [-.4, -1], [.5, -.9], [1, 0], [.4, 1], [-.5, .9]].map(([across, down]) => at(x + across * radius, y + down * radius, raised))
	return [
		{ points: shape(17, 287, 408, 7), color: [18, 19, 18] as Color },
		{ points: shape(5, 281, 401, 12), color: [255, 255, 255] as Color },
	]
})

const hat = (() => {
	const ring = (radius: number, y: number, sides = 7) => Array.from({ length: sides }, (_, index): Vector => {
		const angle = index / sides * Math.PI * 2
		return [352 + Math.cos(angle) * radius, y, Math.sin(angle) * radius]
	})
	const brim = ring(150, 352)
	const base = ring(92, 338)
	const top: Vector = [392, 40, 0]
	return [
		{ points: brim, color: shaded(violet, .7) },
		...base.map((corner, index): Face => ({ points: [corner, base[(index + 1) % base.length], top], color: index % 3 ? violet : gold })),
	]
})()

export function rabbit (gesture: Gesture): Face[] {
	// Squashing keeps the volume: lower means wider.
	const spread = 1 / Math.sqrt(gesture.squash)
	const stand = ([x, y, z]: Vector): Vector => [
		(x - rabbitFeet.x) * spread, (y - rabbitFeet.y) * gesture.squash, z * spread,
	]
	const faces = parts.map(({ points, shade, index, distance }): Face => {
		const along = 1 + (distance - 1) * gesture.loose
		const wrapped = gesture.bandaged && (index === 5 || index === 6)
		return {
			color: shaded(wrapped ? teal : gesture.color, wrapped ? 1.2 : shade),
			points: points.map(point => {
				const [x, y, z] = stand(bend(point, gesture))
				// Along the line of sight, which starts at the viewer in front of the rabbit's middle.
				return [x * along, (y + rabbitMiddle) * along - rabbitMiddle, viewer + (z - viewer) * along]
			}),
		}
	})
	if (gesture.eyes > .01) {
		for (const { points, color } of eyes) {
			faces.push({ color, points: points.map(([x, y, z]) => stand(bend([x, 408 + (y - 408) * gesture.eyes, z], gesture))) })
		}
	}
	if (gesture.hat > .01) {
		for (const { points, color } of hat) {
			faces.push({
				color,
				points: points.map(([x, y, z]) => {
					const [leanX, leanY] = lean(352 + (x - 352) * gesture.hat, 350 + (y - 350) * gesture.hat, gesture)
					return stand([leanX, leanY, z * gesture.hat])
				}),
			})
		}
	}
	return faces
}

export const carrotMiddle = 240
// Heights above the ground and radii of the carrot, from the top down. Each bite takes one level.
const rings = [[480, 62], [455, 98], [325, 82], [175, 52], [-10, 2]] as const
const sides = 7

export function carrot (bites: number): Face[] {
	const ring = ([height, radius]: readonly [number, number], turn: number) => Array.from({ length: sides }, (_, index): Vector => {
		const angle = (index + turn / 2) / sides * Math.PI * 2
		return [Math.cos(angle) * radius, -height, Math.sin(angle) * radius]
	})
	const first = bites ? bites + 1 : 0
	const levels = rings.slice(first).map((level, index) => ring(level, first + index))
	const faces: Face[] = [{ points: levels[0], color: bites ? [255, 190, 110] : orange }]
	for (let level = 0; level + 1 < levels.length; level++) {
		for (let index = 0; index < sides; index++) {
			const next = (index + 1) % sides
			const [a, b] = [levels[level][index], levels[level][next]]
			const [c, d] = [levels[level + 1][index], levels[level + 1][next]]
			faces.push({ points: [a, b, c], color: shaded(orange, index % 2 ? 1 : .88) })
			faces.push({ points: [b, d, c], color: shaded(orange, index % 2 ? .8 : .95) })
		}
	}
	if (!bites) {
		for (let index = 0; index < 6; index++) {
			const angle = index / 6 * Math.PI * 2
			const [x, z] = [Math.cos(angle), Math.sin(angle)]
			const reach = index % 2 ? 105 : 60
			const height = index % 2 ? 610 : 680
			for (const turn of [-1, 1]) {
				faces.push({
					color: shaded(green, turn < 0 ? 1 : .72),
					points: [[0, -470, 0], [x * reach, -height, z * reach], [x * 42 - z * 26 * turn, -548, z * 42 + x * 26 * turn]],
				})
			}
		}
	}
	return faces
}

// Turns a flat outline into a slab, drawn around its own middle.
function slab (outline: readonly (readonly [number, number])[], depth: number, color: Color): Face[] {
	const at = (z: number) => outline.map(([x, y]): Vector => [x, y, z])
	const [front, back] = [at(depth), at(-depth)]
	return [
		{ points: front, color },
		{ points: back, color },
		...front.map((corner, index): Face => {
			const next = (index + 1) % front.length
			return { points: [corner, front[next], back[next], back[index]], color: shaded(color, .75) }
		}),
	]
}

export const cross = slab([
	[-34, -100], [34, -100], [34, -34], [100, -34], [100, 34], [34, 34],
	[34, 100], [-34, 100], [-34, 34], [-100, 34], [-100, -34], [-34, -34],
], 26, teal)

export const heart = ([1, -1] as const).flatMap(side => {
	const outline: Vector[] = [
		[0, -45, 0], [35, -92, 0], [82, -88, 0], [108, -42, 0], [88, 12, 0], [0, 100, 0],
		[-88, 12, 0], [-108, -42, 0], [-82, -88, 0], [-35, -92, 0],
	]
	return outline.map((corner, index): Face => ({
		points: [corner, outline[(index + 1) % outline.length], [0, -8, side * 55]], color: pink,
	}))
})

// A playing card around its own middle. The front, with its W, faces the viewer.
const line = (x1: number, y1: number, x2: number, y2: number, z: number, color: Color): Face => ({
	color, points: [[x1 - 9, y1, z], [x1 + 9, y1, z], [x2 + 9, y2, z], [x2 - 9, y2, z]],
})
const rectangle = (x: number, y: number, z: number, color: Color): Face => ({
	color, points: [[-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]],
})
const diamond = (x: number, y: number, z: number, color: Color): Face => ({
	color, points: [[0, -y, z], [x, 0, z], [0, y, z], [-x, 0, z]],
})
export const card: Face[] = [
	rectangle(100, 146, 2, gold), rectangle(90, 136, 5, paper),
	line(-56, -44, -28, 46, 9, violet), line(-28, 46, 0, -22, 9, violet),
	line(0, -22, 28, 46, 9, violet), line(28, 46, 56, -44, 9, violet),
	rectangle(100, 146, -2, gold), rectangle(90, 136, -5, [36, 92, 74]),
	diamond(52, 84, -9, gold), diamond(38, 62, -13, [36, 92, 74]),
]

// One scrap of paper for bursts: crumbs, dust and sparks.
export const scrap = (color: Color): Face[] => [{ points: [[-50, 40, 0], [50, 40, 0], [0, -55, 0]], color }]


// The full stop of the name as a ball: an icosahedron with a radius of 50.
export const ball: Face[] = (() => {
	const long = 50 * .8507
	const short = 50 * .5257
	const corners: Vector[] = [-1, 1].flatMap(a => [-1, 1].flatMap((b): Vector[] => [
		[0, a * short, b * long], [a * short, b * long, 0], [b * long, 0, a * short],
	]))
	const near = (a: Vector, b: Vector) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 2 * short + 1
	const faces: Face[] = []
	corners.forEach((a, i) => corners.forEach((b, j) => corners.forEach((c, k) => {
		if (i < j && j < k && near(a, b) && near(b, c) && near(a, c)) {
			faces.push({ points: [a, b, c], color: faces.length % 5 ? [205, 206, 196] : teal })
		}
	})))
	return faces
})()

function box (x: number, y: number, z: number, width: number, height: number, depth: number, color: Color): Face[] {
	const [w, h, d] = [width / 2, height / 2, depth / 2]
	const at = (a: number, b: number, c: number): Vector => [x + a * w, y + b * h, z + c * d]
	return [
		{ points: [at(-1, -1, 1), at(1, -1, 1), at(1, 1, 1), at(-1, 1, 1)], color },
		{ points: [at(-1, -1, -1), at(1, -1, -1), at(1, 1, -1), at(-1, 1, -1)], color },
		{ points: [at(-1, -1, -1), at(-1, -1, 1), at(-1, 1, 1), at(-1, 1, -1)], color: shaded(color, .85) },
		{ points: [at(1, -1, -1), at(1, -1, 1), at(1, 1, 1), at(1, 1, -1)], color: shaded(color, .85) },
		{ points: [at(-1, -1, -1), at(1, -1, -1), at(1, -1, 1), at(-1, -1, 1)], color },
		{ points: [at(-1, 1, -1), at(1, 1, -1), at(1, 1, 1), at(-1, 1, 1)], color: shaded(color, .6) },
	]
}

const tin: Color = [176, 184, 196]
const screen: Color = [24, 32, 40]
// A rabbit made of boxes. Height folds it up like a pop-up card, glow is the colour of its face.
export function robot (height: number, glow: Color, talking: boolean): Face[] {
	const mouth = talking ? 34 : 12
	return [
		...box(-70, -30, 0, 80, 60, 110, tin), ...box(70, -30, 0, 80, 60, 110, tin),
		...box(0, -170, 0, 240, 210, 170, tin), ...box(0, -165, 88, 110, 80, 6, glow),
		...box(0, -300, 0, 70, 40, 70, shaded(tin, .6)),
		...box(0, -410, 0, 290, 180, 190, tin), ...box(0, -410, 98, 240, 130, 6, screen),
		...box(-55, -425, 106, 40, 46, 6, glow), ...box(55, -425, 106, 40, 46, 6, glow), ...box(0, -372, 106, 90, mouth, 6, glow),
		...box(-80, -590, 0, 52, 180, 40, tin), ...box(80, -590, 0, 52, 180, 40, tin),
		...box(-80, -590, 22, 24, 130, 6, pink), ...box(80, -590, 22, 24, 130, 6, pink),
	].map(face => ({ ...face, points: face.points.map(([x, y, z]): Vector => [x, y * height, z]) }))
}
