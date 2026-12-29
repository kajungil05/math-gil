# 수학 길라잡이

수학이 어려운 중학생이 공식을 직접 만들어 보며 배우는 안드로이드 앱입니다. 2022 개정 교육과정 중3 기준이고, 첫 단원은 이차방정식입니다.

- [최신 버전 내려받기](https://raw.githubusercontent.com/kajungil05/math-gil/main/download/math-gil.apk)
- 한 번 설치한 뒤에는 앱이 새 버전을 스스로 찾아 알려 줍니다.

`download/` 폴더는 앱의 업데이트 기능이 읽는 곳입니다. 폴더나 파일의 이름을 바꾸면 업데이트가 멈춥니다.

## 단원 추가하기

1. `app/www/units/quadratic.js`를 본떠 새 파일을 만듭니다. 배우기(`lessons`), 연습(`practice`), 공식(`formulas`)을 채웁니다.
2. `app/www/index.html`에 새 파일을 한 줄 더합니다. 이전 학년 복습이 필요하면 `units/basics.js`에 넣습니다.
3. `release.json`의 `versionCode`를 1 올리고 `versionName`과 `notes`를 고친 뒤 `tools/build.sh`를 실행합니다. 이때 `tools/check.js`가 공식 유도와 연습 문제를 먼저 검산하고, 틀린 것이 있으면 멈춥니다.

서명 키는 저장소에 올리지 않습니다. 키가 바뀌면 이미 설치한 앱을 업데이트할 수 없습니다.

글꼴 Pretendard(SIL OFL 1.1), 수식 KaTeX(MIT)를 씁니다.
