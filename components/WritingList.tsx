import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { posts } from '@/lib/site'

export default function WritingList () {
	return (
		<section className='writing' aria-labelledby='writing-title'>
			<h2 id='writing-title' className='eyebrow'>Writing</h2>
			{posts.map(post => (
				<Link key={post.path} className='post-link' href={post.path}>
					<span className='project-name'>{post.title}</span>
					<span className='project-description'>{post.dek}</span>
					<ArrowUpRight aria-hidden='true' />
				</Link>
			))}
		</section>
	)
}
