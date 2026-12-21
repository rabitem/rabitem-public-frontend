// A tiny 3D engine for paper models: it turns flat faces in space, lights them, sorts them from
// back to front and paints them on a 2D canvas. Lengths are in logo units, x to the right, y down
// and z towards the viewer. A model stands on the ground at y = 0.

export type Vector = readonly [x: number, y: number, z: number]
export type Color = readonly [red: number, green: number, blue: number]
export type Face = { points: readonly Vector[], color: Color }

export type Pose = {
	// Where the model stands on the page, in pixels, and how many pixels one unit takes.
	x: number
	y: number
	unit: number
	// Half the model's height: it turns about its middle.
	middle: number
	// Turns in radians: around the vertical axis, head over heels, onto its side, and the camera's
	// angle from above.
	yaw: number
	flip?: number
	tip?: number
	tilt: number
	// 0 is invisible against the page, 1 is fully lit.
	light: number
	// The colour of the second light, which comes from the side.
	tint: Color
}

// How far the viewer stands from every model.
export const viewer = 1400

const page: Color = [16, 17, 16]
const lamp = unit([-.45, -.7, .75])
const sideLamp = unit([.85, .15, .1])
// Where shadows fall per unit of height: to the right and away from the viewer.
const shadowX = .45
const shadowZ = -.5

function unit ([x, y, z]: Vector): Vector {
	const length = Math.hypot(x, y, z) || 1
	return [x / length, y / length, z / length]
}

function normal (points: readonly Vector[]) {
	let [x, y, z] = [0, 0, 0]
	points.forEach((a, index) => {
		const b = points[(index + 1) % points.length]
		x += (a[1] - b[1]) * (a[2] + b[2])
		y += (a[2] - b[2]) * (a[0] + b[0])
		z += (a[0] - b[0]) * (a[1] + b[1])
	})
	return unit([x, y, z])
}

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

// Turns the x and y of a point around a centre; used in the plane of the logo.
export function swing (x: number, y: number, centerX: number, centerY: number, angle: number) {
	const [sin, cos] = [Math.sin(angle), Math.cos(angle)]
	return [
		centerX + (x - centerX) * cos - (y - centerY) * sin,
		centerY + (x - centerX) * sin + (y - centerY) * cos,
	] as const
}

// Places a model in the world: ground at y = 0, not yet seen through the camera.
function world (points: readonly Vector[], pose: Pose): Vector[] {
	const tip = pose.tip ?? 0
	// Lying on its side, a model rests on its flank instead of its feet.
	const settle = pose.middle * .62 * Math.sin(tip)
	return points.map(([x, y, z]) => {
		const lifted = y + pose.middle
		const tippedY = lifted * Math.cos(tip) - z * Math.sin(tip)
		const tippedZ = lifted * Math.sin(tip) + z * Math.cos(tip)
		const [flippedX, flippedY] = swing(x, tippedY, 0, 0, pose.flip ?? 0)
		return [
			flippedX * Math.cos(pose.yaw) + tippedZ * Math.sin(pose.yaw),
			flippedY - pose.middle + settle,
			tippedZ * Math.cos(pose.yaw) - flippedX * Math.sin(pose.yaw),
		]
	})
}

// Looks at the world from the front and slightly above, with perspective.
function camera (pose: Pose) {
	const [sin, cos] = [Math.sin(pose.tilt), Math.cos(pose.tilt)]
	const look = ([x, y, z]: Vector) => {
		const lifted = y + pose.middle
		const depth = z * cos - lifted * sin
		const scale = viewer / Math.max(200, viewer - depth) * pose.unit
		return { x: x * scale, y: (lifted * cos + z * sin) * scale, depth }
	}
	const ground = look([0, 0, 0]).y
	return (point: Vector) => {
		const seen = look(point)
		return { x: pose.x + seen.x, y: pose.y + seen.y - ground, depth: seen.depth }
	}
}

export function paint (context: CanvasRenderingContext2D, faces: readonly Face[], pose: Pose) {
	const look = camera(pose)
	const [sin, cos] = [Math.sin(pose.tilt), Math.cos(pose.tilt)]
	const seen = faces.map(face => {
		const placed = world(face.points, pose)
		const corners = placed.map(look)
		let facing = normal(placed)
		// Paper is lit on the side that is seen.
		if (facing[2] * cos - facing[1] * sin < 0) facing = [-facing[0], -facing[1], -facing[2]]
		const main = .32 + .68 * Math.max(0, dot(facing, lamp))
		const side = .75 * Math.max(0, dot(facing, sideLamp))
		const color = face.color.map((channel, index) => {
			const lit = Math.min(255, channel * main + pose.tint[index] * side * channel / 255)
			return Math.round(page[index] + (lit - page[index]) * pose.light)
		})
		return { corners, color, depth: corners.reduce((sum, corner) => sum + corner.depth, 0) / corners.length }
	}).sort((a, b) => a.depth - b.depth)

	context.lineJoin = 'round'
	context.lineWidth = Math.max(.6, 5 * pose.unit)
	context.strokeStyle = `rgb(${page.join(' ')})`
	for (const { corners, color } of seen) {
		context.fillStyle = `rgb(${color.join(' ')})`
		context.beginPath()
		for (const corner of corners) context.lineTo(corner.x, corner.y)
		context.closePath()
		context.fill()
		context.stroke()
	}
}

// A pool of light on the ground with the model's shadow in it. The model may be in the air: its
// pose holds the feet, ground is the height of the floor below them.
export function paintGround (context: CanvasRenderingContext2D, faces: readonly Face[], pose: Pose, ground: number, radius: number) {
	const height = Math.max(0, ground - pose.y) / pose.unit
	const near = pose.light * Math.max(0, 1 - height / 1100)
	if (near <= 0) return

	const wide = radius * pose.unit
	const flat = Math.max(.05, Math.sin(pose.tilt)) * 1.1
	context.save()
	context.translate(pose.x, ground)
	context.scale(1, flat)
	const pool = context.createRadialGradient(0, 0, 0, 0, 0, wide)
	pool.addColorStop(0, `rgb(${pose.tint.join(' ')} / ${.34 * near})`)
	pool.addColorStop(.5, `rgb(${pose.tint.join(' ')} / ${.14 * near})`)
	pool.addColorStop(1, `rgb(${pose.tint.join(' ')} / 0)`)
	context.fillStyle = pool
	context.fillRect(-wide, -wide, wide * 2, wide * 2)
	context.restore()

	const look = camera({ ...pose, y: ground })
	context.beginPath()
	for (const face of faces) {
		const corners = world(face.points, pose).map(([x, y, z]) => {
			const above = Math.max(0, height - y)
			return look([x + above * shadowX, 0, z + above * shadowZ])
		})
		// One winding for all faces, so overlapping shadows join instead of cancelling out.
		const area = corners.reduce((sum, a, index) => {
			const b = corners[(index + 1) % corners.length]
			return sum + a.x * b.y - b.x * a.y
		}, 0)
		if (area < 0) corners.reverse()
		corners.forEach((corner, index) => index ? context.lineTo(corner.x, corner.y) : context.moveTo(corner.x, corner.y))
		context.closePath()
	}
	context.fillStyle = `rgb(6 7 6 / ${.75 * near})`
	context.fill()
}
