import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LanguageMenu } from './LanguageMenu'

async function render(url: string): Promise<string> {
  const root = createRootRoute({ component: LanguageMenu })
  const posts = createRoute({ getParentRoute: () => root, path: '/posts' })
  const router = createRouter({ routeTree: root.addChildren([posts]), history: createMemoryHistory({ initialEntries: [url] }) })
  await router.load()
  return renderToStaticMarkup(<RouterProvider router={router as never} />)
}

describe('LanguageMenu', () => {
  it('언어마다 같은 화면의 링크를 낸다', async () => {
    const html = await render('/posts')
    expect(html).toContain('href="/posts"')
    expect(html).toContain('href="/en/posts"')
  })

  it('쿼리가 있는 주소로 열어도 첫 렌더는 프리렌더한 HTML 과 같다 (쿼리는 hydration 뒤에 붙는다)', async () => {
    expect(await render('/posts?category=network')).toBe(await render('/posts'))
  })
})
