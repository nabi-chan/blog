import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { ATTEMPT_LIMITS, ATTEMPT_WINDOW_SECONDS, pruneAttempts, releaseAttempt, reserveAttempt } from './attempts.server'
import { createTestDb } from './test-utils'

let db: D1Database
let dispose: () => Promise<void>

beforeAll(async () => {
  ;({ db, dispose } = await createTestDb())
})
afterAll(() => dispose())
beforeEach(async () => {
  await db.prepare('DELETE FROM attempts').run()
})

// 10분 창의 시작 시각. 창 안에서 시간이 흘러도 같은 창이다
const WINDOW_START = new Date(Math.floor(Date.UTC(2026, 9, 20, 3) / 1000 / ATTEMPT_WINDOW_SECONDS) * ATTEMPT_WINDOW_SECONDS * 1000)
const later = (seconds: number) => new Date(WINDOW_START.getTime() + seconds * 1000)

const countOf = (key: string) => db.prepare('SELECT count FROM attempts WHERE key = ?1').bind(key).first<number>('count')

describe('비밀번호 실패 시도 제한', () => {
  it('한도는 방문자 5회, 댓글 10회, 창은 10분이다', () => {
    expect(ATTEMPT_LIMITS).toEqual({ visitor: 5, comment: 10 })
    expect(ATTEMPT_WINDOW_SECONDS).toBe(600)
  })

  it('한도까지만 세고, 한도에 닿으면 제한한다', async () => {
    for (let count = 1; count <= 5; count++) expect(await reserveAttempt(db, [{ key: 'v', max: 5 }], later(count))).toBe(true)
    expect(await reserveAttempt(db, [{ key: 'v', max: 5 }], later(6))).toBe(false)
    expect(await countOf('v')).toBe(5)
  })

  it('동시에 와도 한도만큼만 통과한다', async () => {
    const results = await Promise.all(Array.from({ length: 20 }, () => reserveAttempt(db, [{ key: 'v', max: 5 }], later(1))))
    expect(results.filter(Boolean)).toHaveLength(5)
  })

  it('다음 창에서는 풀리고 1부터 센다', async () => {
    for (let count = 0; count < 5; count++) await reserveAttempt(db, [{ key: 'v', max: 5 }], later(count))
    expect(await reserveAttempt(db, [{ key: 'v', max: 5 }], later(ATTEMPT_WINDOW_SECONDS))).toBe(true)
    expect(await countOf('v')).toBe(1)
  })

  it('키 여러 개 중 하나만 한도에 닿아도 제한하고, 다른 키는 세지 않는다', async () => {
    for (let count = 0; count < 10; count++) await reserveAttempt(db, [{ key: 'comment:c1', max: 10 }], later(count))
    const keys = [
      { key: 'visitor:a', max: 5 },
      { key: 'comment:c1', max: 10 },
    ]
    expect(await reserveAttempt(db, keys, later(20))).toBe(false)
    expect(await countOf('visitor:a')).toBe(0)
    expect(await countOf('comment:c1')).toBe(10)
  })

  it('releaseAttempt 는 같은 창에서 센 것만 되돌리고 0 아래로 내리지 않는다', async () => {
    await reserveAttempt(db, [{ key: 'v', max: 5 }], later(1))
    await releaseAttempt(db, ['v'], later(ATTEMPT_WINDOW_SECONDS))
    expect(await countOf('v')).toBe(1)
    await releaseAttempt(db, ['v'], later(2))
    await releaseAttempt(db, ['v'], later(3))
    expect(await countOf('v')).toBe(0)
  })

  it('pruneAttempts 는 지난 창의 기록만 지운다', async () => {
    await reserveAttempt(db, [{ key: 'old', max: 5 }], later(-1))
    await reserveAttempt(db, [{ key: 'now', max: 5 }], later(1))
    expect(await pruneAttempts(db, later(2))).toBe(1)
    const { results } = await db.prepare('SELECT key FROM attempts').all()
    expect(results).toEqual([{ key: 'now' }])
  })
})
