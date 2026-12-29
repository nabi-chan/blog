import { hmacHex, sha256Hex } from '~/shared/lib/crypto'
import { type ApiContext, apiError, json, readJson } from '~/shared/api/index.server'
import type { ViewCountsDto } from '~/shared/api'

const KST_OFFSET_MS = 9 * 60 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

export function kstDay(date: Date): string {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10)
}

// 그날의 솔트(HMAC(시크릿, 날짜)) + IP + UA 의 해시. 솔트가 매일 바뀌어 날짜를 넘어 추적할 수 없다 (스펙 4.8)
export async function visitorKey(secret: string, day: string, ip: string, userAgent: string): Promise<string> {
  return sha256Hex(`${await hmacHex(secret, day)}|${ip}|${userAgent}`)
}

// 같은 네트워크로 묶을 주소. IPv6 는 한 회선이 /64 를 통째로 받아 주소를 마음대로 바꿀 수 있어서 앞 네 덩어리만 쓴다
export function networkOf(ip: string): string {
  if (!ip.includes(':')) return ip
  const [head = '', tail] = ip.toLowerCase().split('::')
  const groups = (part: string) => part.split(':').filter(Boolean)
  const front = groups(head)
  const back = tail === undefined ? [] : groups(tail)
  const zeros = Array.from({ length: Math.max(0, 8 - front.length - back.length) }, () => '0')
  return [...front, ...zeros, ...back].slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')
}

const BOT_PATTERN = /bot|crawl|spider|slurp|preview|headless|lighthouse|python-requests|curl|wget|httpclient|facebookexternalhit|embedly/i

export function isBotUserAgent(userAgent: string): boolean {
  return userAgent === '' || BOT_PATTERN.test(userAgent)
}

// 사이트 방문도 글과 같은 view_dedupe 로 하루 1회만 센다. 글 slug(YYMMDD…)와 겹치지 않는 키를 쓴다
const SITE_KEY = '*'
// 네트워크 하나에서 하루에 새로 세는 방문자 수. UA 만 바꿔 보내면 매번 새 방문자가 되어 조회수가 오르고,
// 요청마다 D1 에 여섯 행까지 써서 무료 쓰기 한도(하루 10만 행)까지 채운다. 상한을 넘으면 봇처럼 지금 수만 돌려준다
export const NETWORK_DAILY_VISITORS = 30
const networkKey = (network: string) => `net:${network}`

const admitted = 'EXISTS (SELECT 1 FROM view_dedupe WHERE day = ?1 AND slug = ?4 AND visitor = ?3)'
const firstVisitToday = `NOT EXISTS (SELECT 1 FROM view_dedupe WHERE day = ?1 AND slug = ?2 AND visitor = ?3) AND ${admitted}`

// 네트워크마다 센 방문자를 같은 표에 적는다. 자리가 남았을 때만 들어가고, 뒤 문장은 여기에 있는 방문자만 센다
const admit = (db: D1Database, day: string, visitor: string, network: string) =>
  db
    .prepare(
      `INSERT OR IGNORE INTO view_dedupe(day, slug, visitor)
       SELECT ?1, ?2, ?3 WHERE (SELECT COUNT(*) FROM view_dedupe WHERE day = ?1 AND slug = ?2) < ?4`,
    )
    .bind(day, network, visitor, NETWORK_DAILY_VISITORS)

// 오늘 처음 온 방문자일 때만 올린다. 판정 행(view_dedupe)은 이 문장들 뒤에 넣어야 한다
const countVisit = (db: D1Database, key: string, day: string, visitor: string, network: string) => [
  db.prepare(`INSERT INTO site_views(id, count) SELECT 1, 1 WHERE ${firstVisitToday} ON CONFLICT(id) DO UPDATE SET count = count + 1`).bind(day, key, visitor, network),
  db
    .prepare(`INSERT INTO site_daily_views(day, count) SELECT ?1, 1 WHERE ${firstVisitToday} ON CONFLICT(day) DO UPDATE SET count = count + 1`)
    .bind(day, key, visitor, network),
]
const countPostView = (db: D1Database, slug: string, day: string, visitor: string, network: string) =>
  db
    .prepare(`INSERT INTO post_views(slug, count) SELECT ?2, 1 WHERE ${firstVisitToday} ON CONFLICT(slug) DO UPDATE SET count = count + 1`)
    .bind(day, slug, visitor, network)
const markSeen = (db: D1Database, key: string, day: string, visitor: string, network: string) =>
  db.prepare(`INSERT OR IGNORE INTO view_dedupe(day, slug, visitor) SELECT ?1, ?2, ?3 WHERE ${admitted}`).bind(day, key, visitor, network)

const siteCount = (db: D1Database) => db.prepare('SELECT count FROM site_views WHERE id = 1')
const dailyCount = (db: D1Database, day: string) => db.prepare('SELECT count FROM site_daily_views WHERE day = ?1').bind(day)
const postCount = (db: D1Database, slug: string) => db.prepare('SELECT count FROM post_views WHERE slug = ?1').bind(slug)

const countOf = (result: D1Result<{ count: number }> | undefined) => result?.results[0]?.count ?? 0

// 한 batch(트랜잭션)로 판정·기록·조회를 한다. batch 안에서는 앞 문장의 changes 를 볼 수 없어서
// "오늘 처음 온 방문자"인지는 SQL 의 NOT EXISTS 로 판정한다 (스펙 4.8). 사이트·글 모두 방문자 하루 1회다 [은솔]
export async function recordView(db: D1Database, input: { slug?: string; day: string; visitor: string; network: string }): Promise<ViewCountsDto> {
  const { slug, day, visitor } = input
  const network = networkKey(input.network)
  const site = [...countVisit(db, SITE_KEY, day, visitor, network), markSeen(db, SITE_KEY, day, visitor, network), siteCount(db), dailyCount(db, day)]
  if (slug === undefined) {
    const results = await db.batch<{ count: number }>([admit(db, day, visitor, network), ...site])
    return { site: countOf(results[4]), today: countOf(results[5]) }
  }
  const results = await db.batch<{ count: number }>([
    admit(db, day, visitor, network),
    countPostView(db, slug, day, visitor, network),
    markSeen(db, slug, day, visitor, network),
    ...site,
    postCount(db, slug),
  ])
  return { site: countOf(results[6]), today: countOf(results[7]), post: countOf(results[8]) }
}

export async function readViews(db: D1Database, day: string, slug?: string): Promise<ViewCountsDto> {
  const [total, today, post] = await db.batch<{ count: number }>([
    siteCount(db),
    dailyCount(db, day),
    ...(slug === undefined ? [] : [postCount(db, slug)]),
  ])
  return slug === undefined ? { site: countOf(total), today: countOf(today) } : { site: countOf(total), today: countOf(today), post: countOf(post) }
}

// 오늘·어제 기록만 남긴다. 날짜가 바뀌는 순간에 걸친 요청도 중복 판정이 되게 하루를 더 둔다
export async function pruneViews(db: D1Database, now: Date): Promise<number> {
  const result = await db.prepare('DELETE FROM view_dedupe WHERE day < ?1').bind(kstDay(new Date(now.getTime() - DAY_MS))).run()
  return result.meta.changes
}

export async function handleRecordView(request: Request, ctx: ApiContext): Promise<Response> {
  const body = await readJson(request)
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return apiError(400, 'invalid_input')
  const slug = (body as { slug?: unknown }).slug
  if (slug !== undefined && typeof slug !== 'string') return apiError(400, 'invalid_input')
  if (slug !== undefined && !ctx.postExists(slug)) return apiError(404, 'not_found')
  const day = kstDay(ctx.now())
  if (isBotUserAgent(ctx.userAgent)) return json(200, await readViews(ctx.db, day, slug))
  const visitor = await visitorKey(ctx.viewSalt, day, ctx.ip, ctx.userAgent)
  // UA 를 뺀 같은 해시다. 원본 주소는 저장하지 않는다
  const network = await visitorKey(ctx.viewSalt, day, networkOf(ctx.ip), '')
  return json(200, await recordView(ctx.db, { slug, day, visitor, network }))
}
