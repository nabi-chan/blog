// 글 frontmatter 의 series. ko 에만 쓰고 en 은 상속한다
export type SeriesRef = { key: string; order: number }

// 시리즈 키는 content/series.yaml 에 있어야 하고, 같은 시리즈 안에서 order 가 겹치면 안 된다.
// 겹침은 draft 여부와 상관없이 본다 (하루 한 편 검사와 같다). 공개 전에 순서가 정해져 있어야 하기 때문이다
export function validateSeries(
  slug: string,
  series: SeriesRef,
  input: { keys: readonly string[]; siblings: ReadonlyArray<{ slug: string; series?: SeriesRef }> },
): void {
  if (!input.keys.includes(series.key)) throw new Error(`${slug}: content/series.yaml 에 없는 시리즈입니다 (${series.key})`)
  const clashes = input.siblings
    .filter((other) => other.slug !== slug && other.series?.key === series.key && other.series.order === series.order)
    .map((other) => other.slug)
  if (clashes.length > 0) throw new Error(`${slug}: 시리즈 ${series.key} 안에서 order 가 겹칩니다: ${series.order} (${clashes.join(', ')})`)
}
