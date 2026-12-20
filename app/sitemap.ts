import type { MetadataRoute } from 'next'
import { legalPages, posts, site } from '@/lib/site'

export default function sitemap (): MetadataRoute.Sitemap {
	return [
		{ url: site.url, changeFrequency: 'monthly', priority: 1 },
		...posts.map(post => ({
			url: `${site.url}${post.path}`,
			lastModified: post.date,
			changeFrequency: 'yearly' as const,
			priority: 0.6,
		})),
		...legalPages.map(page => ({
			url: `${site.url}${page.path}`,
			changeFrequency: 'yearly' as const,
			priority: 0.3,
		})),
	]
}
