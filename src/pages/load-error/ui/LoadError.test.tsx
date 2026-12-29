import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet, RouterProvider } from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { m } from '~/shared/i18n'
import { LoadError } from './LoadError'

describe('LoadError', () => {
  it('제목, 안내, 다시 시도 버튼을 낸다', async () => {
    const root = createRootRoute({ component: Outlet })
    const index = createRoute({ getParentRoute: () => root, path: '/', component: LoadError })
    const router = createRouter({ routeTree: root.addChildren([index]), history: createMemoryHistory({ initialEntries: ['/'] }) })
    await router.load()
    const html = renderToStaticMarkup(<RouterProvider router={router as never} />)
    expect(html).toContain(`<h1 class="display">${m.load_error_title()}</h1>`)
    expect(html).toContain(m.load_error_description())
    expect(html).toContain(`<button type="button">${m.load_error_retry()}</button>`)
  })
})
