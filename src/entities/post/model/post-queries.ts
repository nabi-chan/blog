import type { Locale } from '~/shared/i18n'
import type { TocItem } from '../markdown/rehype-toc'
import type { Glossary, GlossaryEntry } from '../markdown/remark-term'
import type { SeriesRef } from '../source/series'
import { type PostIndex, type PostMeta, collectCategories } from './post-index'

export type CategoryRef = { key: string; label: string }
export type CategoryLabels = Array<{ key: string; ko: string; en: string }>
export type SeriesLabels = Array<{ key: string; ko: string; en: string }>
// 글 화면의 시리즈 표시. posts 는 그 언어로 보이는 글만 order 순으로, current 는 지금 글의 posts 안 위치(0부터)다
export type SeriesNav = { title: string; posts: Array<{ slug: string; title: string }>; current: number }

export function categoryRefs(keys: string[], locale: Locale, labels: CategoryLabels): CategoryRef[] {
  const table = new Map(labels.map((label) => [label.key, label]))
  return keys.map((key) => ({ key, label: table.get(key)?.[locale] ?? key }))
}

export type PostBody = { html: string; toc: TocItem[]; terms: string[] }
// 글 원문(이미지 경로를 절대 URL 로 바꾼 Markdown)과 단어 수
export type PostSource = { markdown: string; wordCount: number }
// 글 페이지 메타에만 쓰는 검색 제목·키워드. 목록 데이터(PostMeta)에는 싣지 않는다
export type PostSeo = { seoTitle: string; keywords: string[] }
export type FeedItem = { post: PostMeta; categories: CategoryRef[]; html: string; markdown: string }
export type BodyKey = `${Locale}/${string}`
export type PostPage = {
  post: PostMeta
  available: Locale[]
  categories: CategoryRef[]
  html: string
  toc: TocItem[]
  terms: Record<string, GlossaryEntry>
  wordCount: number
  seoTitle: string
  keywords: string[]
  series: SeriesNav | null
}

export type LobbyIntro = { html: string; terms: Record<string, GlossaryEntry> }

export type PostQueries = {
  listPosts(locale: Locale): { posts: PostMeta[]; categories: CategoryRef[] }
  getPostPage(locale: Locale, slug: string): PostPage | null
  getLobbyIntro(locale: Locale): LobbyIntro | null
  // RSS·llms 용. draft 를 빼고 날짜 내림차순
  listFeed(locale: Locale): FeedItem[]
  // 글별 .md 원문. 없거나 draft 면 null
  getMarkdown(locale: Locale, slug: string): string | null
}

// 서버 함수가 쓰는 조회 로직. Content Collections 데이터는 posts.server.ts 가 넣어 준다
export function createPostQueries(input: {
  index: PostIndex
  categoryLabels: CategoryLabels
  bodies: ReadonlyMap<BodyKey, PostBody>
  sources: ReadonlyMap<BodyKey, PostSource>
  seo: ReadonlyMap<BodyKey, PostSeo>
  glossary: Glossary
  intros: ReadonlyMap<Locale, PostBody>
  // 시리즈가 있는 글만 들어 있다. 목록 데이터(PostMeta)에는 싣지 않는다
  series: ReadonlyMap<BodyKey, SeriesRef>
  seriesLabels: SeriesLabels
}): PostQueries {
  // 본문에서 쓴 용어의 그 언어 정의만 내려보낸다 (툴팁용)
  const termsFor = (keys: string[], locale: Locale) =>
    Object.fromEntries(keys.map((key) => [key, input.glossary[key][locale]]))

  const lookup = <T>(map: ReadonlyMap<BodyKey, T>, locale: Locale, slug: string): T => {
    const value = map.get(`${locale}/${slug}`)
    if (value === undefined) throw new Error(`${locale}/${slug}: 글 메타는 있는데 본문이나 원문이 없습니다`)
    return value
  }

  // 그 언어의 공개 목록에서 같은 시리즈 글을 order 순으로 모은다. 프로덕션 목록에는 draft 가 없고 en 목록에는 번역 있는 글만 있어서,
  // 보이지 않는 글은 제목도 개수도 드러나지 않는다. 보이는 글이 2편 미만이면 시리즈를 보이지 않는다
  const seriesFor = (locale: Locale, slug: string): SeriesNav | null => {
    const ref = input.series.get(`${locale}/${slug}`)
    if (!ref) return null
    const members = input.index
      .list(locale)
      .flatMap((post) => {
        const other = input.series.get(`${locale}/${post.slug}`)
        return other?.key === ref.key ? [{ post, order: other.order }] : []
      })
      .sort((a, b) => a.order - b.order)
    if (members.length < 2) return null
    return {
      title: input.seriesLabels.find((label) => label.key === ref.key)?.[locale] ?? ref.key,
      posts: members.map(({ post }) => ({ slug: post.slug, title: post.title })),
      current: members.findIndex(({ post }) => post.slug === slug),
    }
  }

  return {
    listPosts: (locale) => {
      const posts = input.index.list(locale)
      return { posts, categories: categoryRefs(collectCategories(posts), locale, input.categoryLabels) }
    },
    getPostPage: (locale, slug) => {
      const post = input.index.get(locale, slug)
      if (!post) return null
      const body = lookup(input.bodies, locale, slug)
      return {
        post,
        available: input.index.locales(slug),
        categories: categoryRefs(post.categories, locale, input.categoryLabels),
        html: body.html,
        toc: body.toc,
        terms: termsFor(body.terms, locale),
        wordCount: lookup(input.sources, locale, slug).wordCount,
        ...lookup(input.seo, locale, slug),
        series: seriesFor(locale, slug),
      }
    },
    getLobbyIntro: (locale) => {
      const intro = input.intros.get(locale)
      return intro ? { html: intro.html, terms: termsFor(intro.terms, locale) } : null
    },
    listFeed: (locale) =>
      input.index
        .list(locale)
        .filter((post) => !post.draft)
        .map((post) => ({
          post,
          categories: categoryRefs(post.categories, locale, input.categoryLabels),
          html: lookup(input.bodies, locale, post.slug).html,
          markdown: lookup(input.sources, locale, post.slug).markdown,
        })),
    getMarkdown: (locale, slug) => {
      const post = input.index.get(locale, slug)
      if (!post || post.draft) return null
      return lookup(input.sources, locale, slug).markdown
    },
  }
}
