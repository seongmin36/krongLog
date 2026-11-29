# 폰트 원본 (pyftsubset 입력)

카카오에서 제공하는 **전체 글자가 담긴 원본 폰트**를 이 폴더에 아래 이름으로 넣습니다. 확장자는 `.woff2`, `.ttf`, `.otf` 중 아무거나 가능하며, 같은 이름이면 `.woff2` → `.ttf` → `.otf` 순서로 첫 번째 파일을 씁니다.  
저작권·배포 정책에 따라 이 폴더의 원본 파일은 레포에서 제외될 수 있습니다(`.gitignore`).

파일 이름(확장자 제외):

- `KakaoBigSans-Regular`
- `KakaoBigSans-Bold`
- `KakaoBigSans-ExtraBold`
- `KakaoSmallSans-Light`

subset 생성에는 `pyftsubset`(fonttools)이 필요합니다. woff2 출력에는 brotli도 필요하므로 `pip install fonttools brotli`로 설치합니다.

그다음 레포 루트에서:

```bash
pnpm font:subset
```

결과물은 상위 디렉터리 `public/fonts/*.subset.woff2`에 생성되며, `src/styles/global.css`의 `@font-face`가 해당 경로를 사용합니다.
