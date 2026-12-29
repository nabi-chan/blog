import { describe, expect, it } from 'vitest'
import { remarkTimeline } from './remark-timeline'
import { runPlugins } from './test-utils'

const run = (md: string) => runPlugins(md, { remark: [remarkTimeline], path: '/tmp/x/index.ko.md' })

const timeline = [
  '::::timeline',
  ':::event{time="14:02"}',
  '배포 시작',
  '',
  '새 버전을 트래픽 10%에 내보냈습니다.',
  ':::',
  ':::event{time="14:09" metric="p99 3.2초"}',
  '지연 `급증`',
  ':::',
  '::::',
].join('\n')

describe('remarkTimeline', () => {
  it('시각·제목·수치·설명 순서의 목록 항목으로 만든다', async () => {
    const { html } = await run(timeline)
    expect(html).toBe(
      [
        '<ol class="timeline" role="list">',
        '<li class="timeline-event"><p class="timeline-time">14:02</p><p class="timeline-title"><strong>배포 시작</strong></p><p>새 버전을 트래픽 10%에 내보냈습니다.</p></li>',
        '<li class="timeline-event"><p class="timeline-time">14:09</p><p class="timeline-title"><strong>지연 <code>급증</code></strong></p><p class="timeline-metric">p99 3.2초</p></li>',
        '</ol>',
      ].join(''),
    )
  })

  it('형식이 틀리면 빌드 오류다', async () => {
    const event = (head: string, body = '제목') => `::::timeline\n${head}\n${body}\n:::\n::::`
    await expect(run(':::event{time="1"}\n제목\n:::')).rejects.toThrow(/::::timeline 밖에 있습니다 \(\/tmp\/x\/index\.ko\.md\)/)
    await expect(run('::::timeline\n문단\n::::')).rejects.toThrow(/:::event 만 둡니다/)
    await expect(run('::::timeline\n::::')).rejects.toThrow(/:::event 만 둡니다/)
    await expect(run('::::timeline{.wide}\n:::event{time="1"}\n제목\n:::\n::::')).rejects.toThrow(/속성을 쓰지 않습니다/)
    await expect(run(event(':::event'))).rejects.toThrow(/time 속성이 없습니다/)
    await expect(run(event(':::event{time=" "}'))).rejects.toThrow(/time 속성이 없습니다/)
    await expect(run(event(':::event{time="1" metric=""}'))).rejects.toThrow(/metric 속성이 비어 있습니다/)
    await expect(run(event(':::event{time="1" value="3"}'))).rejects.toThrow(/쓸 수 없는 속성이 있습니다: value/)
    await expect(run(event(':::event{time="1"}', '- 목록만'))).rejects.toThrow(/첫 문단/)
    await expect(run(event(':::event[라벨]{time="1"}'))).rejects.toThrow(/첫 문단/)
  })
})
