import { Link, Navigate, useParams } from "react-router-dom"
import { Button } from "../components/Button"
import { Reveal } from "../components/motion"
import { SectionLabel } from "../components/SectionLabel"
import { Seo } from "../components/Seo"
import { absoluteUrl } from "../data/seo"
import { blogPath, getBlogPost, type BlogSection } from "../data/blog"
import { site } from "../data/site"

function SectionBlock({ block }: { block: BlogSection }) {
  if (block.type === "h2") {
    return (
      <h2 className="mt-10 font-serif text-[clamp(1.45rem,2.4vw,1.85rem)] leading-snug tracking-[-0.02em] text-ink">
        {block.text}
      </h2>
    )
  }
  if (block.type === "ul") {
    return (
      <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft">
        {block.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  }
  if (block.type === "callout") {
    return (
      <p className="mt-6 border-l-2 border-[#F04420] pl-4 text-base text-ink-soft">{block.text}</p>
    )
  }
  return <p className="mt-4 text-base leading-relaxed text-ink-soft">{block.text}</p>
}

export function BlogPostPage() {
  const { slug = "" } = useParams()
  const post = getBlogPost(slug)
  if (!post) return <Navigate to="/blog" replace />

  const path = blogPath(post.slug)
  const url = absoluteUrl(path)
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      datePublished: post.published,
      dateModified: post.updated,
      mainEntityOfPage: url,
      author: {
        "@type": "Organization",
        name: site.legalName,
        url: absoluteUrl("/about"),
      },
      publisher: {
        "@type": "Organization",
        name: site.legalName,
        logo: {
          "@type": "ImageObject",
          url: absoluteUrl("/zebriyo-icon.png"),
        },
      },
      about: post.category,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
        { "@type": "ListItem", position: 2, name: "Blog", item: absoluteUrl("/blog") },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ]

  return (
    <>
      <Seo
        title={`${post.title} | Zebriyo`}
        description={post.description}
        path={path}
        keywords={post.keywords}
        jsonLd={jsonLd}
      />
      <Reveal className="wrap pb-6 pt-10 sm:pt-12">
        <SectionLabel>{post.category}</SectionLabel>
        <p className="mt-3 text-sm text-muted">
          <Link className="link-draw" to="/blog">
            Blog
          </Link>
          {" · "}
          Updated {post.updated} · By {site.legalName}
        </p>
        <h1 className="mt-4 max-w-[22ch] font-serif text-[clamp(2.1rem,4.5vw,3.6rem)] leading-[0.96] tracking-[-0.03em]">
          {post.title}
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-soft">{post.excerpt}</p>
      </Reveal>
      <article className="wrap max-w-3xl pb-10">
        {post.sections.map((block, i) => (
          <SectionBlock key={`${block.type}-${i}`} block={block} />
        ))}
        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-8 sm:flex-row">
          <Button href="/start" jelly>
            Talk to Zebriyo
          </Button>
          <Button href="/blog" variant="secondary">
            More guides
          </Button>
        </div>
      </article>
    </>
  )
}
