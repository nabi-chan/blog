import { describe, expect, it, vi } from 'vitest'
import { checkResponse, extractFontPreloads, extractFontUrls, extractMetaUrls, extractStylesheets, retryFailures, sitemapPosts } from './smoke'

const ok = { status: 200, location: null, body: '' }

describe('checkResponse', () => {
  it('기대한 상태 코드면 통과한다', () => {
    expect(checkResponse({ path: '/', status: 200 }, ok)).toEqual([])
  })

  it('상태 코드가 다르면 실패를 알린다', () => {
    expect(checkResponse({ path: '/', status: 200 }, { ...ok, status: 404 })).toEqual([
      '/: 상태 코드 200 기대, 실제 404',
    ])
  })

  it('있어야 할 문자열이 없으면 실패를 알린다', () => {
    expect(
      checkResponse({ path: '/', status: 200, contains: ['lang="ko"'] }, { ...ok, body: '<html lang="en">' }),
    ).toEqual(['/: "lang="ko"" 가 없습니다'])
  })

  it('없어야 할 문자열이 있으면 실패를 알린다', () => {
    expect(checkResponse({ path: '/', status: 200, notContains: ['secret'] }, { ...ok, body: 'secret' })).toEqual([
      '/: "secret" 가 있으면 안 됩니다',
    ])
  })

  it('3xx 끼리는 같은 리다이렉트로 보고 Location 끝부분을 비교한다', () => {
    expect(
      checkResponse({ path: '/en/', status: 307, location: '/en' }, { status: 308, location: 'http://x/en', body: '' }),
    ).toEqual([])
  })

  it('Location 이 다르면 실패를 알린다', () => {
    expect(
      checkResponse({ path: '/en/', status: 307, location: '/en' }, { status: 307, location: '/fr', body: '' }),
    ).toEqual(['/en/: Location 이 "/en" 으로 끝나야 합니다 (실제 /fr)'])
  })
})

describe('checkResponse 의 count', () => {
  it('문자열이 정확히 그 횟수만큼 있어야 한다', () => {
    const res = { status: 200, location: null, body: '<title>a</title><title>b</title>' }
    expect(checkResponse({ path: '/', status: 200, count: { '<title': 1 } }, res)).toEqual(['/: "<title" 가 1번 있어야 합니다 (실제 2번)'])
    expect(checkResponse({ path: '/', status: 200, count: { '<title': 2 } }, res)).toEqual([])
  })
})

describe('extractMetaUrls', () => {
  it('canonical·alternate 링크와 OG·Twitter 이미지 주소를 뽑고 본문 링크는 뽑지 않는다', () => {
    const html = [
      '<link rel="canonical" href="https://nabichan.me/261020"/>',
      '<link rel="alternate" hrefLang="en" href="https://nabichan.me/en/261020"/>',
      '<link rel="alternate" type="text/markdown" href="/261020.md"/>',
      '<link rel="alternate" type="application/rss+xml" title="eunsol" href="/rss.xml"/>',
      '<link rel="stylesheet" href="/assets/app.css"/>',
      '<meta property="og:image" content="https://nabichan.me/og/ko/261020.png"/>',
      '<meta name="twitter:image" content="https://nabichan.me/og/ko/261020.png"/>',
      '<a href="/posts">글</a>',
    ].join('')
    expect(extractMetaUrls(html)).toEqual([
      'https://nabichan.me/261020',
      'https://nabichan.me/en/261020',
      '/261020.md',
      '/rss.xml',
      'https://nabichan.me/og/ko/261020.png',
      'https://nabichan.me/og/ko/261020.png',
    ])
  })
})

describe('sitemapPosts', () => {
  it('sitemap 주소에서 글 slug 와 영어판이 있는지를 고른다', () => {
    const urls = [
      'https://nabichan.me/',
      'https://nabichan.me/en',
      'https://nabichan.me/posts',
      'https://nabichan.me/en/posts',
      'https://nabichan.me/261021-hello-world',
      'https://nabichan.me/261020',
      'https://nabichan.me/en/261020',
    ]
    expect(sitemapPosts(urls)).toEqual([
      { slug: '261021-hello-world', en: false },
      { slug: '261020', en: true },
    ])
  })

  it('글이 없으면 빈 배열이다', () => {
    expect(sitemapPosts(['https://nabichan.me/', 'https://nabichan.me/posts'])).toEqual([])
  })
})

describe('checkResponse 의 locationIncludes', () => {
  it('Location 에 문자열이 들어 있는지 본다', () => {
    const check = { path: '/admin', status: 302, locationIncludes: '.cloudflareaccess.com/cdn-cgi/access/login/' }
    expect(checkResponse(check, { status: 302, location: 'https://team.cloudflareaccess.com/cdn-cgi/access/login/x?a=1', body: '' })).toEqual([])
    expect(checkResponse(check, { status: 302, location: '/', body: '' })).toEqual([
      '/admin: Location 에 ".cloudflareaccess.com/cdn-cgi/access/login/" 이 있어야 합니다 (실제 /)',
    ])
  })
})

describe('checkResponse 의 responseHeaders', () => {
  it('응답 헤더 값이 같아야 하고, 빠지거나 다르면 실패를 낸다', () => {
    const check = { path: '/', status: 200, responseHeaders: { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' } }
    expect(checkResponse(check, { ...ok, headers: new Headers({ 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' }) })).toEqual([])
    expect(checkResponse(check, { ...ok, headers: new Headers({ 'referrer-policy': 'origin' }) })).toEqual([
      '/: X-Content-Type-Options 헤더가 "nosniff" 여야 합니다 (실제 없음)',
      '/: Referrer-Policy 헤더가 "no-referrer" 여야 합니다 (실제 origin)',
    ])
  })
})

describe('retryFailures', () => {
  const noWait = () => Promise.resolve()

  it('처음에 통과하면 다시 돌지 않는다', async () => {
    const run = vi.fn().mockResolvedValue([])
    const beforeRetry = vi.fn(noWait)
    await expect(retryFailures(run, { attempts: 5, beforeRetry })).resolves.toEqual([])
    expect(run).toHaveBeenCalledTimes(1)
    expect(beforeRetry).not.toHaveBeenCalled()
  })

  it('전파 중에 실패해도 다음 시도에서 통과하면 통과다', async () => {
    const run = vi.fn().mockResolvedValueOnce(['CSS /assets/app.css: 404']).mockResolvedValue([])
    const beforeRetry = vi.fn(noWait)
    await expect(retryFailures(run, { attempts: 5, beforeRetry })).resolves.toEqual([])
    expect(run).toHaveBeenCalledTimes(2)
    expect(beforeRetry).toHaveBeenCalledExactlyOnceWith(['CSS /assets/app.css: 404'])
  })

  it('끝까지 실패하면 마지막 시도의 실패를 돌려준다', async () => {
    const run = vi.fn().mockResolvedValueOnce(['첫 실패']).mockResolvedValueOnce(['둘째 실패']).mockResolvedValue(['마지막 실패'])
    await expect(retryFailures(run, { attempts: 3, beforeRetry: noWait })).resolves.toEqual(['마지막 실패'])
    expect(run).toHaveBeenCalledTimes(3)
  })

  it('attempts 가 1 이면 실패해도 다시 돌지 않는다', async () => {
    const run = vi.fn().mockResolvedValue(['실패'])
    const beforeRetry = vi.fn(noWait)
    await expect(retryFailures(run, { attempts: 1, beforeRetry })).resolves.toEqual(['실패'])
    expect(run).toHaveBeenCalledTimes(1)
    expect(beforeRetry).not.toHaveBeenCalled()
  })
})

describe('extractStylesheets', () => {
  it('stylesheet 링크의 주소만 문서 순서대로 고른다', () => {
    const html = '<link rel="preload" href="/fonts/a.woff2"/><link rel="stylesheet" href="/assets/app-abc.css"/><link href="/assets/b.css" rel="stylesheet">'
    expect(extractStylesheets(html)).toEqual(['/assets/app-abc.css', '/assets/b.css'])
  })
})

describe('extractFontPreloads', () => {
  it('as="font" 인 preload 링크의 주소만 고른다', () => {
    const html = '<link rel="preload" as="font" type="font/woff2" href="/assets/a-1.woff2" crossorigin="anonymous"/><link rel="preload" as="image" href="/og.png"/><link rel="stylesheet" href="/assets/app.css"/>'
    expect(extractFontPreloads(html)).toEqual(['/assets/a-1.woff2'])
  })
})

describe('extractFontUrls', () => {
  it('CSS 의 woff2 주소를 따옴표와 상관없이 고른다', () => {
    const css = "@font-face{src:url(/assets/a-1.woff2) format('woff2')}@font-face{src:url(\"/assets/b-2.woff2\")}@font-face{src:url('data:font/woff2;base64,AAAA')}.x{background:url(/a.png)}"
    expect(extractFontUrls(css)).toEqual(['/assets/a-1.woff2', '/assets/b-2.woff2', 'data:font/woff2;base64,AAAA'])
  })
})
