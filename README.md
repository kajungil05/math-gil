# 수학 길라잡이

수학이 어려운 중학생이 공식을 직접 만들어 보며 배우는 안드로이드 앱입니다. 2022 개정 교육과정 중3 기준이고, 제곱근과 실수, 다항식의 곱셈과 인수분해, 이차방정식 단원이 있습니다.

- [최신 버전 내려받기](https://raw.githubusercontent.com/kajungil05/math-gil/main/download/math-gil.apk)
- 한 번 설치한 뒤에는 앱이 새 버전을 스스로 찾아 알려 줍니다.

`download/` 폴더는 앱의 업데이트 기능이 읽는 곳입니다. 폴더나 파일의 이름을 바꾸면 업데이트가 멈춥니다.

## 구성

- `app/www/units/sqrt.js`, `sqrt-gen.js`: 제곱근과 실수. 수업 17개, 유형 20가지
- `app/www/units/poly.js`, `poly-gen.js`: 다항식의 곱셈과 인수분해. 수업 15개, 유형 18가지
- `app/www/units/quadratic.js`, `quadratic-lessons.js`, `quadratic-gen.js`: 이차방정식. 수업 20개, 유형 20가지
- `*-gen.js`는 유형마다 문제, 답, 힌트, 단계별 풀이를 만드는 생성기입니다.
- `app/www/units/kit.js`: 생성기가 함께 쓰는 계산과 식 쓰기 도구
- `app/www/units/basics.js`: 막혔을 때 여는 이전 학년 복습
- `app/www/pad.js`: S펜 풀이장
- `tools/check.js`: 검산. 생성한 문제의 답과 풀이의 모든 줄에 해를 넣어 확인합니다. `node tools/check.js poly`처럼 단원 하나만 볼 수도 있습니다.

## 단원 추가하기

1. `poly.js`와 `poly-gen.js`를 본떠 새 단원 파일을 만들고, `app/www/index.html`에 한 줄씩 더합니다.
2. `release.json`의 `versionCode`를 1 올리고 `versionName`과 `notes`를 고친 뒤 `tools/build.sh`를 실행합니다. 검산에서 틀린 것이 나오면 멈춥니다.
3. `download/`까지 함께 커밋해 `main`에 올리면 설치된 앱이 새 버전을 받습니다.

서명 키는 저장소에 올리지 않습니다. 키가 바뀌면 이미 설치한 앱을 업데이트할 수 없습니다.

글꼴 Pretendard(SIL OFL 1.1), 수식 KaTeX(MIT)를 씁니다.
