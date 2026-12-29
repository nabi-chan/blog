import type { Paragraph, Root, RootContent } from 'mdast'
import type { ContainerDirective } from 'mdast-util-directive'
import { visit } from 'unist-util-visit'
import type { VFile } from 'vfile'

const ATTRIBUTES = new Set(['time', 'metric'])
const SYNTAX = '::::timeline 안에 :::event{time="14:02" metric="p99 3.2초"} 를 순서대로 둡니다. metric 은 생략할 수 있습니다'

const isEvent = (node: RootContent): node is ContainerDirective => node.type === 'containerDirective' && node.name === 'event'

const textParagraph = (value: string, className: string): Paragraph => ({
  type: 'paragraph',
  children: [{ type: 'text', value }],
  data: { hProperties: { className: [className] } },
})

// :::event 하나를 목록 항목으로 바꾼다. 시각, 제목(첫 문단), 수치, 설명 순서로 둔다.
// 시각은 글자로만 둔다. '03:12' 가 시각인지 경과 시간인지 알 수 없어서 <time datetime> 을 달지 않는다
function toEvent(event: ContainerDirective, fail: (reason: string) => never) {
  const attributes = event.attributes ?? {}
  const unknown = Object.keys(attributes).filter((name) => !ATTRIBUTES.has(name))
  if (unknown.length > 0) fail(`:::event 에 쓸 수 없는 속성이 있습니다: ${unknown.join(', ')}`)
  const time = attributes.time?.trim()
  if (!time) fail(':::event 에 time 속성이 없습니다')
  const metric = attributes.metric?.trim()
  if (metric === '') fail(':::event 의 metric 속성이 비어 있습니다')
  const [title, ...details] = event.children
  if (title?.type !== 'paragraph' || title.data?.directiveLabel) fail(':::event 는 첫 문단(제목)이 있어야 합니다')

  title.data = { hProperties: { className: ['timeline-title'] } }
  title.children = [{ type: 'strong', children: title.children }]
  event.children = [textParagraph(time, 'timeline-time'), title, ...(metric ? [textParagraph(metric, 'timeline-metric')] : []), ...details]
  event.data = { hName: 'li', hProperties: { className: ['timeline-event'] } }
}

// ::::timeline 안의 :::event 들을 시간 순서 목록(<ol>)으로 바꾼다. 순서는 글에 쓴 순서 그대로다.
// 목록 기호를 CSS 로 지우면 Safari·VoiceOver 가 목록 의미를 버리므로 role="list" 를 단다
export function remarkTimeline() {
  return (tree: Root, file: VFile) => {
    const fail = (reason: string): never => {
      throw new Error(`${reason} (${file.path ?? '알 수 없는 파일'}). ${SYNTAX}`)
    }
    visit(tree, 'containerDirective', (node: ContainerDirective, _index, parent) => {
      if (node.name === 'event' && !(parent?.type === 'containerDirective' && parent.name === 'timeline')) fail(':::event 가 ::::timeline 밖에 있습니다')
      if (node.name !== 'timeline') return
      if (Object.keys(node.attributes ?? {}).length > 0) fail('::::timeline 에는 속성을 쓰지 않습니다')
      if (node.children.length === 0 || !node.children.every(isEvent)) fail('::::timeline 안에는 :::event 만 둡니다')
      for (const event of node.children as ContainerDirective[]) toEvent(event, fail)
      node.data = { hName: 'ol', hProperties: { className: ['timeline'], role: 'list' } }
    })
  }
}
