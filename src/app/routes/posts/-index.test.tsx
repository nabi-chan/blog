import { describe, expect, it } from 'vitest'
import { m } from '~/shared/i18n'
import { Route } from './index'

describe('/posts head', () => {
  it('OG 이미지 설명은 이미지(사이트 카드)의 글자와 같다', async () => {
    const head = await Route.options.head?.({ loaderData: { posts: [] } } as never)
    expect(head?.meta).toContainEqual({ property: 'og:image:alt', content: m.site_title() })
  })
})
