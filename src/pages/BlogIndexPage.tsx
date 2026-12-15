import { Link } from "react-router-dom"
import { Reveal } from "../components/motion"
import { SectionLabel } from "../components/SectionLabel"
import { Seo } from "../components/Seo"
import { absoluteUrl } from "../data/seo"
import { blogPath, blogPosts } from "../data/blog"
import { site } from "../data/site"

const TITLE = "Zebriyo Blog | Guides on websites, marketing & custom software"
const DESCRIPTION =
  "Practical guides from Zebriyo Digital Solutions (Bengaluru): website makers, digital marketing agencies, and custom software builders in India — written for buyers, with clear authorship."

function jsonLd() {
  const url = absoluteUrl("/blog")
  return [
    {
      "@context": "https://schema.org",
      "@type": "Blog",
      name: TITLE,
      url,
      description: DESCRIPTION,
      publisher: {
        "@type": "Organization",
        name: site.legalName,
        url: absoluteUrl("/"),
        brand: { "@type": "Brand", name: site.name },
      },
      blogPost: blogPosts.map((post) => ({
        "@type": "BlogPosting",
        headline: post.title,
        url: absoluteUrl(blogPath(post.slug)),
        datePublished: post.published,
        dateModified: post.updated,
      })),
    },
  ]
}

export function BlogIndexPage() {
  return (
    <>
      <Seo title={TITLE} description={DESCRIPTION} path="/blog" jsonLd={jsonLd()} />
      <Reveal className="wrap pb-6 pt-10 sm:pt-12">
        <SectionLabel>Blog</SectionLabel>
        <h1 className="mt-4 max-w-[20ch] font-serif text-[clamp(2.4rem,5vw,4rem)] leading-[0.95] tracking-[-0.03em]">
          Guides for Indian businesses choosing digital partners.
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-ink-soft">
          Written by {site.legalName} ({site.city}). People-first explainers — not thin “top 10” doorway pages. We
          disclose when Zebriyo is a product option.
        </p>
      </Reveal>
      <section className="wrap pb-16">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {blogPosts.map((post) => (
            <li key={post.slug} className="border-t border-line pt-5">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">{post.category}</p>
              <h2 className="mt-2 font-serif text-xl leading-snug tracking-[-0.02em]">
                <Link className="link-draw text-ink hover:text-ink" to={blogPath(post.slug)}>
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm text-ink-soft">{post.excerpt}</p>
              <p className="mt-3 text-xs text-muted">Updated {post.updated}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
