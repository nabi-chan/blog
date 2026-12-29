import { describe, expect, it } from 'vitest'
import { commentErrorMessage } from './comment-errors'

describe('commentErrorMessage', () => {
  it('API 오류 코드를 현재 언어 문구로 바꾼다', () => {
    expect(commentErrorMessage('wrong_password')).toBe('비밀번호가 맞지 않아요.')
    expect(commentErrorMessage('too_many_attempts')).toBe('시도가 너무 많아요. 10분 뒤에 다시 해 주세요.')
    expect(commentErrorMessage('network')).toBe('네트워크 연결을 확인해 주세요.')
    // 쓰던 내용이 사라지지 않게 새 탭에서 로그인하라고 한다
    expect(commentErrorMessage('login_expired')).toBe('로그인이 만료됐어요. 새 탭에서 로그인한 뒤 다시 시도해 주세요.')
    // 작성·수정·삭제가 실패한 것이라 "불러오지 못했다"가 아니라 처리하지 못했다고 알린다
    expect(commentErrorMessage('unavailable')).toBe('지금은 처리하지 못했어요. 잠시 뒤에 다시 해 주세요.')
  })

  it('모든 코드에 문구가 있다', () => {
    const codes = ['invalid_input', 'turnstile_failed', 'wrong_password', 'forbidden_origin', 'reserved_name', 'not_found', 'too_many_attempts', 'unavailable', 'login_expired', 'network'] as const
    for (const code of codes) expect(commentErrorMessage(code)).toMatch(/\S/)
  })
})
