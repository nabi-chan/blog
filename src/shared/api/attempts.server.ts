// 비밀번호 실패 시도 제한 (스펙 4.7). Rate Limiting 바인딩은 주기가 10·60초뿐이고 위치별 근사치라 D1 로 센다
export const ATTEMPT_WINDOW_SECONDS = 600
export const ATTEMPT_LIMITS = { visitor: 5, comment: 10 } as const

export type AttemptKey = { key: string; max: number }

const windowOf = (now: Date) => Math.floor(now.getTime() / 1000 / ATTEMPT_WINDOW_SECONDS)

// 비밀번호를 확인하기 전에 키마다 1 을 먼저 센다. 조회와 기록을 나누면 동시에 온 요청이 모두 한도 전의 값을 보고 통과한다.
// 창이 바뀌었으면 1 부터 다시 센다. 한도에 닿은 키가 있으면 올리지 않고, 앞에서 센 키도 되돌린 뒤 false 를 돌려준다
export async function reserveAttempt(db: D1Database, keys: AttemptKey[], now: Date): Promise<boolean> {
  const window = windowOf(now)
  const reserved: string[] = []
  for (const { key, max } of keys) {
    const row = await db
      .prepare(
        `INSERT INTO attempts(key, window_start, count) VALUES (?1, ?2, 1)
         ON CONFLICT(key) DO UPDATE SET
           count = CASE WHEN attempts.window_start = excluded.window_start THEN attempts.count + 1 ELSE 1 END,
           window_start = excluded.window_start
         WHERE attempts.window_start <> excluded.window_start OR attempts.count < ?3
         RETURNING count`,
      )
      .bind(key, window, max)
      .first()
    if (row === null) {
      await releaseAttempt(db, reserved, now)
      return false
    }
    reserved.push(key)
  }
  return true
}

// 비밀번호가 맞았으면 먼저 센 1 을 되돌린다. 실패만 한도에 남는다
export async function releaseAttempt(db: D1Database, keys: string[], now: Date): Promise<void> {
  if (keys.length === 0) return
  const window = windowOf(now)
  await db.batch(
    keys.map((key) =>
      db.prepare('UPDATE attempts SET count = count - 1 WHERE key = ?1 AND window_start = ?2 AND count > 0').bind(key, window),
    ),
  )
}

export async function pruneAttempts(db: D1Database, now: Date): Promise<number> {
  const result = await db.prepare('DELETE FROM attempts WHERE window_start < ?1').bind(windowOf(now)).run()
  return result.meta.changes
}
