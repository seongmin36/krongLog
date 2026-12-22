/** 대소문자를 무시하고 query와 겹치지 않는 모든 일치 구간을 [start, end)로 반환 */
export function findHits(text: string, query: string): [number, number][] {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [];

  const haystack = text.toLowerCase();
  // 소문자 변환으로 길이가 바뀌면 원문 인덱스와 어긋나므로 하이라이트하지 않음
  if (haystack.length !== text.length) return [];

  const hits: [number, number][] = [];
  let from = 0;
  while (from <= haystack.length) {
    const start = haystack.indexOf(needle, from);
    if (start === -1) break;
    hits.push([start, start + needle.length]);
    from = start + needle.length;
  }
  return hits;
}
