import { describe, expect, it } from 'vitest'
import { validateSeries } from './series'

const keys = ['hermes', 'other']
const siblings = [
  { slug: '261021', series: { key: 'hermes', order: 1 } },
  { slug: '261025' },
  { slug: '261028', series: { key: 'other', order: 2 } },
]

describe('validateSeries', () => {
  it('표에 있는 키이고 순서가 겹치지 않으면 통과한다', () => {
    expect(() => validateSeries('261229', { key: 'hermes', order: 2 }, { keys, siblings })).not.toThrow()
    // 다른 시리즈의 같은 순서, 자기 자신은 겹침이 아니다
    expect(() => validateSeries('261229', { key: 'other', order: 1 }, { keys, siblings })).not.toThrow()
    expect(() => validateSeries('261021', { key: 'hermes', order: 1 }, { keys, siblings })).not.toThrow()
  })

  it('표에 없는 키는 빌드 오류다', () => {
    expect(() => validateSeries('261229', { key: 'nope', order: 1 }, { keys, siblings })).toThrow(/content\/series\.yaml 에 없는 시리즈입니다 \(nope\)/)
  })

  it('같은 시리즈에서 순서가 겹치면 빌드 오류다', () => {
    expect(() => validateSeries('261229', { key: 'hermes', order: 1 }, { keys, siblings })).toThrow(/시리즈 hermes 안에서 order 가 겹칩니다: 1 \(261021\)/)
  })
})
