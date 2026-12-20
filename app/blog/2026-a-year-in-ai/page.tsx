import type { Metadata } from 'next'
import Link from 'next/link'
import ArticleFigure from '@/components/ArticleFigure'
import JsonLd from '@/components/JsonLd'
import { company, employer, posts, site } from '@/lib/site'
import { postGraph } from '@/lib/structured-data'

const post = posts[0]

export const metadata: Metadata = {
	title: post.title,
	description: post.description,
	alternates: { canonical: post.path },
	openGraph: {
		type: 'article',
		url: post.path,
		title: post.title,
		description: post.description,
		publishedTime: post.date,
		authors: [site.url],
	},
	twitter: { card: 'summary_large_image', title: post.title, description: post.description },
}

export default function Post () {
	return (
		<main className='post' id='main'>
			<Link href='/' className='post-back'>← rabitem.de</Link>
			<JsonLd data={postGraph(post)} />
			<header className='post-header'>
				<p className='eyebrow'>December 2026</p>
				<h1>{post.title}</h1>
				<p className='post-dek'>{post.dek}</p>
			</header>
			<div className='post-body'>
				<p>{'It’s the last week of the year, which is when I tend to get quiet and a little sentimental. This was the fastest year I can remember in this field, and I tried to follow all of it: the papers, the releases, the arguments about what matters. Before it’s over I want to write down what I saw and what I built with it.'}</p>

				<h2 id='the-short-version'>{'The short version'}</h2>

				<ul>

					<li>{'The stack changed under me: from retrieval, to tools, to skills, to agents that have a workplace. Along the way a full rewrite, Java to Rust, stopped being a daunting project.'}</li>

					<li>{'The bottleneck moved: first the model, then my own judgement, and by December my PC.'}</li>

					<li>{'The models changed too. They turned into settings, and what mattered about them stopped being what the benchmarks show.'}</li>

					<li>{'I counted my year in tokens: about 2.09 billion written across my Claude and ChatGPT accounts, and more than 150 billion read.'}</li>

					<li>{'I released two open-source projects.'}</li>

				</ul>

				<h2 id='how-the-stack-changed'>{'How the stack changed'}</h2>

				<p>{'When I say “the stack”, I mean everything between a question and a useful result: how a model gets its knowledge, how it acts on the world, how it is told to behave, and what it runs inside of. That stack changed a lot this year, and mostly in one direction: away from clever tricks and towards plain parts you can read, test and replace.'}</p>

				<p>{'The year had a plot, even though it didn’t feel like one while I was inside it. In the first months, the question everyone asked was how to get the right knowledge into a model. By autumn it had become what kind of workplace you give an agent. By December it was how many of them you can run at once, and what your own machine can carry. Here is how I’d tell it, in the order I lived it, with our own office assistant as the thread running through it.'}</p>

				<p><strong>{'At the start, the answer was retrieval.'}</strong>{' If you wanted a model to know something about your business, you cut the documents into pieces, turned the pieces into vectors, fetched the five nearest, and pasted them into the prompt. RAG was the default, and a good one. At '}<a href={company.url}>{'Rettungshelden'}</a>{', the first-aid course company I run with my co-founder Niklas, our first office assistant remembered conversations in much the same spirit: it ran on an open-source agent runtime and kept its memory as embeddings.'}</p>

				<p><strong>{'Then tools got a plug.'}</strong>{' The Model Context Protocol made it ordinary for a model to reach a calendar, a ticket system or a database through the same kind of door. The question moved from “what should the model know?” to “what should it be able to do?”. '}<a href='https://github.com/rabitem/davhaven'>{'Davhaven'}</a>{', my open-source calendar server, came out with an MCP endpoint, and our ticket system has one too.'}</p>

				<p><strong>{'Then agents got a handbook.'}</strong>{' Skills are small folders with a short instruction and sometimes a script, which an agent opens only when the task calls for it. I stopped writing ever longer prompts and started writing small, boring, reusable folders. The repository of our new platform now carries 32 of them, telling an agent how we write tests, how we word a button, how we lay out a table. They are the closest thing I have to onboarding a new colleague every morning.'}</p>

				<p><strong>{'Then the rewrite got cheap.'}</strong>{' For years, replacing a whole stack was the project you put off: too long, too risky, too little to show for it. This year I stopped putting it off. Rettungshelden ran on a Java system that had served us well, and we are moving it to Rust one module at a time while the office keeps working. The repository of the new platform is seven weeks old and has already merged 1,726 pull requests, about 34 a day. Agents read the old code, wrote the new one and checked the two against each other, and the change of language stopped being the hard part. What stayed mine was the question only a person can answer: what do we leave behind?'}</p>

				<p>{'The hard part moved to review. When an agent can write a module in an afternoon, the scarce thing is someone who can say with confidence that it is right, and that someone has a few hours a day, not a few hundred. In a critical environment this is sharper than anywhere else. At my day job in payments at '}<a href={employer.url}>{'Deutsche Bank'}</a>{' a payment has to be right within seconds and explainable afterwards, so faster typing changes much less there than it does elsewhere.'}</p>

				<p>{'I have had countless discussions with colleagues I value highly about exactly this: how do we keep up the pace and keep the quality? I don’t have a final answer. My bet so far is that review has to be built into the work instead of added at the end, and that agent-assisted review and testing matter more than ever. Agents can check every change against the old behaviour, write the tests that pin it down, and hand a person evidence they can read in a minute instead of a diff they have to trust. The people stay in charge of the decision, but the checking can’t stay manual when the writing no longer is. Agents made writing cheap. Making assurance cheap is the open problem, and the one I most want to work on.'}</p>

				<p><strong>{'In the autumn, the loop became the product, and the pace was the point.'}</strong>{' On 4 November I decided that our assistant, Sani, would run on our own agent loop, with a memory that sorted itself using embeddings. Nineteen days later, on 23 November, I reversed both. Sani now runs on the Claude Agent SDK, and its memory is plain notes with full-text search. Why? Two things moved me. In between I had read how Anthropic describes agent memory, as transcripts, notes and a small index without embeddings, and a benchmark in which file-based memory beat retrieval. And partly it was a practical reason: we had become part of Anthropic’s startup program.'}</p>

				<p>{'Fail fast, learn fast is easy to say. What made it real here is that a decision is cheap to write down with its date and its evidence, cheap to test against our own real questions, and cheap to reverse. With agents building at this speed, the expensive mistake is not a wrong decision but a wrong decision you keep. Embeddings can come back if a test shows they earn their place, and if it does, that will be a note in a file, not a drama.'}</p>

				<p><strong>{'In December, delegation.'}</strong>{' Sani became an operator: it works through our API, drafts replies in the office’s mail without ever sending them, splits a job between subagents and keeps going in the background. On 18 December we opened the same API to partners, so that their agents can do what ours does.'}</p>

				<p><strong>{'And then the bottleneck was my PC.'}</strong>{' Once agents work in parallel, the limit stops being the model and becomes the machine they share with you. On one day in December, six builds and about ten test workers started at once, a single build grew past 80 GB of memory, and my computer lagged so badly that even a `git push` failed for lack of memory. We ended up writing the rules of a shared kitchen: two build slots, a memory cap per build, tests only on the files that were touched, full suites left to CI, and even CI, which runs on three shared runners, needed a queue limit. Nobody told me that scaling up agents would first teach me operations.'}</p>

				<h2 id='how-the-models-changed'>{'How the models changed'}</h2>

				<p>{'The same journey, told through the models. Between May and December I used well over two dozen model versions from eight labs: Cursor’s own Composer in May; Grok, GPT-5.6 and Gemini through the summer; Claude Fable 5.1 in early September and Opus 5.5 at its end; and from October Claude Code, where Opus 5.5 and Fable did nearly all the work. The shape of that parade says as much as any single release.'}</p>

				<p><strong>{'They became settings.'}</strong>{' Not long ago you picked a model. This year you picked a model and then turned two dials. How long should it think: the names in my own logs carry suffixes for low, medium, high and extra-high effort. How fast should it answer: “fast” variants of the same model, at a different price.'}</p>

				<p><strong>{'Reading dwarfed writing.'}</strong>{' Counting my tokens made it obvious how lopsided my usage is. For every token Claude Code wrote for me, it read roughly four hundred from cache. In my Gemini API project it was about 480 read for each one written, and on the Claude API about 150. The agents I work with spend almost their whole budget on reading: files, tool results, their own earlier steps. So I’ve started to care about two properties that rarely make a headline: how cheap a model is to re-read, and how well it behaves deep into a long context.'}</p>

				<p><strong>{'Tiers found their jobs.'}</strong>{' The largest model did the long, hard loops: Opus 5.5 wrote more of my tokens than any other model, about two fifths of them. The fast, cheap flash class took the high-volume work where little has to be composed, mostly scanning and sorting. Choosing among them became less like picking a favorite and more like staffing a team.'}</p>

				<p><strong>{'The lab mattered less than the harness.'}</strong>{' I touched eight labs this year. Because tools speak MCP and skills are plain files, switching costs fell to almost nothing. What stayed constant was the loop around the model, which is why my attention moved from “which model” to “what workplace does it get”.'}</p>

				<p><strong>{'What I came to care about.'}</strong>{' Does it call the tool with the identifier a person would use? Does it stay on task over hundreds of steps? Does it tell me when it isn’t sure? What does a finished task cost, not a token? Those questions replaced benchmark scores in my decisions. They are harder to measure and they decide more. The one I keep returning to is the middle one: staying on course when things change under it.'}</p>

				<h2 id='my-year-in-tokens'>{'My year in tokens'}</h2>

				<p>{'Every December everyone posts a recap: Spotify Wrapped, YouTube Recap, the year in photos. I enjoy them. But I spend my days reading and writing with language models far more than I listen to music or watch videos, so I wanted to do something different: a year in tokens. No top artists, no listening age, just receipts.'}</p>

				<p>{'I wanted real numbers, so I started with the dashboards: Claude Code on my machine, Cursor, the Claude API, the Gemini API, OpenRouter and OpenAI’s API. This is what they said on 20 December, and what it adds up to across everything I use.'}</p>

				<ArticleFigure src='/blog/2026-a-year-in-ai/year_in_tokens.gif' width={1000} height={560}

					alt={'Animated bar chart of tokens written per month in 2026, growing from 68 million in January to 397 million in November.'}

					caption={'Output tokens written per month. Claude and ChatGPT are scaled to the full year; Cursor and the Claude API are counted.'} />

				<ul>

					<li><strong>{'About 2.09 billion tokens written'}</strong>{', across all my Claude and ChatGPT accounts: 2,090,571,289 in total, roughly a billion each from Claude and from ChatGPT. At roughly three quarters of a word per token that is around 1.6 billion words, or the complete Harry Potter series about 1,450 times. Most of it is code, diffs and status updates, which is a less charming genre.'}</li>

					<li><strong>{'387,640,174 of those I can point to line by line on the dashboards'}</strong>{', listed below. The rest is the same accounts scaled to the full year.'}</li>

					<li><strong>{'More than 151 billion tokens read'}</strong>{', 151,741,721,584 to be exact. Almost all of it is the same files and instructions, read again from cache at every step of an agent’s loop. That is not reading as a person does it, and it is why I care so much about how a model behaves deep into a long context.'}</li>

					<li><strong>{'One model wrote more than any other:'}</strong>{' Claude Opus 5.5, with about 877 million tokens, 42 percent of the total. Taken together, the GPT models I use through ChatGPT, Codex included, wrote even more.'}</li>

				</ul>

				<p>{'The receipts, one per source:'}</p>

				<ul>

					<li>{'Claude Code and my Claude subscriptions, scaled to the full year: 1,021,758,669 written. Claude Code’s own logs show 143,133,501,501 read, of which 140,750,798,104 came from cache.'}</li>

					<li>{'ChatGPT, my three accounts at the same pace: 1,021,758,669 written.'}</li>

					<li>{'Cursor, 22 May to 12 October: 28,225,214 written; 5,542,933,660 read.'}</li>

					<li>{'Claude API, 1 October to 20 December: 16,876,431 written; 2,580,910,461 read.'}</li>

					<li>{'Gemini API, the last 90 days to 20 December (the page’s maximum): 1,017,872 written; 484,367,424 read.'}</li>

					<li>{'OpenRouter, 1 January to 20 December: 68.9 million in total (its dashboard rounds).'}</li>

					<li>{'OpenAI API, all year: 56 written; 8,538 read. I barely used it.'}</li>

				</ul>

				<ArticleFigure src='/blog/2026-a-year-in-ai/tokens_per_model.png' width={1800} height={1290}

					alt={'Bar chart of output tokens written in 2026 by model. Claude Opus 5.5 is the largest at 877 million, followed by an estimated 460 million for Codex via ChatGPT.'}

					caption={'Output tokens by model. The split of the ChatGPT tokens across models is a rough estimate.'} />

				<p>{'The shape of the year is the part I find most telling. In January I wrote about 70 million tokens a month, mostly in chat and in an editor with a model beside me. The first half of the year stayed modest: about 120 million in June. Then it grew with every model I switched to. About 150 million in July, 230 million in September, 300 million in October and 400 million in November, when I handed the long loops to agents. The first twenty days of December came to about 280 million. The curve follows the models: each time one could be trusted with a longer task, I gave it more. It is the clearest picture I have of the shift from typing code to directing it.'}</p>

				<p><strong>{'What that costs in electricity, roughly.'}</strong>{' This part is a back-of-the-envelope estimate and I’d like to be open about how it’s made. Google says a median Gemini text prompt uses about 0.24 Wh, and Sam Altman has put an average ChatGPT prompt at about 0.34 Wh. If a typical chat answer is around 500 tokens (my assumption), that is roughly 0.5 to 0.7 milliwatt-hours per token written. I used 0.6, and a range from 0.2 for efficient serving to 2.0 for long-context reasoning. Agent work with very large contexts probably sits above the middle of that range, so treat the middle figure as a conservative guess, not a measurement.'}</p>

				<p>{'At 0.6 mWh per token, 2.09 billion tokens come to about '}<strong>{'1,250 kWh'}</strong>{' (somewhere between 420 and 4,180). In everyday terms, at the middle figure:'}</p>

				<ul>

					<li>{'about 13,500 litres of water brought to the boil'}</li>

					<li>{'about 84,000 smartphone charges'}</li>

					<li>{'about 7,000 km in an electric car'}</li>

					<li>{'about five months of a German household’s electricity'}</li>

				</ul>

				<p>{'None of this is a footprint audit. It does put “a lot of tokens” into something I can picture.'}</p>

				<h2 id='where-the-principles-go-to-work'>{'Where the principles go to work'}</h2>

				<p>{'I work in two very different places, at '}<a href={company.url}>{'Rettungshelden'}</a>{' and at '}<a href={employer.url}>{'Deutsche Bank'}</a>{', and I take the same few principles into both. Most of an agent’s reliability comes from everything around the model: tools shaped like the way people talk, isolation built into the architecture instead of the prompt, and evidence in place of a confirmation click. The standard I try to hold agents to is the one I’d hold myself to: correct every time, able to explain itself afterwards, and stable when everything around it changes.'}</p>

				<p>{'The pace and the stakes differ between the two, the principles don’t. That is probably the best test I know of whether an idea is worth keeping. I’m grateful to the colleagues in both places who hold me to it.'}</p>

				<h2 id='evenings-and-weekends'>{'Evenings and weekends'}</h2>

				<p>
					{'Two projects came out of them, and both went public in November. '}
					<a href='https://wizardparty.fun'>{'Wizard Party'}</a>
					{' is an online version of the card game Wizard, played at a 3D table in the browser, with friends or with bots at five difficulty levels. '}
					<a href='https://github.com/rabitem/davhaven'>{'Davhaven'}</a>
					{' is a multi-tenant CalDAV server written in Rust, with an MCP endpoint so that agents can read and write calendars. Both are open source, and the code for '}
					<a href='https://github.com/rabitem/wizard-party'>{'Wizard Party'}</a>
					{' and '}
					<a href='https://github.com/rabitem/davhaven'>{'Davhaven'}</a>
					{' is on GitHub.'}
				</p>

				<h2 id='thank-you'>{'Thank you'}</h2>

				<p>{'To everyone I built with this year, and to the colleagues and teammates who argued with me until the work got better. To the people who tested what we made against real days and told us honestly when it didn’t hold up. To the partners and customers who trusted us with it. And to the open-source maintainers and the researchers who write down what they learn, whose work I lean on every single day.'}</p>

				<p>{'Happy holidays, and thank you for a remarkable year.'}</p>

			</div>
			<footer className='post-footer'>
				<Link href='/'>← Back to rabitem.de</Link>
			</footer>
		</main>
	)
}
