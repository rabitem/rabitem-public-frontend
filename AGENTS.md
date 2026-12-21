# AGENTS.md

The source of rabitem.de, a personal one-page website. Read [README.md](README.md) for the layout
and commands, and [docs/checks.md](docs/checks.md) for CI and tests.

- Content (names, links, projects, slogan, colours) lives in `lib/site.ts`. Change it there, not
  in components or metadata. `tests/site.test.mjs` spells the expected values out separately, so
  update it in the same change.
- `app/` holds routes and Next.js file conventions only; sections and image templates go in
  `components/`.
- Server components, except `components/RabbitJourney.tsx`, which has to measure the page. Keep
  the site static: no analytics, cookies, browser storage or client-side data fetching. The
  privacy page states this, so a change here also needs a change there.
- Two rabbits, one at a time. `RabbitScene` is CSS only and is what visitors get without
  JavaScript or with reduced motion; keep its resting frame meaningful. Otherwise `RabbitJourney`
  replaces it with a 3D paper rabbit on a canvas behind the whole page, which plays a story across
  the name, the project rows, the article and the footer. Its places come from the rendered page,
  so a layout change needs a look at the story and its browser QA check.
- The story may cross text but never hide it: `lib/theatre.ts` cuts the shape of all text and
  artwork out of every frame. New text on the homepage has to be added to its list. Stations that
  are off the screen are skipped, and the full stop of the name must always come back.
- The 3D has no library: `lib/stage.ts` lights, sorts and paints flat faces, `lib/models.ts` holds
  the models. Seen exactly from the front, the 3D rabbit must stay the logo.
- Links reach the CSS rabbit through `data-rabbit-mood` and `:has()`, and the 3D one through the
  same attribute, read on every frame. The logo's triangles live in `lib/rabbit.ts`.
- Icons and share images are rendered by `next/og` from `components/RabbitLogo.tsx`. In those
  templates, set the logo colour with the parent's CSS `color`; the SVG `color` attribute is
  ignored there.
- Styles live in `app/globals.css` as plain classes. Match the existing tokens on `:root`.
- Keep every interactive element at least 44 px tall and keep visible keyboard focus.
- The Impressum and Datenschutz pages are legal texts. Do not reword them.
- Retired URLs redirect permanently in `next.config.ts`; keep those redirects.
- Before opening a pull request, run `npm test`, `npm run lint`, `npm run type-check`,
  `npm run knip`, `npm run build`, then `npm start` and `npm run test:site`.
