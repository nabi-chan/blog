import { ATTEMPT_LIMITS, type ApiContext, apiError, json, readJson, releaseAttempt, reserveAttempt } from '~/shared/api/index.server'
import { isReservedName, omitsVisitorFields, parseCommentDeletion, parseCommentEdit, parseNewComment } from '../model/comment-input'
import {
  type CommentRow,
  deleteComment,
  getComment,
  insertComment,
  listComments,
  toCommentDto,
  updateCommentBody,
} from './comments-repo.server'
import { hmacHex } from '~/shared/lib/crypto'
import { hashPassword, verifyPassword } from '../lib/password.server'

export async function handleMe(ctx: ApiContext): Promise<Response> {
  return json(200, { owner: await ctx.isOwner(), turnstileSiteKey: ctx.turnstileSiteKey })
}

export async function handleListComments(ctx: ApiContext, slug: string): Promise<Response> {
  if (!ctx.postExists(slug)) return apiError(404, 'not_found')
  return json(200, { comments: await listComments(ctx.db, slug) })
}

async function turnstileDenial(ctx: ApiContext, token: string): Promise<Response | null> {
  const outcome = await ctx.verifyTurnstile(token)
  if (outcome === 'failed') return apiError(403, 'turnstile_failed')
  if (outcome === 'unavailable') return apiError(503, 'unavailable')
  return null
}

// 화면은 은솔로 알고 보냈는데 은솔이 아니면 그사이 Access 세션이 끝난 것이다. 입력이 틀렸다고 하지 않고 다시 로그인하게 한다
function inputDenial(value: unknown, asOwner: unknown): Response {
  return asOwner !== null && omitsVisitorFields(value) ? apiError(401, 'login_expired') : apiError(400, 'invalid_input')
}

export async function handleCreateComment(request: Request, ctx: ApiContext, slug: string): Promise<Response> {
  const owner = await ctx.isOwner()
  const value = await readJson(request)
  const input = parseNewComment(value, owner)
  if (!input) return inputDenial(value, parseNewComment(value, true))
  if (!ctx.postExists(slug)) return apiError(404, 'not_found')
  const base = { id: crypto.randomUUID(), post_slug: slug, body: input.body, created_at: ctx.now().toISOString(), updated_at: null }
  if (owner) {
    const row: CommentRow = { ...base, author: ctx.ownerName, is_owner: 1, password_hash: null, password_salt: null }
    await insertComment(ctx.db, row)
    return json(201, { comment: toCommentDto(row) })
  }
  if (isReservedName(input.author)) return apiError(403, 'reserved_name')
  // 해시(PBKDF2)는 CPU 를 많이 쓰므로 Turnstile 을 통과한 요청만 계산한다
  const denied = await turnstileDenial(ctx, input.turnstileToken)
  if (denied) return denied
  const stored = await hashPassword(input.password, ctx.pepper)
  const row: CommentRow = { ...base, author: input.author, is_owner: 0, password_hash: stored.hash, password_salt: stored.salt }
  await insertComment(ctx.db, row)
  return json(201, { comment: toCommentDto(row) })
}

// 수정·삭제 권한 확인. 순서가 요구 사항이다: Turnstile → 댓글 조회 → 시도 제한 → 비밀번호(PBKDF2)
async function authorize(
  ctx: ApiContext,
  id: string,
  owner: boolean,
  input: { password: string; turnstileToken: string },
): Promise<CommentRow | Response> {
  if (!owner) {
    const denied = await turnstileDenial(ctx, input.turnstileToken)
    if (denied) return denied
  }
  const row = await getComment(ctx.db, id)
  if (!row) return apiError(404, 'not_found')
  if (owner) return row

  const now = ctx.now()
  const visitor = `visitor:${await hmacHex(ctx.pepper, `attempt:${ctx.ip}`)}`
  const comment = `comment:${id}`
  const limits = [
    { key: visitor, max: ATTEMPT_LIMITS.visitor },
    { key: comment, max: ATTEMPT_LIMITS.comment },
  ]
  if (!(await reserveAttempt(ctx.db, limits, now))) return apiError(429, 'too_many_attempts')
  // 은솔 댓글에는 비밀번호가 없다. 아무 비밀번호로도 열리지 않고, 실패로 센다
  const matches =
    row.is_owner === 0 &&
    row.password_hash !== null &&
    row.password_salt !== null &&
    (await verifyPassword(input.password, ctx.pepper, { hash: row.password_hash, salt: row.password_salt }))
  if (!matches) return apiError(403, 'wrong_password')
  await releaseAttempt(ctx.db, [visitor, comment], now)
  return row
}

export async function handleEditComment(request: Request, ctx: ApiContext, id: string): Promise<Response> {
  const owner = await ctx.isOwner()
  const value = await readJson(request)
  const input = parseCommentEdit(value, owner)
  if (!input) return inputDenial(value, parseCommentEdit(value, true))
  const allowed = await authorize(ctx, id, owner, input)
  if (allowed instanceof Response) return allowed
  const updated = await updateCommentBody(ctx.db, id, input.body, ctx.now().toISOString())
  if (!updated) return apiError(404, 'not_found')
  return json(200, { comment: toCommentDto(updated) })
}

export async function handleDeleteComment(request: Request, ctx: ApiContext, id: string): Promise<Response> {
  const owner = await ctx.isOwner()
  const value = await readJson(request)
  const input = parseCommentDeletion(value, owner)
  if (!input) return inputDenial(value, parseCommentDeletion(value, true))
  const allowed = await authorize(ctx, id, owner, input)
  if (allowed instanceof Response) return allowed
  await deleteComment(ctx.db, id)
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}
