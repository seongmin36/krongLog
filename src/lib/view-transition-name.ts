/** 허용 외 문자(`_` 포함)를 코드포인트 6자리 hex 이스케이프로 바꾼 CSS ident 생성 */
const UNSAFE_CHAR = /[^a-zA-Z0-9-]/gu;

export function vtName(prefix: string, id: string): string {
  const escaped = id.replace(UNSAFE_CHAR, (ch) => {
    const hex = ch.codePointAt(0)!.toString(16).padStart(6, "0");
    return `_${hex}`;
  });
  return `post-${prefix}-${escaped}`;
}
