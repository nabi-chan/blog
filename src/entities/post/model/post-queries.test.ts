import type { Locale } from '~/shared/i18n'
import { describe, expect, it } from 'vitest'
import { type PostMeta, createPostIndex } from './post-index'
import { type BodyKey, type PostBody, type PostSeo, type PostSource, categoryRefs, createPostQueries } from './post-queries'
import type { SeriesRef } from '../source/series'

const meta = (slug: string, locale: PostMeta['locale'], date: string, categories: string[]): PostMeta => ({
  slug,
  locale,
  title: slug,
  description: slug,
  date,
  categories,
  draft: false,
})

const idx = createPostIndex(
  [meta('both', 'ko', '2026-03-01T00:00:00+09:00', ['a', 'b']), meta('ko-only', 'ko', '2026-05-01T00:00:00+09:00', ['b'])],
  [meta('both', 'en', '2026-03-01T00:00:00+09:00', ['a', 'b'])],
)
const labels = [{ key: 'a', ko: '에이', en: 'A' }]
const bodies = new Map<BodyKey, PostBody>([
  ['ko/both', { html: '<p>ko</p>', toc: [], terms: [] }],
  ['en/both', { html: '<p>en</p>', toc: [], terms: ['hydration'] }],
  ['ko/ko-only', { html: '<p>ko only</p>', toc: [], terms: [] }],
])
const sources = new Map<BodyKey, PostSource>([
  ['ko/both', { markdown: 'ko md', wordCount: 3 }],
  ['en/both', { markdown: 'en md', wordCount: 2 }],
  ['ko/ko-only', { markdown: 'ko only md', wordCount: 5 }],
])
const seo = new Map<BodyKey, PostSeo>([
  ['ko/both', { seoTitle: 'ko 검색 제목', keywords: ['ko 키워드'] }],
  ['en/both', { seoTitle: 'en search title', keywords: ['en keyword', 'second'] }],
  ['ko/ko-only', { seoTitle: 'ko only 검색 제목', keywords: ['k'] }],
])
const intros = new Map<Locale, PostBody>([['ko', { html: '<p>소개</p>', toc: [], terms: ['hydration'] }]])
const glossary = {
  hydration: { ko: { name: '하이드레이션', definition: '정의 ko' }, en: { name: 'Hydration', definition: 'def en' } },
}
const noSeries = { series: new Map(), seriesLabels: [] }

describe('categoryRefs', () => {
  it('언어별 라벨을 붙이고, 표에 없으면 키를 라벨로 쓴다', () => {
    expect(categoryRefs(['a', 'b'], 'ko', labels)).toEqual([
      { key: 'a', label: '에이' },
      { key: 'b', label: 'b' },
    ])
    expect(categoryRefs(['a'], 'en', labels)).toEqual([{ key: 'a', label: 'A' }])
  })
})

describe('createPostQueries', () => {
  it('listPosts 는 그 언어 글과 카테고리 라벨을 돌려준다', () => {
    const q = createPostQueries({ index: idx, categoryLabels: labels, bodies, sources, seo, glossary, intros, ...noSeries })
    expect(q.listPosts('en')).toEqual({
      posts: idx.list('en'),
      categories: [
        { key: 'a', label: 'A' },
        { key: 'b', label: 'b' },
      ],
    })
  })

  it('listPosts 의 글에는 검색 제목·키워드가 없다 (목록 데이터에 싣지 않는다)', () => {
    const q = createPostQueries({ index: idx, categoryLabels: labels, bodies, sources, seo, glossary, intros, ...noSeries })
    for (const post of q.listPosts('ko').posts) {
      expect(post).not.toHaveProperty('seoTitle')
      expect(post).not.toHaveProperty('keywords')
    }
  })
})

describe('getPostPage', () => {
  const q = createPostQueries({ index: idx, categoryLabels: labels, bodies, sources, seo, glossary, intros, ...noSeries })

  it('글 메타·있는 언어·카테고리·본문을 돌려준다', () => {
    expect(q.getPostPage('en', 'both')).toEqual({
      post: idx.get('en', 'both'),
      available: ['ko', 'en'],
      categories: [
        { key: 'a', label: 'A' },
        { key: 'b', label: 'b' },
      ],
      html: '<p>en</p>',
      toc: [],
      terms: { hydration: { name: 'Hydration', definition: 'def en' } },
      wordCount: 2,
      seoTitle: 'en search title',
      keywords: ['en keyword', 'second'],
      series: null,
    })
  })

  it('본문에 용어가 없으면 빈 정의 목록이다', () => {
    expect(q.getPostPage('ko', 'ko-only')?.terms).toEqual({})
  })

  it('그 언어로 없는 글은 null 이다', () => {
    expect(q.getPostPage('en', 'ko-only')).toBeNull()
    expect(q.getPostPage('ko', 'nope')).toBeNull()
  })

  it('메타는 있는데 본문이 없으면 데이터 오류로 던진다', () => {
    expect(() => createPostQueries({ index: idx, categoryLabels: labels, bodies: new Map(), sources, seo, glossary, intros, ...noSeries }).getPostPage('ko', 'both')).toThrow(
      /본문이나 원문이 없습니다/,
    )
    expect(() => createPostQueries({ index: idx, categoryLabels: labels, bodies, sources: new Map(), seo, glossary, intros, ...noSeries }).getPostPage('ko', 'both')).toThrow(
      /본문이나 원문이 없습니다/,
    )
  })
})

describe('getPostPage 의 시리즈', () => {
  // ko: s1·s2·s3 은 hermes 시리즈(맵에는 order 를 섞어 넣음), solo 는 혼자인 시리즈, plain 은 시리즈 없음
  // en: s2 와 solo 만 번역이 있다
  const post = (slug: string, locale: PostMeta['locale'], day: string) => ({ ...meta(slug, locale, `2026-0${day}T00:00:00+09:00`, []), title: `${locale} ${slug}` })
  const seriesIdx = createPostIndex(
    [post('s1', 'ko', '1-01'), post('s2', 'ko', '2-01'), post('s3', 'ko', '3-01'), post('solo', 'ko', '4-01'), post('plain', 'ko', '5-01')],
    [post('s2', 'en', '2-01'), post('solo', 'en', '4-01')],
  )
  const keys: BodyKey[] = ['ko/s1', 'ko/s2', 'ko/s3', 'ko/solo', 'ko/plain', 'en/s2', 'en/solo']
  const q = createPostQueries({
    index: seriesIdx,
    categoryLabels: labels,
    bodies: new Map(keys.map((key) => [key, { html: '', toc: [], terms: [] }])),
    sources: new Map(keys.map((key) => [key, { markdown: '', wordCount: 0 }])),
    seo: new Map(keys.map((key) => [key, { seoTitle: key, keywords: [key] }])),
    glossary,
    intros,
    series: new Map<BodyKey, SeriesRef>([
      ['ko/s1', { key: 'hermes', order: 1 }],
      ['ko/s3', { key: 'hermes', order: 3 }],
      ['ko/s2', { key: 'hermes', order: 2 }],
      ['en/s2', { key: 'hermes', order: 2 }],
      ['ko/solo', { key: 'unlabeled', order: 1 }],
      ['en/solo', { key: 'unlabeled', order: 1 }],
    ]),
    seriesLabels: [{ key: 'hermes', ko: '헤르메스 비서', en: 'Hermes assistant' }],
  })

  it('보이는 글을 order 순으로 모으고 지금 글의 위치를 돌려준다', () => {
    expect(q.getPostPage('ko', 's2')?.series).toEqual({
      title: '헤르메스 비서',
      posts: [
        { slug: 's1', title: 'ko s1' },
        { slug: 's2', title: 'ko s2' },
        { slug: 's3', title: 'ko s3' },
      ],
      current: 1,
    })
    expect(q.getPostPage('ko', 's3')?.series?.current).toBe(2)
  })

  it('시리즈가 없거나, 그 언어로 보이는 글이 2편 미만이면 null 이다', () => {
    expect(q.getPostPage('ko', 'plain')?.series).toBeNull()
    expect(q.getPostPage('ko', 'solo')?.series).toBeNull()
    // en 에는 s2 만 번역이 있어 혼자다. s1·s3 의 제목이 새지 않는다
    expect(q.getPostPage('en', 's2')?.series).toBeNull()
  })

  it('표시 이름이 없으면 키를 이름으로 쓴다', () => {
    const solo = createPostQueries({
      index: createPostIndex([post('a', 'ko', '1-01'), post('b', 'ko', '2-01')], []),
      categoryLabels: labels,
      bodies: new Map([['ko/a', { html: '', toc: [], terms: [] }]]),
      sources: new Map([['ko/a', { markdown: '', wordCount: 0 }]]),
      seo: new Map([['ko/a', { seoTitle: 'a', keywords: ['a'] }]]),
      glossary,
      intros,
      series: new Map<BodyKey, SeriesRef>([
        ['ko/a', { key: 'unlabeled', order: 1 }],
        ['ko/b', { key: 'unlabeled', order: 2 }],
      ]),
      seriesLabels: [],
    })
    expect(solo.getPostPage('ko', 'a')?.series?.title).toBe('unlabeled')
  })
})

describe('getLobbyIntro', () => {
  const q = createPostQueries({ index: idx, categoryLabels: labels, bodies, sources, seo, glossary, intros, ...noSeries })

  it('그 언어 소개글 HTML 과 쓴 용어의 정의를 돌려준다', () => {
    expect(q.getLobbyIntro('ko')).toEqual({
      html: '<p>소개</p>',
      terms: { hydration: { name: '하이드레이션', definition: '정의 ko' } },
    })
  })

  it('소개글이 없으면 null 이다', () => {
    expect(q.getLobbyIntro('en')).toBeNull()
  })
})

describe('listFeed / getMarkdown', () => {
  const draftIdx = createPostIndex(
    [...idx.list('ko'), { ...meta('draft', 'ko', '2026-06-01T00:00:00+09:00', []), draft: true }],
    idx.list('en'),
  )
  const q = createPostQueries({
    index: draftIdx,
    categoryLabels: labels,
    bodies: new Map([...bodies, ['ko/draft', { html: '<p>d</p>', toc: [], terms: [] }]]),
    sources: new Map([...sources, ['ko/draft', { markdown: 'draft md', wordCount: 1 }]]),
    seo,
    glossary,
    intros,
    ...noSeries,
  })

  it('listFeed 는 draft 를 빼고 날짜 내림차순으로 본문·원문·카테고리를 돌려준다', () => {
    expect(q.listFeed('ko').map((item) => [item.post.slug, item.html, item.markdown])).toEqual([
      ['ko-only', '<p>ko only</p>', 'ko only md'],
      ['both', '<p>ko</p>', 'ko md'],
    ])
    expect(q.listFeed('ko')[1].categories).toEqual([
      { key: 'a', label: '에이' },
      { key: 'b', label: 'b' },
    ])
  })

  it('en 피드에는 번역 있는 글만 있다', () => {
    expect(q.listFeed('en').map((item) => item.post.slug)).toEqual(['both'])
  })

  it('getMarkdown 은 없는 글·번역 없는 글·draft 에서 null 이다', () => {
    expect(q.getMarkdown('ko', 'both')).toBe('ko md')
    expect(q.getMarkdown('en', 'ko-only')).toBeNull()
    expect(q.getMarkdown('ko', 'draft')).toBeNull()
    expect(q.getMarkdown('ko', 'nope')).toBeNull()
  })

  it('getPostPage 는 단어 수를 같이 돌려준다', () => {
    expect(q.getPostPage('ko', 'ko-only')?.wordCount).toBe(5)
  })
})
