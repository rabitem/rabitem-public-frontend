import { dust, gold, green, orange, paper, pink, teal, violet } from './models'
import { above, arrive, daylight, left, lying, mix, right, smooth, wave, type Point, type Theatre } from './theatre'

// The rabbit's story, told in a loop. Its running gag is the full stop of the name: the rabbit
// stamps it loose, rides it like a circus ball and loses it, it knocks out a friend further down,
// and a penalty kick puts it back. Stations that are off the screen are skipped, so the show plays
// where the visitor looks.

// Where the view on the loose paper starts turning.
const adrift = 1.3

export async function tell (theatre: Theatre) {
	const {
		act, find, fullStop, light, speech, touring, hero, friend, food, ball, machine, plaster, love, cards,
		visible, tween, wait, burst, thump, land, turnTo, leap, hop, tumble, toss, speak, sink, shake,
	} = theatre

	// Loose triangles become the logo, and the logo turns out to have a body.
	async function lineUp () {
		const { at } = theatre
		act('lineup')
		await tween(4400, t => {
			light.mood = t < .3 ? violet : t < .65 ? teal : daylight
			hero.light = Math.max(hero.light, Math.min(1, t * 5))
			hero.yaw = -adrift * (1 - smooth(t))
			hero.tilt = .3 * (1 - smooth(t))
		})
		await wait(450)
		// Seen from the front, the loose pieces and the whole body look the same.
		hero.loose = 0
		await tween(1500, t => {
			hero.yaw = (Math.PI * 2 + left) * smooth(t)
			hero.tilt = above * smooth(t)
			hero.y = at.stage.y - 10 * wave(t)
			hero.eyes = smooth(Math.max(0, t * 2 - 1))
		})
		hero.yaw = left
		hero.tilt = above
		hero.ground = at.ground.y
		await tween(300, t => {
			hero.y = mix(at.stage.y, at.ground.y, t * t)
			hero.size = mix(at.large, at.standing, t)
			hero.stretch = -.5 * wave(t)
			hero.ears = -.3 * t
		})
		hero.stretch = hero.ears = 0
		thump(hero, 9)
		// The landing shakes the whole name.
		at.name.inks.forEach((one, index) => setTimeout(sink, index * 25, one.element, 5))
		await land(hero)
	}

	async function eat () {
		const { at } = theatre
		act('carrot')
		light.mood = [255, 190, 120]
		Object.assign(food, { ...at.carrot, ground: at.carrot.y, bites: 0, yaw: .4 })
		const fall = at.carrot.y - at.top - at.standing * (at.beside ? .3 : 1)
		await tween(560, t => {
			food.y = at.carrot.y - fall * (1 - t * t)
			food.size = at.standing * Math.min(1, t * 4)
			food.flip = -Math.PI * 2 * (1 - t)
			food.yaw = t * 5
		})
		burst(food, food.ground, [dust, orange], 12, 60 + at.standing, at.standing * .035 + 1.5)
		void tween(700, t => { food.flip = Math.sin(t * 22) * .16 * (1 - t) })
		await tween(380, t => {
			hero.y = at.ground.y - at.standing * .16 * wave(t)
			hero.ears = -.35 * wave(t)
			hero.stretch = -.4 * wave(t)
		})
		void land(hero)
		await speak(hero, '!', 450)

		for (const bite of [1, 2, 3]) {
			const chew = (t: number) => {
				hero.nod = (.35 + bite * .22) * t
				hero.x = at.ground.x - at.standing * .1 * t
				hero.ears = .3 * t
			}
			await tween(190, t => chew(arrive(t)))
			food.bites = bite
			const mouth = { x: food.x + at.standing * .05, y: food.ground - at.standing * (.62 - bite * .17) }
			burst(mouth, food.ground, bite === 1 ? [orange, green, green] : [orange], 10, 90 + at.standing * .7, at.standing * .03 + 1.5)
			if (bite === 3) food.size = 0
			void speak(hero, bite === 3 ? 'NOM!' : 'nom', 430)
			await tween(230, t => chew(1 - smooth(t)))
			for (let bit = 0; bit < 2; bit++) await tween(110, t => { hero.squash = 1 - .05 * wave(t); hero.nod = .1 * wave(t) })
		}

		// It swells, holds it for a moment, and then it can't.
		await tween(900, t => { hero.squash = 1 + .1 * smooth(t) + Math.sin(t * 60) * .012 * t; hero.ears = -.2 * t })
		burst({ x: hero.x - at.standing * .42, y: hero.y - at.standing * .5 }, at.ground.y, [orange, green, dust], 9, 150, at.standing * .025 + 1.5)
		void speak(hero, '*BURP*', 750)
		await tween(260, t => { hero.squash = mix(1.1, .84, arrive(t)); hero.nod = -.35 * wave(t); hero.x = at.ground.x + at.standing * .06 * wave(t); hero.ears = .5 * wave(t) })
		await tween(300, t => { hero.squash = mix(.84, 1, smooth(t)) })
		await wait(250)
		await turnTo(hero, Math.PI / 2, 260)
		await speak(hero, 'excuse me', 800)
		await turnTo(hero, left, 220)
	}

	// Along the letters of the name, into the wall at the end, and onto the full stop.
	async function walkTheName () {
		const { at } = theatre
		const { size, perches, wall, dot, dotSize } = at.name
		act('name')
		light.mood = daylight
		const step = async (letter: typeof dot, arc: number, options = {}) => {
			await leap(hero, { x: letter.x, y: letter.top + 2 }, arc, options)
			sink(letter.element)
			await land(hero)
		}
		if (perches.length) {
			await step(perches[0], 80, { ms: 900, size, flips: 1 })
			for (const letter of perches.slice(1)) await step(letter, size * .45, { ms: 260 })
			await speak(hero, 'la la la', 500)
			// It isn't looking where it's going.
			const from = hero.x
			const reach = Math.max(wall.right + size * .3, from - size)
			await tween(170, t => { hero.x = mix(from, reach, t * t); hero.nod = .2 })
			shake(find('.location'), .6)
			sink(wall.element, 14)
			burst({ x: wall.right, y: hero.y - size * .5 }, hero.y, [gold, paper], 8, 130, 4)
			hero.dizzy = true
			hero.nod = 0
			await tween(300, t => { hero.x = mix(reach, from, arrive(t)); hero.y = perches[perches.length - 1].top + 2 - size * .3 * wave(t); hero.flip = .5 * wave(t) })
			await land(hero)
			void speak(hero, 'ouch', 800)
			await tween(700, t => { hero.flip = Math.sin(t * 18) * .1 * (1 - t) })
			hero.dizzy = false
			await turnTo(hero, right, 260)
			for (const letter of [...perches].reverse().slice(1)) await step(letter, size * .4, { ms: 240 })
		} else {
			await leap(hero, { x: dot.x + size, y: dot.base }, 80, { ms: 900, size, flips: 1 })
			await turnTo(hero, left)
		}

		// What a nice full stop. Would be a shame if somebunny jumped on it.
		await tween(260, t => { hero.nod = .8 * smooth(t) })
		await speak(hero, 'ooh, a button', 850)
		await tween(160, t => { hero.nod = .8 * (1 - t) })
		await leap(hero, { x: dot.x, y: dot.top }, size * 1.1, { ms: 480 })
		fullStop.style.opacity = '0'
		Object.assign(ball, { x: dot.x, y: dot.base, size: dotSize, ground: dot.base, flip: 0, yaw: 0 })
		burst({ x: dot.x, y: dot.base }, dot.base, [dust, paper], 10, 170, 4)
		hero.y = hero.ground = dot.base
		void land(hero)
		void speak(hero, 'uh-oh', 800)
		// It pops out and bounces down to the ground line.
		const far = Math.max(at.textRight + 90, at.ground.x - at.standing * .9)
		const landing = { x: at.beside ? far : at.ground.x - at.standing * .5, y: at.ground.y }
		await toss(landing, 90, 800, at.ballSize * 1.5)
		thumpAt(landing, 6)
		await toss({ ...landing, x: landing.x + 24 }, 34, 380)
		await toss({ ...landing, x: landing.x + 34 }, 10, 220)
	}

	const thumpAt = (point: Point, count: number) => burst(point, point.y, [dust], count, 90, 4)

	// Balancing on the runaway full stop, until it gets away and falls on the friend's head.
	async function rideTheBall () {
		const { at } = theatre
		act('circus')
		light.mood = gold
		const top = () => at.ground.y - ball.size * .94
		await turnTo(hero, right)
		await leap(hero, { x: ball.x, y: top() }, 70, { ms: 700, size: at.small })
		void speak(hero, 'ta-daa!', 1100)
		const start = ball.x
		const end = Math.min(at.shellRight - 40, at.ground.x + at.standing * .55)
		const roll = (x: number) => {
			ball.flip += (x - ball.x) / (ball.size / 2)
			ball.x = hero.x = x
			hero.y = top()
			hero.ground = at.ground.y
		}
		const run = (t: number, wobble: number) => {
			hero.stretch = Math.sin(t * 60) * .55
			hero.flip = Math.sin(t * 16) * wobble
			hero.ears = .3 + Math.sin(t * 30) * .15
		}
		await tween(1700, t => { roll(mix(start, end, smooth(t))); run(t, .12) })
		await turnTo(hero, left, 160)
		await tween(1300, t => { roll(mix(end, mix(start, end, .35), smooth(t))); run(t, .22) })
		void speak(hero, 'whoa whoa WHOA', 1000)
		const slip = ball.x
		await tween(1000, t => { roll(slip + Math.sin(t * 20) * 14 * t); run(t * 1.4, .55) })
		hero.stretch = 0

		// The ball shoots away to the right, the rabbit goes flat.
		const flown = hero.x
		void tween(420, t => {
			hero.x = flown - 26 * t
			hero.y = mix(at.ground.y - ball.size, at.ground.y, t * t) - 40 * wave(t)
			hero.flip = -Math.PI * 2 * smooth(t)
			hero.tip = lying * smooth(t)
			hero.eyes = mix(1, .12, t)
			hero.ears = .4 * wave(t)
		}).then(() => {
			hero.flip = 0
			hero.dizzy = true
			thump(hero, 8)
		})
		await tween(520, t => {
			const x = mix(slip, Math.min(at.width - 30, end + 30), t)
			ball.flip += (x - ball.x) / (ball.size / 2)
			ball.x = x
		})
		void speak(hero, '...ow', 900)
		const target = { x: friend.x, y: friend.y - friend.size * .9 }
		if (!visible(at.patient, at.friendly)) {
			// Nobody would see the friend: the ball just comes back.
			await toss({ x: slip - 70, y: at.ground.y }, 90, 900)
			await getUp()
			return false
		}
		if (touring) shake(at.arrows.medic, 2)
		await toss(target, 60, 850)
		burst(target, at.patient.y, [gold, paper], 12, 190, 5)
		friend.dizzy = true
		void tumble(friend, true)
		await toss({ x: at.patient.x - at.friendly * .5 - at.ballSize, y: at.patient.y }, 44, 520, at.ballSize)
		await getUp()
		await speak(hero, 'oh no', 700)
		return true
	}

	async function getUp () {
		hero.dizzy = false
		await tumble(hero, false)
		await turnTo(hero, Math.PI / 2, 200)
	}

	// Textbook first aid, more or less.
	async function rescue () {
		const { at } = theatre
		act('rescue')
		light.mood = teal
		hero.yaw = left
		await leap(hero, at.medic, 80, { ms: 850, flips: 1 })
		await land(hero)
		await speak(hero, 'stand back, I know this!', 1300)

		const mark = find('.rettungshelden-mark')
		const chest = { x: at.patient.x, y: at.patient.y - at.friendly * .34 }
		for (const count of ['1', '2', '3']) {
			await leap(hero, chest, count === '1' ? 46 : 34, { ms: 340 })
			void speak(hero, count, 300)
			shake(mark)
			void tween(200, t => { friend.squash = 1 - .3 * wave(t) })
			await land(hero)
		}
		// The third one is a little too much.
		await leap(hero, at.medic, 30, { ms: 320 })
		friend.dizzy = false
		void speak(friend, 'WAAAH', 800)
		await tween(900, t => {
			friend.y = at.patient.y - at.friendly * 1.1 * wave(t)
			friend.tip = lying * (1 - smooth(t))
			friend.flip = -Math.PI * 4 * smooth(t)
			friend.eyes = mix(.12, 1, Math.min(1, t * 3))
			friend.stretch = Math.sin(t * 40) * .6 * (1 - t)
			friend.yaw = mix(left, right, smooth(t))
		})
		friend.flip = friend.stretch = 0
		thump(friend, 7)
		await land(friend)

		Object.assign(plaster, { x: at.patient.x, y: at.patient.y - at.friendly * 1.2, flip: 0 })
		await tween(700, t => {
			plaster.size = at.friendly * .46 * arrive(Math.min(1, t * 2.5))
			plaster.yaw = Math.PI * 4 * smooth(t)
			hero.nod = .5 * wave(t)
		})
		await tween(200, t => {
			plaster.y = at.patient.y - at.friendly * mix(1.2, .4, t * t)
			plaster.size = at.friendly * .46 * (1 - .5 * t)
		})
		plaster.size = 0
		friend.bandaged = true
		burst({ x: at.patient.x, y: at.patient.y - at.friendly * .35 }, at.patient.y, [teal, paper], 14, 170, 5)
		light.mood = pink
		void tween(1500, t => {
			love.x = at.patient.x - at.friendly * .45
			love.y = at.patient.y - at.friendly * 1.15 - 14 * arrive(t)
			love.size = 24 * Math.min(1, t * 5, (1 - t) * 5)
			love.yaw = t * 9
		}).then(() => { love.size = 0 })
		void leap(friend, at.patient, 16).then(() => land(friend))
		await speak(hero, 'good as new!', 1300)
	}

	async function play () {
		const { at } = theatre
		act('cards')
		light.mood = violet
		await Promise.all([hop(hero, at.player), wait(160).then(() => hop(friend, at.opponent))])
		await Promise.all([turnTo(hero, left), turnTo(friend, right)])

		// They borrow the cards from the picture beside the name.
		const picture = find('.wizard-card-hand')
		shake(picture)
		const borrowed = picture.animate({ opacity: [1, .2] }, { duration: 400, fill: 'forwards' })
		const height = 48
		void tween(300, t => { hero.hat = smooth(t) })
		await tween(2300, t => cards.forEach((one, index) => {
			const spread = arrive(Math.min(1, t * 2.4))
			const angle = smooth(t) * Math.PI * 4 + index / 3 * Math.PI * 2
			const depth = Math.cos(angle)
			one.x = at.table.x + Math.sin(angle) * 30 * spread
			one.y = at.table.y - mix(20, 40, spread) + depth * 5
			one.size = height * (.86 + .14 * depth) * Math.min(1, spread * 1.5)
			one.yaw = angle + Math.PI
			one.flip = 0
		}))
		await speak(friend, 'I have a good feeling', 1000)

		const [winner, ...others] = cards
		const sizes = others.map(one => one.size)
		await tween(420, t => {
			winner.yaw = Math.PI * (1 + smooth(t))
			winner.size = mix(height, height * 1.35, smooth(t))
			winner.y = at.table.y - mix(35, 44, smooth(t))
			others.forEach((one, index) => { one.size = sizes[index] * (1 - smooth(t)) })
		})
		burst(winner, at.table.y, [violet, gold, paper], 26, 260, 5)
		void leap(hero, at.player, 22).then(() => land(hero))
		await speak(hero, 'Wizard!', 1000)
		await tween(260, t => { friend.nod = .7 * smooth(t); friend.ears = .7 * smooth(t) })
		await speak(friend, 'every. single. time.', 1200)

		// The friend flicks the winning card at the hat.
		const from = { x: winner.x, y: winner.y }
		await tween(200, t => { friend.nod = .7 * (1 - t); friend.stretch = wave(t) })
		await tween(240, t => {
			winner.x = mix(from.x, hero.x - hero.size * .2, t)
			winner.y = mix(from.y, hero.y - hero.size * .85, t)
			winner.size = height * mix(1.35, .8, t)
			winner.flip = t * 9
		})
		burst(winner, at.table.y, [violet, gold], 10, 180, 5)
		winner.size = 0
		await tween(260, t => { hero.hat = 1 - smooth(t); hero.flip = .25 * wave(t); friend.ears = .7 * (1 - t) })
		await speak(hero, 'hey!', 600)
		borrowed.reverse()
		shake(picture, .6)
	}

	// The article on AI has a demo: a rabbit made of boxes.
	async function meetTheRobot () {
		const { at } = theatre
		const spot = at.writing
		act('robot')
		light.mood = teal
		Object.assign(machine, spot.robot, { size: spot.size * .95, yaw: -.35, flip: 0, height: 0, glow: teal, talking: false })
		await Promise.all([
			hop(hero, spot.hero, spot.size),
			wait(200).then(() => hop(friend, spot.friend, spot.size * .8)),
			wait(420).then(() => toss({ x: spot.friend.x - spot.size * .75, y: spot.y }, 60, 700)),
		])
		await Promise.all([turnTo(hero, right), turnTo(friend, right)])
		// It folds up like a pop-up card.
		await tween(700, t => { machine.height = Math.max(.02, 1 - Math.cos(t * 11) * (1 - t) ** 2) })
		thumpAt(spot.robot, 8)
		const talk = async (text: string, ms: number) => {
			machine.talking = true
			await speak(machine, text, ms)
			machine.talking = false
			await wait(200)
		}
		await talk('hi! as a large rabbit model,', 1700)
		await talk('I never make mistakes', 1500)
		await speak(hero, '1 carrot + 1 carrot?', 1500)
		await tween(700, t => { machine.flip = Math.sin(t * 30) * .05; machine.yaw = -.35 + Math.sin(t * 9) * .3 * (1 - t) })
		await talk('3 carrots!', 1100)
		await tween(500, t => { hero.nod = .15 * wave(t); hero.ears = -.3 * wave(t) })
		// Which is exactly what they wanted to hear.
		void leap(friend, spot.friend, 26).then(() => land(friend))
		void leap(hero, spot.hero, 30, { flips: 1, ms: 520 }).then(() => land(hero))
		await speak(friend, 'GENIUS!', 1100)
		light.mood = orange
		machine.glow = orange
		machine.talking = true
		void speak(machine, 'thinking harder...', 1500)
		await tween(1500, t => {
			machine.flip = Math.sin(t * 70) * .1 * t
			machine.y = spot.y - Math.abs(Math.sin(t * 40)) * 7 * t
			if (Math.random() < .3) burst({ x: machine.x, y: spot.y - spot.size }, spot.y, [orange, teal, gold], 2, 190, 5)
		})
		machine.talking = false
		burst({ x: machine.x, y: spot.y - spot.size * .6 }, spot.y, [orange, teal, paper, dust], 34, 320, 6)
		Object.assign(machine, { flip: 0, y: spot.y })
		void tween(300, t => { hero.x = spot.hero.x - 12 * wave(t); hero.ears = .8 * wave(t) })
		await tween(380, t => { machine.height = Math.max(.06, 1 - t * t) })
		await speak(machine, 'out of tokens', 1300)
		await tween(300, t => { machine.size = spot.size * .95 * (1 - t) })
		machine.height = 0
	}

	// A penalty kick sends the full stop home.
	async function score (company: boolean) {
		const { at } = theatre
		const { dot, dotSize, inks } = at.name
		act('football')
		light.mood = green
		const inFooter = company && visible({ x: 0, y: at.pitch.y }, 60)
		const onRow = company && !inFooter && visible(at.writing.robot, at.writing.size)
		const pitch = inFooter
			? at.pitch
			: onRow
				? { ...at.pitch, y: at.writing.y, size: at.writing.size, ball: at.writing.hero.x, keeper: at.writing.hero.x - at.writing.size * 1.5 }
				: { y: hero.ground, size: hero.size, ball: hero.x - hero.size * .9, keeper: friend.x }
		const spot = { x: pitch.ball, y: pitch.y }
		const ready = { x: pitch.ball + pitch.size * .85, y: pitch.y }
		await Promise.all([
			hop(hero, ready, pitch.size),
			toss(spot, 50, 650),
			inFooter || onRow ? wait(200).then(() => hop(friend, { x: pitch.keeper, y: pitch.y }, pitch.size * .85)) : undefined,
		])
		await Promise.all([turnTo(hero, left), company ? turnTo(friend, right) : undefined])
		if (company) await speak(friend, 'you shall not pass', 1200)

		// Run-up and kick.
		await tween(500, t => { hero.x = ready.x + pitch.size * .4 * smooth(t); hero.stretch = Math.sin(t * 20) * .3 })
		await tween(120, t => { hero.squash = 1 - .2 * t })
		await tween(220, t => { hero.x = ready.x + mix(pitch.size * .4, -pitch.size * .3, t * t); hero.squash = 1; hero.stretch = t })
		burst(spot, pitch.y, [dust, green], 10, 200, 5)
		void tween(380, t => { hero.stretch = 1 - t; hero.flip = .5 * wave(t); hero.y = pitch.y - 14 * wave(t) })
		if (company) {
			// The friend dives, magnificently, the wrong way.
			void leap(friend, { x: friend.x + pitch.size * .35, y: pitch.y }, 26, { ms: 420 }).then(() => tumble(friend, true))
		}
		const place = find('.location')
		const bounce = place.getBoundingClientRect()
		const top = find('.site-header').getBoundingClientRect().top
		if (at.beside) {
			await toss({ x: bounce.left + bounce.width / 2, y: bounce.bottom - top + ball.size + at.top * .1 }, 40, 850)
			shake(place, .8)
			burst(ball, ball.y + 200, [gold, paper], 8, 150, 4)
		}
		await toss({ x: dot.x, y: dot.base }, at.beside ? 60 : 110, 800, dotSize)
		ball.size = 0
		fullStop.style.opacity = ''
		inks.forEach((one, index) => setTimeout(sink, Math.abs(inks.length - 1 - index) * 40, one.element, 14))
		burst({ x: dot.x, y: dot.base }, dot.base + 90, [gold, teal, violet, orange, pink], 44, 380, 6)
		light.mood = gold
		void speak(hero, 'GOOOAL!', 1500)
		await leap(hero, ready, 40, { ms: 620, flips: 1 })
		await land(hero)
		await leap(hero, ready, 24)
		await land(hero)
		if (company) await speak(friend, 'I slipped', 1000)
	}

	// The rabbit bursts into its triangles, which fly back to the top for the next round.
	async function flyApart () {
		const { at } = theatre
		act('lineup')
		light.mood = daylight
		await tween(260, t => { hero.squash = 1 - .3 * smooth(t) })
		thump(hero, 5)
		const from = { x: hero.x, y: hero.y, size: hero.size }
		await tween(1700, t => {
			const way = smooth(t)
			hero.squash = mix(.7, 1, arrive(Math.min(1, t * 4)))
			hero.x = mix(from.x, at.stage.x, way)
			hero.y = mix(from.y, at.stage.y, way)
			hero.size = mix(from.size, at.large, way)
			hero.loose = arrive(t)
			hero.yaw = mix(left, -adrift, way)
			hero.eyes = Math.max(0, 1 - t * 8)
			hero.tilt = mix(above, .3, way)
		})
	}

	// Meanwhile the friend trots back to where it will be hit next time.
	async function goHome () {
		const { at } = theatre
		if (friend.tip) await tumble(friend, false)
		friend.dizzy = false
		if (friend.y > at.writing.y + 4) await hop(friend, at.writing.friend, at.friendly)
		if (Math.hypot(friend.x - at.patient.x, friend.y - at.patient.y) > 2) await hop(friend, at.patient, at.friendly)
		friend.bandaged = false
		await turnTo(friend, left)
	}

	// Measure again once the font is there: it decides where the letters are.
	await document.fonts.ready
	theatre.resize()
	Object.assign(hero, { loose: 1, yaw: -adrift, tilt: .3 })
	Object.assign(friend, theatre.at.patient, { ground: theatre.at.patient.y, size: theatre.at.friendly, eyes: 1, light: 1 })
	for (;;) {
		theatre.resize()
		Object.assign(hero, theatre.at.stage, { size: theatre.at.large })
		await lineUp()
		await eat()
		await walkTheName()
		const hurt = await rideTheBall()
		if (hurt) {
			await rescue()
			const { at } = theatre
			if (touring && visible(at.table, at.small)) await play()
			if (visible(at.writing.robot, at.writing.size)) await meetTheRobot()
		}
		await score(hurt)
		void goHome()
		await flyApart()
		speech.text = ''
	}
}
