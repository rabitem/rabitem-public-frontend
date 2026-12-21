'use client'

import { useEffect, useRef } from 'react'
import { tell } from '@/lib/story'
import { openTheatre } from '@/lib/theatre'

// The animated rabbit: a 3D paper model on a canvas behind the whole page. lib/story.ts tells what
// happens, lib/theatre.ts knows the places on the page and paints, lib/models.ts holds the models.
//
// The CSS scene (RabbitScene) stays the fallback: without JavaScript or with reduced motion, this
// layer is hidden and the scene's own rabbit sits in the hero.

const wideScreen = '(min-width: 1024px)'
const reducedMotion = '(prefers-reduced-motion: reduce)'

export default function RabbitJourney () {
	const layer = useRef<HTMLDivElement>(null)

	useEffect(() => {
		const element = layer.current
		const shell = element?.closest<HTMLElement>('.site-shell')
		if (!element || !shell) return
		const wide = matchMedia(wideScreen)
		const calm = matchMedia(reducedMotion)
		let stop: (() => void) | undefined
		let width = document.documentElement.clientWidth

		function restart () {
			stop?.()
			stop = undefined
			shell!.classList.toggle('has-journey', !calm.matches)
			if (calm.matches) return
			const theatre = openTheatre(element!, shell!, wide.matches)
			stop = theatre.close
			void tell(theatre)
		}

		// Restart whenever the window width changes, so every stop is measured again.
		restart()
		const observer = new ResizeObserver(() => {
			const current = document.documentElement.clientWidth
			if (current === width) return
			width = current
			restart()
		})
		observer.observe(document.documentElement)
		wide.addEventListener('change', restart)
		calm.addEventListener('change', restart)
		return () => {
			observer.disconnect()
			wide.removeEventListener('change', restart)
			calm.removeEventListener('change', restart)
			stop?.()
			shell.classList.remove('has-journey')
		}
	}, [])

	return (
		<div ref={layer} className='journey' aria-hidden='true'>
			<canvas />
			<span className='journey-say' />
		</div>
	)
}
