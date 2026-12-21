import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

// Keep browser QA in CI alongside the production build.
const runnerDirectory = process.env.RUNNER_TEMP
assert.ok(runnerDirectory, 'Visual QA must run in GitHub Actions')
const { chromium } = await import(pathToFileURL(join(
	runnerDirectory, 'portfolio-browser/node_modules/playwright/index.mjs',
)).href)
const outputDirectory = join(runnerDirectory, 'portfolio-visuals')
await mkdir(outputDirectory, { recursive: true })
const origin = 'http://127.0.0.1:3000'

// The hero scene's state: whether the rabbit animates, whether the rabbit or carrot overlaps any
// hero text, and whether both stay inside the viewport.
async function scene (page) {
	return page.evaluate(() => {
		const union = elements => elements.map(element => element.getBoundingClientRect()).reduce((a, r) => ({
			left: Math.min(a.left, r.left), top: Math.min(a.top, r.top),
			right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom),
		}), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity })
		const rabbit = union([...document.querySelectorAll('.scene-shard')])
		const carrot = union([document.querySelector('.scene-carrot')])
		const text = [...document.querySelectorAll('.intro-copy > *')].map(element => element.getBoundingClientRect())
		const hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
		return {
			animation: getComputedStyle(document.querySelector('.scene-rabbit')).animationName,
			overlapsText: text.some(box => hits(rabbit, box) || hits(carrot, box)),
			inView: [rabbit, carrot].every(box => box.left >= 0 && box.right <= innerWidth),
		}
	})
}

// Waits until the rabbit wears the accessory for a mood; none is ''. While its paper is still
// lining up there is no rabbit to dress yet.
async function wears (page, accessory) {
	await page.waitForFunction(expected =>
		document.querySelector('.journey').dataset.accessory === expected, accessory, { timeout: 15000 })
}

// Plays one round of the rabbit's story on a fake clock: which acts it played, whether anything it
// painted or said ever covered text, an arrow or a project illustration, whether it widened the
// page, and whether the full stop it kicks around is back in the name at the end.
async function journeyLoop (viewport) {
	const context = await browser.newContext({ viewport, reducedMotion: 'no-preference' })
	const page = await context.newPage()
	const errors = []
	page.on('pageerror', error => errors.push(error.message))
	await page.clock.install()
	await page.goto(origin)
	await page.locator('.site-shell.has-journey').waitFor()
	await page.evaluate(() => {
		const layer = document.querySelector('.journey')
		const canvas = layer.querySelector('canvas')
		const drawing = canvas.getContext('2d')
		const say = layer.querySelector('.journey-say')
		const range = document.createRange()
		const boxes = element => {
			if (element.matches('svg')) return [element.getBoundingClientRect()]
			range.selectNodeContents(element)
			return [...range.getClientRects()]
		}
		const hits = (a, b) => a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1
		// The script cuts the text's shape out of every frame; what is left there must be faint.
		const painted = area => {
			const origin = canvas.getBoundingClientRect()
			const density = canvas.width / origin.width
			const pixels = drawing.getImageData((area.left - origin.left) * density, (area.top - origin.top) * density,
				Math.max(1, area.width * density), Math.max(1, area.height * density)).data
			for (let index = 3; index < pixels.length; index += 4) if (pixels[index] > 100) return true
			return false
		}
		const blockers = [...document.querySelectorAll(
			'.wordmark, .intro .eyebrow, .about, .social-links a, .projects h2, .writing h2, .project-name, .project-description, .project-link > svg, .post-link > svg, .wizard-card-hand, .rettungshelden-mark, .site-footer > span, .site-footer a',
		)]
		const report = window.report = { acts: [], overlaps: [], overflow: false }
		const note = text => { if (!report.overlaps.includes(text)) report.overlaps.push(text) }
		const timer = setInterval(() => {
			const act = layer.dataset.act
			if (act && report.acts.at(-1) !== act) report.acts.push(act)
			for (const blocker of blockers) {
				const name = blocker.className.baseVal ?? (blocker.className || blocker.textContent)
				for (const area of boxes(blocker)) {
					if (painted(area)) note(`${act} paints on ${name}`)
					if (say.classList.contains('is-on') && hits(say.getBoundingClientRect(), area)) note(`"${say.textContent}" on ${name}`)
				}
			}
			if (document.documentElement.scrollWidth > document.documentElement.clientWidth) report.overflow = true
			if (report.acts.length > 1 && act === 'lineup') {
				report.fullStop = document.querySelector('.full-stop').style.opacity === ''
				clearInterval(timer)
			}
		}, 150)
	})
	for (let seconds = 0; seconds < 100; seconds += 5) {
		await page.clock.runFor(5000)
		if (await page.evaluate(() => 'fullStop' in window.report)) break
	}
	const report = await page.evaluate(() => window.report)
	await context.close()
	return { ...report, errors }
}

// The highest red, green or blue value in a generated image, read through a canvas.
async function brightestPixel (page, path) {
	return page.evaluate(async src => {
		const img = new Image()
		img.src = src
		await img.decode()
		const canvas = Object.assign(document.createElement('canvas'), { width: img.naturalWidth, height: img.naturalHeight })
		const context = canvas.getContext('2d')
		context.drawImage(img, 0, 0)
		const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
		let max = 0
		for (let i = 0; i < pixels.length; i += 4) max = Math.max(max, pixels[i], pixels[i + 1], pixels[i + 2])
		return max
	}, path)
}
const browser = await chromium.launch()

try {
	for (const viewport of [
		{ name: 'desktop', width: 1440, height: 900 },
		{ name: 'laptop', width: 1280, height: 800 },
		{ name: 'tablet', width: 768, height: 1024 },
		{ name: 'mobile', width: 390, height: 844 },
		{ name: 'compact', width: 320, height: 640 },
	]) {
		const context = await browser.newContext({
			viewport: { width: viewport.width, height: viewport.height },
			reducedMotion: 'reduce',
		})
		const page = await context.newPage()
		const errors = []
		page.on('pageerror', error => errors.push(error.message))
		await page.goto(origin, { waitUntil: 'networkidle' })
		await page.evaluate(() => document.fonts.ready)
		assert.match(await page.title(), /Felix Huisinga/)
		assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1)
		assert.deepEqual(await scene(page), { animation: 'none', overlapsText: false, inView: true },
			'With reduced motion the rabbit rests beside the carrot, clear of the text')

		for (const [name, href] of [
			['Say hello', 'mailto:developer@rabitem.de'],
			['GitHub', 'https://github.com/rabitem'],
			['LinkedIn', 'https://linkedin.com/in/felixhuisinga'],
			['Wizard Party', 'https://wizardparty.fun'],
		]) {
			const link = page.getByRole('link', { name: new RegExp(name) })
			assert.ok(await link.isVisible(), name + ' must be visible')
			assert.equal(await link.getAttribute('href'), href)
			assert.ok((await link.boundingBox()).height >= 44, name + ' needs a touch target')
		}
		assert.ok(await page.evaluate(() =>
			document.documentElement.scrollWidth <= document.documentElement.clientWidth,
		), 'No horizontal overflow')
		assert.equal(await page.locator('#paper, a[download], a[href$=".pdf"]').count(), 0)
		// The withdrawn paper stays unlinked; the only blog link is the 2026 post in the Writing list.
		assert.equal(await page.locator('a[href^="/research"], a[href^="/blog"]:not([href="/blog/2026-a-year-in-ai"])').count(), 0)
		assert.equal(await page.locator('a[href="/blog/2026-a-year-in-ai"]').count(), 1)
		assert.equal(await page.locator('button').count(), 0, 'No cookie or scroll controls')
		assert.equal(await page.evaluate(() => localStorage.length), 0)
		assert.equal((await context.cookies()).length, 0)

		await page.keyboard.press('Tab')
		assert.ok(await page.getByRole('link', { name: 'Deutsche Bank' }).evaluate(
			link => link === document.activeElement && getComputedStyle(link).outlineWidth !== '0px',
		), 'Keyboard focus is visible')
		await page.screenshot({
			path: join(outputDirectory, 'portfolio-home-' + viewport.name + '.png'),
			fullPage: true,
		})
		assert.deepEqual(errors, [], 'No client errors')
		console.log('One-page QA passed: ' + viewport.name)
		await context.close()
	}

	// The story plays the stations that are on the screen: all of them in a tall window, only the
	// hero's in a short one. Below 1024 px the friends meet above the article and skip the cards.
	const everywhere = ['lineup', 'carrot', 'name', 'circus', 'rescue', 'cards', 'robot', 'football', 'lineup']
	const rounds = await Promise.all([
		[{ width: 1440, height: 1200 }, everywhere],
		[{ width: 1024, height: 1200 }, everywhere],
		[{ width: 768, height: 1200 }, everywhere.filter(act => act !== 'cards')],
		[{ width: 390, height: 1200 }, everywhere.filter(act => act !== 'cards')],
		[{ width: 320, height: 568 }, ['lineup', 'carrot', 'name', 'circus', 'football', 'lineup']],
	].map(async ([viewport, acts]) => ({ width: viewport.width, acts, played: await journeyLoop(viewport) })))
	assert.deepEqual(
		rounds.map(({ width, played }) => ({ width, ...played })),
		rounds.map(({ width, acts }) => ({ width, acts, overlaps: [], overflow: false, fullStop: true, errors: [] })),
		'One round of the story at every width',
	)

	const motionContext = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' })
	const motionPage = await motionContext.newPage()
	await motionPage.goto(origin)
	await motionPage.locator('.site-shell.has-journey').waitFor()
	await wears(motionPage, '')
	const reactions = [
		[motionPage.locator('.about').getByRole('link', { name: 'Rettungshelden' }), 'medic'],
		[motionPage.getByRole('link', { name: /GitHub/ }), 'hello'],
		[motionPage.getByRole('link', { name: /Wizard Party/ }), 'wizard'],
	]
	for (const [link, accessory] of reactions) {
		await link.hover()
		await wears(motionPage, accessory)
	}
	await motionPage.mouse.move(0, 0)
	// Keyboard users get the same reactions; :focus-visible needs real Tab presses, not focus().
	for (const [link, accessory] of reactions) {
		for (let presses = 0; presses < 12 && !await link.evaluate(element => element === document.activeElement); presses++) {
			await motionPage.keyboard.press('Tab')
		}
		await wears(motionPage, accessory)
	}
	// Generated images can render the logo in the background colour; check it is actually visible.
	for (const icon of ['/icon/512', '/apple-icon']) {
		assert.ok(await brightestPixel(motionPage, icon) > 200, icon + ' shows a light logo')
	}
	await motionContext.close()

	// HTTP-level checks (metadata, redirects, sitemap, status codes) live in tests/site.test.mjs.
	const context = await browser.newContext({ javaScriptEnabled: false })
	const page = await context.newPage()
	await page.goto(origin)
	assert.ok(await page.getByRole('link', { name: 'GitHub' }).isVisible(),
		'Core page works without JavaScript')
	assert.equal(await page.locator('.scene-rabbit').evaluate(element => getComputedStyle(element).animationName),
		'scene-hop', 'The hero scene plays its own rabbit without JavaScript')
	for (const [route, title] of [['imprint', 'Impressum'], ['privacy', 'Datenschutz']]) {
		await page.goto(origin + '/' + route)
		assert.ok(await page.getByRole('heading', { name: title, exact: true }).isVisible())
		await page.getByRole('link', { name: 'Zurück' }).click()
		assert.equal(new URL(page.url()).pathname, '/')
	}
	await page.goto(origin + '/missing-page')
	assert.ok(await page.getByRole('heading', { name: 'Page not found.' }).isVisible())
	await context.close()
} finally {
	await browser.close()
}
