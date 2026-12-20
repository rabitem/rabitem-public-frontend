import Image from 'next/image'

// A chart or animation inside an article. The files are pre-rendered, and a GIF only animates unoptimized.
export default function ArticleFigure ({ src, width, height, alt, caption }: {
	src: string
	width: number
	height: number
	alt: string
	caption: string
}) {
	return (
		<figure className='post-figure'>
			<Image src={src} width={width} height={height} alt={alt} unoptimized />
			<figcaption>{caption}</figcaption>
		</figure>
	)
}
