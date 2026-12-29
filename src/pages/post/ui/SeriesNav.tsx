import { Link } from '@tanstack/react-router'
import type { SeriesNav as SeriesNavData } from '~/entities/post'
import { m } from '~/shared/i18n'

// 본문 위: 시리즈 이름, 지금 위치, 글 목록. 지금 글은 링크가 아니고 aria-current 로 표시한다
export function SeriesNav({ series }: { series: SeriesNavData }) {
  const { title, posts, current } = series
  return (
    <nav className="series" aria-label={m.series_label()}>
      <p className="series-position">
        {m.series_label()} · {m.series_position({ current: current + 1, total: posts.length })}
      </p>
      <p className="series-title">{title}</p>
      <ol className="series-list">
        {posts.map((post, index) => (
          <li key={post.slug}>
            {index === current ? (
              <span aria-current="page">{post.title}</span>
            ) : (
              <Link to="/$slug" params={{ slug: post.slug }}>
                {post.title}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

// 본문 아래: 이전 글·다음 글. 없는 쪽은 비운다
export function SeriesPager({ series }: { series: SeriesNavData }) {
  const previous = series.posts[series.current - 1]
  const next = series.posts[series.current + 1]
  return (
    <nav className="series-pager" aria-label={m.series_pager_label()}>
      {previous && (
        <Link to="/$slug" params={{ slug: previous.slug }} rel="prev" className="series-pager-link series-pager-previous">
          <span className="series-pager-label">{m.series_previous()}</span>
          <span className="series-pager-title">{previous.title}</span>
        </Link>
      )}
      {next && (
        <Link to="/$slug" params={{ slug: next.slug }} rel="next" className="series-pager-link series-pager-next">
          <span className="series-pager-label">{m.series_next()}</span>
          <span className="series-pager-title">{next.title}</span>
        </Link>
      )}
    </nav>
  )
}
