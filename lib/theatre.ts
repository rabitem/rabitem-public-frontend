import {
	ball as ballModel, card, carrot, carrotMiddle, cross, dust, gold, heart, paper, rabbit, rabbitMiddle, robot, scrap, teal,
	type Gesture,
} from './models'
import { paint, paintGround, type Color, type Pose } from './stage'

// Everything the rabbit's story (lib/story.ts) plays with: the places on the page, the cast and
// props, the moves they know, and one loop that paints them on a canvas behind the page. All
// positions are in pixels, x from the window's left edge and y from the top of the page.

export type Point = { x: number, y: number }

// Turned a little towards the viewer, facing left or right.
export const left = .5
export const right = Math.PI - .5
// The camera looks down on the page's lines from slightly above.
export const above = .2
// The tilt of a rabbit that lies on its side.
export const lying = Math.PI / 2

export const daylight: Color = [214, 220, 205]

export const mix = (from: number, to: number, t: number) => from + (to - from) * t
export const smooth = (t: number) => t * t * t * (t * (6 * t - 15) + 10)
export const arrive = (t: number) => 1 - (1 - t) ** 3
export const wave = (t: number) => Math.sin(Math.PI * t)

export type Actor = Gesture & Point & {
	// The line below the feet, where the light and the shadow fall.
	ground: number
	size: number
	yaw: number
	flip: number
	tip: number
	tilt: number
	light: number
	// Stars circle a dizzy head.
	dizzy: boolean
}

const actor = (color: Color): Actor => ({
	x: 0, y: 0, ground: 0, size: 0, yaw: left, flip: 0, tip: 0, tilt: above, light: 0, dizzy: false,
	nod: 0, stretch: 0, ears: 0, squash: 1, loose: 0, hat: 0, eyes: 0, color, bandaged: false,
})

type Prop = Point & { size: number, yaw: number, flip: number }
const prop = (): Prop => ({ x: 0, y: 0, size: 0, yaw: 0, flip: 0 })

type Scrap = Point & { velocity: Point, ground: number, size: number, turn: number, spin: number, age: number, life: number, color: Color }

export type Theatre = ReturnType<typeof openTheatre>

export function openTheatre (layer: HTMLElement, shell: HTMLElement, touring: boolean) {
	const canvas = layer.querySelector('canvas')!
	const context = canvas.getContext('2d')!
	const say = layer.querySelector<HTMLElement>('.journey-say')!
	const mask = document.createElement('canvas')
	const find = (selector: string) => shell.querySelector<HTMLElement>(selector)!
	const letters = [...shell.querySelectorAll<HTMLElement>('.letter')]
	const fullStop = find('.full-stop')

	const hero = actor(paper)
	const friend = actor([150, 152, 145])
	const food = { ...prop(), ground: 0, bites: 0 }
	const ball = { ...prop(), ground: 0 }
	const machine = { ...prop(), height: 0, glow: teal, talking: false }
	const plaster = prop()
	const love = prop()
	const cards = [prop(), prop(), prop()]
	let scraps: Scrap[] = []
	const speech: { text: string, by: Actor | typeof machine, top: number } = { text: '', by: hero, top: 0 }

	// The second light takes the colour of the station the rabbit is at.
	const light = { mood: daylight }
	let tint = daylight

	// The pointer's place in the window, from -1 to 1 on each axis.
	const pointer: Point = { x: 0, y: 0 }
	const steer: Point = { x: 0, y: 0 }
	function follow (event: PointerEvent) {
		pointer.x = event.clientX / innerWidth * 2 - 1
		pointer.y = event.clientY / innerHeight * 2 - 1
	}
	addEventListener('pointermove', follow, { passive: true })

	// Time. One loop moves every running tween and paints the frame; closing the theatre leaves the
	// story waiting for good.
	const tweens = new Set<{ start: number, ms: number, draw: (t: number) => void, done: () => void }>()
	let clock = 0

	function tween (ms: number, draw: (t: number) => void) {
		return new Promise<void>(done => tweens.add({ start: clock, ms, draw, done }))
	}

	const wait = (ms: number) => tween(ms, () => {})

	// Places.
	const pageTop = () => shell.getBoundingClientRect().top
	const boxOf = (box: DOMRect) => {
		const top = pageTop()
		return { left: box.left, right: box.right, width: box.width, top: box.top - top, bottom: box.bottom - top }
	}
	const box = (element: Element) => boxOf(element.getBoundingClientRect())
	const words = (element: Element) => {
		const range = document.createRange()
		range.selectNodeContents(element)
		return range
	}

	// The ink of a letter, without the empty space of its line.
	function ink (letter: HTMLElement) {
		const style = getComputedStyle(letter)
		context.save()
		context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
		const size = context.measureText(letter.textContent!)
		context.restore()
		const { left, right, top } = box(letter)
		const base = top + size.fontBoundingBoxAscent
		return { element: letter, left, right, x: (left + right) / 2, top: base - size.actualBoundingBoxAscent, base: base + size.actualBoundingBoxDescent }
	}

	function measure () {
		const shellBox = box(shell)
		const width = document.documentElement.clientWidth
		// The free stretch of a row: from the end of its description to its arrow.
		const row = (name: string) => {
			const link = find(`.project-link[data-rabbit-mood='${name}']`)
			const arrow = link.querySelector(':scope > svg')!
			return {
				line: box(link).bottom,
				start: boxOf(words(link.querySelector('.project-description')!).getBoundingClientRect()).right + 20,
				end: box(arrow).left - 12,
				arrow,
			}
		}
		// Where a group of a given width starts: centred in the free stretch, never on the text.
		const groupStart = (stretch: ReturnType<typeof row>, group: number) =>
			Math.max(stretch.start, stretch.start + (stretch.end - stretch.start - group) / 2)

		const ground = box(find('.scene-ground')).top
		const text = box(find('.intro-copy'))

		// In the hero the rabbit is large: to the right of the text if it fits there, else in the
		// strip below the text.
		const stageX = Math.max(shellBox.right - 190, shellBox.left + shellBox.width / 2 + 34)
		const beside = stageX - 330 > text.right
		const top = beside ? box(find('.intro')).top : text.bottom
		const feet = ground - (beside ? 66 : 22)
		const large = Math.min(340, feet - top)
		const standing = large * .8

		// The name: the rabbit walks on the last word's letters that stand clear of the first word.
		const inks = letters.map(ink)
		const first = shell.querySelector('.word')!.children.length
		const nameSize = parseFloat(getComputedStyle(fullStop).fontSize) * .66
		const wall = inks[first - 1]
		const perches = inks.slice(first).filter(one => one.x - nameSize * .42 > wall.right).reverse()
		const dot = ink(fullStop)
		const dotSize = Math.max(8, dot.base - dot.top)

		// The line above the article, with the free space beside its heading.
		const post = box(find('.post-link'))
		const free = post.top - Math.max(...[...shell.querySelectorAll('.project-link')].map(one => box(one).bottom))

		// On the rows the rabbit is small, and on narrow pages both friends meet above the article.
		const small = touring ? Math.min(104, Math.max(76, width * .072)) : free * .78
		const friendly = small * .8
		const gap = 14
		const ballSize = small * .28
		const writing = { size: Math.min(small, free * .9), y: post.top }
		const medic = row('medic')
		const wizard = row('wizard')
		const patient = touring
			? groupStart(medic, ballSize + friendly + gap + small + gap) + ballSize + gap + friendly / 2
			: shellBox.left + 118
		const patientY = touring ? medic.line : writing.y
		const cardsWidth = 92
		const opponent = groupStart(wizard, friendly + gap + cardsWidth + gap + small) + friendly / 2
		const table = opponent + friendly / 2 + gap + cardsWidth / 2
		const inventor = shellBox.right - writing.size * (touring ? 1.6 : .55)

		// The free middle of the footer.
		const footer = box(find('.site-footer'))
		const pitchLeft = boxOf(words(find('.site-footer > span')).getBoundingClientRect()).right + 16
		const pitchRight = box(find('.site-footer nav')).left - 16
		const pitch = touring && pitchRight - pitchLeft > small * 4
			? { keeper: pitchLeft + small * .8, ball: (pitchLeft + pitchRight) / 2, y: footer.bottom - 10, size: Math.min(small, 84) }
			: { keeper: inventor - writing.size * 2.9, ball: inventor - writing.size * 1.5, y: writing.y, size: writing.size }

		return {
			width,
			height: shellBox.bottom,
			shellLeft: shellBox.left,
			shellRight: shellBox.right,
			stage: { x: stageX, y: feet },
			ground: { x: stageX, y: ground },
			carrot: { x: stageX - standing * .62, y: ground },
			textRight: text.right,
			beside, top, large, standing, small, friendly,
			name: { size: nameSize, wall, perches, dot, dotSize, inks },
			ballSize,
			patient: { x: patient, y: patientY },
			medic: { x: patient + friendly / 2 + gap + small / 2, y: patientY },
			opponent: { x: opponent, y: wizard.line },
			table: { x: table, y: wizard.line },
			player: { x: table + cardsWidth / 2 + gap + small / 2, y: wizard.line },
			arrows: { medic: medic.arrow, wizard: wizard.arrow },
			writing: {
				...writing,
				robot: { x: inventor, y: writing.y },
				hero: { x: inventor - writing.size * 1.5, y: writing.y },
				friend: { x: inventor - writing.size * 2.7, y: writing.y },
			},
			pitch,
		}
	}
	const places = { now: measure() }

	function resize () {
		const at = places.now = measure()
		const density = Math.min(2, devicePixelRatio, Math.sqrt(8e6 / (at.width * at.height)))
		layer.style.left = `${-at.shellLeft}px`
		layer.style.width = `${at.width}px`
		layer.style.height = `${at.height}px`
		for (const one of [canvas, mask]) {
			one.width = at.width * density
			one.height = at.height * density
		}
		context.setTransform(density, 0, 0, density, 0, 0)

		// The page's text and pictures as soft shapes. They are cut out of every frame, so whatever
		// happens behind them, they stay readable.
		const shapes = [
			...[...shell.querySelectorAll(
				'.wordmark, .location, .intro .eyebrow, .about, .social-links a, .projects h2, .writing h2, .project-name, .project-description, .site-footer > span, .site-footer a',
			)].flatMap(element => [...words(element).getClientRects()].map(boxOf)),
			...[...shell.querySelectorAll('.project-link > svg, .post-link > svg, .wizard-card-hand, .rettungshelden-mark')].map(box),
			...at.name.inks.map(one => ({ left: one.left, right: one.right, top: one.top + 8, bottom: one.base })),
		]
		const cut = mask.getContext('2d')!
		// Only the blurred shadows land on the mask: the shapes themselves are drawn far outside.
		const away = 20000
		cut.shadowColor = '#000'
		cut.shadowBlur = 6 * density
		cut.shadowOffsetX = away
		for (const { left, right, top, bottom } of shapes) {
			cut.fillRect((left - 5) * density - away, (top - 5) * density, (right - left + 10) * density, (bottom - top + 10) * density)
		}
		// Resizing empties the canvas; paint at once, so it never flickers.
		draw(clock / 1000, 0)
	}

	// Whether a spot is on the screen right now. The story skips stations nobody would see.
	function visible (point: Point, size: number) {
		const y = pageTop() + point.y
		return y <= innerHeight + 8 && y - size >= 0
	}

	// Painting.
	const poseOf = (one: Actor): Pose => ({
		x: one.x, y: one.y, unit: one.size / 730, middle: rabbitMiddle,
		yaw: one.yaw, flip: one.flip, tip: one.tip, tilt: one.tilt, light: one.light, tint,
	})
	const propPose = (one: Prop, height: number, middle = 0): Pose => ({
		x: one.x, y: one.y, unit: one.size / height, middle, yaw: one.yaw, flip: one.flip, tilt: above, light: 1, tint,
	})

	function draw (seconds: number, elapsed: number) {
		const at = places.now
		steer.x += (pointer.x - steer.x) * .06
		steer.y += (pointer.y - steer.y) * .06
		tint = [0, 1, 2].map(index => mix(tint[index], light.mood[index], .05)) as unknown as Color

		// Hovering or focusing a link with a mood dresses the rabbit up.
		const wish = shell.querySelector<HTMLElement>('[data-rabbit-mood]:is(:hover, :focus-visible)')?.dataset.rabbitMood
		const dressed = hero.loose === 0 && hero.light === 1 ? wish : undefined
		layer.dataset.accessory = dressed ?? ''

		context.clearRect(0, 0, at.width, at.height)
		const cast = [friend, hero].filter(one => one.light > 0).map(one => {
			// Breathing, a twitch of the ears now and then, blinking, and a glance at the pointer.
			const calm = 1 - one.loose
			const phase = one === hero ? 0 : 1.7
			const twitch = Math.max(0, Math.sin(seconds * 1.7 + phase)) ** 14 * Math.sin(seconds * 26) * .16
			const faces = rabbit({
				...one,
				squash: one.squash * (1 + Math.sin(seconds * 2.6 + phase) * .014 * calm),
				ears: one.ears + twitch * calm,
				eyes: one.eyes * (Math.sin(seconds * 1.9 + phase * 2) > .985 ? .12 : 1),
				hat: one === hero && dressed === 'wizard' ? 1 : one.hat,
			})
			const pose = poseOf(one)
			if (one === hero) {
				// Loose paper drifts and turns with the pointer; the finished rabbit only looks around.
				const apart = one.loose * Math.min(1, Math.abs(one.yaw) * 1.4)
				pose.yaw += apart * (steer.x * .45 + Math.sin(seconds * .7) * .06) + (one.tilt === above ? steer.x * .22 : 0)
				pose.tilt += apart * steer.y * .25
			}
			return { one, pose, faces }
		})
		const props: { faces: ReturnType<typeof robot>, pose: Pose, ground: number, radius: number }[] = []
		if (food.size > 0) props.push({ faces: carrot(food.bites), pose: propPose(food, 730, carrotMiddle), ground: food.ground, radius: 330 })
		if (machine.height > 0 && machine.size > 0) {
			props.push({ faces: robot(machine.height, machine.glow, machine.talking && seconds % .24 < .12), pose: propPose(machine, 700, 350), ground: machine.y, radius: 560 })
		}

		for (const { one, pose, faces } of cast) if (one.loose < .02 && one.tilt === above) paintGround(context, faces, pose, one.ground, one.size > 120 ? 760 : 620)
		for (const { faces, pose, ground, radius } of props) paintGround(context, faces, pose, ground, radius)
		for (const { faces, pose } of props) paint(context, faces, pose)
		if (ball.size > 0) paint(context, ballModel, { ...propPose(ball, 100), y: ball.y - ball.size / 2 })
		for (const { faces, pose } of cast) paint(context, faces, pose)
		for (const one of [...cards].sort((a, b) => a.size - b.size)) if (one.size > 1) paint(context, card, propPose(one, 292))
		if (plaster.size > 1) paint(context, cross, propPose(plaster, 200))
		if (love.size > 1) paint(context, heart, propPose(love, 200))
		if (dressed === 'medic') {
			paint(context, cross, propPose({
				x: hero.x, y: hero.y - hero.size * 1.2, size: Math.max(26, hero.size * .28), yaw: seconds * 2, flip: 0,
			}, 200))
		}
		for (const { one } of cast) {
			if (!one.dizzy) continue
			const down = Math.sin(one.tip)
			for (let star = 0; star < 4; star++) {
				const angle = seconds * 5 + star * Math.PI / 2
				paint(context, scrap(gold), {
					x: one.x + Math.cos(angle) * one.size * .3 - Math.cos(one.yaw) * one.size * .22,
					y: one.y - one.size * mix(1.05, .55, down) + Math.sin(angle) * one.size * .07,
					unit: one.size * .0011, middle: 0, yaw: angle * 1.5, flip: angle, tilt: above, light: 1, tint,
				})
			}
		}

		scraps = scraps.filter(one => one.age < one.life)
		for (const one of scraps) {
			one.age += elapsed
			one.velocity.y += 900 * elapsed
			one.x += one.velocity.x * elapsed
			one.y += one.velocity.y * elapsed
			one.turn += one.spin * elapsed
			if (one.y > one.ground && one.velocity.y > 0) {
				one.y = one.ground
				one.velocity = { x: one.velocity.x * .5, y: one.velocity.y * -.35 }
				one.spin *= .5
			}
			paint(context, scrap(one.color), {
				x: one.x, y: one.y, unit: one.size / 100, middle: 0, yaw: one.turn, flip: one.turn * .7,
				tilt: above, light: Math.min(1, (1 - one.age / one.life) * 2.5), tint,
			})
		}

		context.save()
		context.setTransform(1, 0, 0, 1, 0, 0)
		context.globalCompositeOperation = 'destination-out'
		context.globalAlpha = .88
		context.drawImage(mask, 0, 0)
		context.restore()

		const line = speech.text || (dressed === 'hello' ? 'hi!' : '')
		if (line) say.textContent = line
		say.classList.toggle('is-on', line !== '')
		if (!say.classList.contains('is-on')) return
		// The words travel with whoever says them, but stay inside the window and don't fly up into
		// the text above.
		const { x, y, size } = overhead(speech.text ? speech.by : hero)
		say.style.fontSize = `${size}px`
		const half = say.offsetWidth / 2 + 8
		say.style.transform = `translate(${Math.min(at.width - half, Math.max(half, x))}px, ${speech.text ? Math.max(speech.top, y) : y}px) translate(-50%, -100%)`
	}

	// Where the words of a rabbit or the robot go: above the head.
	function overhead (one: Actor | typeof machine) {
		if ('height' in one) return { x: one.x, y: one.y - one.size * 1.02, size: 13 }
		const facing = Math.cos(one.yaw) < 0 ? 1 : -1
		const up = Math.cos(one.tip)
		return {
			x: one.x + facing * one.size * .25 * up,
			y: one.y - one.size * mix(.62, one.hat > .5 ? 1.14 : 1.02, up),
			size: Math.min(20, Math.max(13, one.size * .075)),
		}
	}

	let last = 0
	let frame = requestAnimationFrame(function tick (now) {
		// After a pause, such as a background tab, carry on where the story stopped.
		const elapsed = Math.min(50, now - (last || now))
		last = now
		clock += elapsed
		for (const one of [...tweens]) {
			const t = Math.min(1, (clock - one.start) / one.ms)
			one.draw(t)
			if (t === 1) {
				tweens.delete(one)
				one.done()
			}
		}
		draw(clock / 1000, elapsed / 1000)
		frame = requestAnimationFrame(tick)
	})

	// Moves.
	function burst (from: Point, ground: number, colors: Color[], count: number, speed: number, size: number) {
		for (let index = 0; index < count; index++) {
			const angle = Math.PI * (1 + Math.random())
			const force = speed * (.4 + Math.random() * .8)
			scraps.push({
				x: from.x, y: from.y, ground, velocity: { x: Math.cos(angle) * force, y: Math.sin(angle) * force },
				size: size * (.6 + Math.random() * .8), turn: Math.random() * 6, spin: (Math.random() - .5) * 18,
				age: 0, life: .7 + Math.random() * .7, color: colors[index % colors.length],
			})
		}
	}

	// Paper dust to both sides of the feet.
	function thump (one: Actor, count: number) {
		for (const side of [-1, 1]) burst({ x: one.x + side * one.size * .3, y: one.ground - 2 }, one.ground, [dust], count, 60 + one.size, one.size * .04 + 1.5)
	}

	function land (one: Actor) {
		return tween(260, t => { one.squash = 1 - .26 * wave(Math.min(1, t * 1.6)) + .06 * wave(Math.max(0, t * 2 - 1)) })
	}

	function turnTo (one: Actor, yaw: number, ms = 200) {
		const from = one.yaw
		return tween(ms, t => { one.yaw = mix(from, yaw, smooth(t)) })
	}

	// One leap: crouch, fly along an arc, land. It may change size on the way and turn somersaults.
	async function leap (one: Actor, to: Point, arc: number, options: { ms?: number, size?: number, flips?: number, yaw?: number } = {}) {
		await tween(options.flips ? 220 : 80, t => { one.squash = 1 - .28 * smooth(t); one.nod = .25 * smooth(t) })
		const from = { x: one.x, y: one.y, size: one.size, yaw: one.yaw }
		const facing = Math.cos(one.yaw) < 0 ? 1 : -1
		const { size = one.size, flips = 0, yaw = one.yaw } = options
		await tween(options.ms ?? 330, t => {
			one.x = mix(from.x, to.x, t)
			one.y = mix(from.y, to.y, t) - 4 * arc * t * (1 - t)
			one.ground = t < .5 ? from.y : to.y
			one.size = mix(from.size, size, smooth(t))
			one.yaw = mix(from.yaw, yaw, smooth(t))
			one.flip = facing * flips * Math.PI * 2 * smooth(t)
			one.squash = 1 + .1 * wave(t)
			one.stretch = Math.cos(Math.PI * t) * wave(Math.min(1, t * 2 + .2)) * .9 - (flips ? wave(t) * .5 : 0)
			one.ears = .55 * wave(t)
			one.nod = .25 * (1 - t)
		})
		one.flip = one.stretch = one.ears = one.nod = 0
		thump(one, flips ? 7 : 2)
	}

	// A plain hop to a place, turning towards it first.
	async function hop (one: Actor, to: Point, size = one.size) {
		const yaw = to.x < one.x ? left : right
		if (Math.abs(one.yaw - yaw) > .1) await turnTo(one, yaw)
		const far = Math.hypot(to.x - one.x, to.y - one.y)
		await leap(one, to, 30 + far * .16, { ms: 260 + far * 1.2, size })
		await land(one)
	}

	async function tumble (one: Actor, down: boolean) {
		const from = one.tip
		await tween(down ? 380 : 420, t => {
			one.tip = mix(from, down ? lying : 0, down ? t * t : smooth(t))
			one.eyes = down ? mix(1, .12, t) : mix(.12, 1, t)
		})
		if (down) thump(one, 5)
	}

	// The ball flies along an arc; roll keeps it on the ground.
	async function toss (to: Point, arc: number, ms: number, size = ball.size) {
		const from = { x: ball.x, y: ball.y, size: ball.size, flip: ball.flip }
		await tween(ms, t => {
			ball.x = mix(from.x, to.x, t)
			ball.y = mix(from.y, to.y, t) - 4 * arc * t * (1 - t)
			ball.size = mix(from.size, size, t)
			ball.flip = from.flip + (to.x - from.x) / 22 * t + 2 * t
		})
	}

	async function speak (one: Actor | typeof machine, text: string, ms: number) {
		Object.assign(speech, { by: one, text, top: overhead(one).y - 4 })
		await wait(ms)
		if (speech.text === text) speech.text = ''
	}

	// Plays with the real page: a letter gives way under a weight, anything else shakes.
	function sink (letter: Element, depth = 8) {
		letter.animate([{ top: '0' }, { top: `${depth}px`, offset: .25 }, { top: `${-depth * .5}px`, offset: .6 }, { top: '0' }], { duration: 420, easing: 'ease-out' })
	}
	function shake (element: Element, strength = 1) {
		element.animate([
			{ rotate: '0deg', scale: '1' }, { rotate: `${-9 * strength}deg`, scale: `${1 + .15 * strength}`, offset: .2 },
			{ rotate: `${8 * strength}deg`, offset: .45 }, { rotate: `${-4 * strength}deg`, offset: .7 }, { rotate: '0deg', scale: '1' },
		], { duration: 520, easing: 'ease-out' })
	}

	resize()

	return {
		act (name: string) { layer.dataset.act = name },
		get at () { return places.now },
		touring, find, fullStop, light, speech,
		hero, friend, food, ball, machine, plaster, love, cards,
		resize, visible, tween, wait,
		burst, thump, land, turnTo, leap, hop, tumble, toss, speak, sink, shake,
		close () {
			cancelAnimationFrame(frame)
			removeEventListener('pointermove', follow)
			fullStop.style.opacity = ''
			speech.text = ''
			say.classList.remove('is-on')
		},
	}
}
