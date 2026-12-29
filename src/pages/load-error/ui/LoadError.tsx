import { useRouter } from '@tanstack/react-router'
import { site } from '~/shared/config'
import { m } from '~/shared/i18n'

// 화면을 옮기다가 데이터를 받지 못했을 때(오프라인, 서버 오류) 본문 자리에 보인다. 헤더와 내비게이션은 그대로 남는다
export function LoadError() {
  const router = useRouter()
  return (
    <main className="load-error">
      <title>{`${m.load_error_title()} | ${site.name}`}</title>
      <h1 className="display">{m.load_error_title()}</h1>
      <p>{m.load_error_description()}</p>
      <button type="button" onClick={() => void router.invalidate()}>
        {m.load_error_retry()}
      </button>
    </main>
  )
}
