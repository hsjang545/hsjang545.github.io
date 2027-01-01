# hsjang545.github.io

장현수의 개인 이력 사이트. 주소: https://hsjang545.github.io

기술 글은 별도 저장소 [hsjang545/notes](https://github.com/hsjang545/notes) (https://hsjang545.github.io/notes/)다.

## 내용 고치기

| 고칠 내용 | 파일 |
| --- | --- |
| 경력, 과제, 논문, 특허, 수상, 장학, 교육, 기타사항(멘토링 등) | HomeDrive의 `3_Areas/CV 이력서 포트폴리오 자기소개서/cv.yaml`을 고친 뒤 아래 "CV 반영" 절차 |
| 소개 문구, 연구 주제, 추가 수상·교육, 리뷰어, 세미나, 전시회, 봉사 | `data/site.yaml` |
| 사진 | `assets/photo.jpg` |
| 디자인 | `assets/style.css`, 상호작용(거르기, 구조도 경로, 그림 확대)은 `assets/site.js` |
| 소개 자료 슬라이드 | HomeDrive `3_Areas/CV 이력서 포트폴리오 자기소개서/개인페이지_소개PPT/`의 PPT를 고친 뒤 `assets/deck/slide-NN.jpg`로 다시 내보내고 `data/deck.yaml` 갱신 |
| 연구 페이지 사진과 그림 | `assets/figures/`에 넣고 `data/site.yaml`의 `photo`, `visual`에 연결 (아래 "빈자리 채우기") |
| 연구 페이지의 기술노트 탭 | `data/site.yaml`의 `note_tags`와 각 분야의 `notes`. 글을 게시하면 작성 예정 상자를 태그 이름으로 바꾼다 |
| 플랫폼의 시스템 구성 | `data/site.yaml`의 `platforms` |
| ADAS 실차 검증 절차 (V 모델) | `data/site.yaml`의 `process` |
| 요구사항 추적 체계 | `data/site.yaml`의 `trace` |

`data/cv.yaml`은 자동 생성 파일이므로 직접 고치지 않는다. 논문 원문 PDF와 PPT 원본은 올리지 않으며 테스트가 이를 검사한다. 공개 PDF는 `assets/cv/`의 공개용 CV뿐이다. 증빙과 원본 CV 출력은 HomeDrive `3_Areas/CV 이력서 포트폴리오 자기소개서/개인페이지_비공개/`에 두고 이 저장소에는 올리지 않는다.

## 빈자리 채우기와 작업 중 표시

자료가 아직 없는 자리는 `data/site.yaml`에 `pending`으로 적혀 있고, 사이트에는 "작업 중"으로 나온다. 사진(가로 3:2, 폭 1600px 정도)을 `assets/figures/`에 넣고 아래처럼 바꾼다.

```yaml
photo: {pending: {ko: 시험 차량, en: Test vehicle}}                                   # 채우기 전
photo: {file: adas-test.jpg, caption: {ko: 시험 차량, en: Test vehicle}}                    # 채운 뒤
```

다 채우면 `wip: false`로 바꾼다. 띠, 배지, 남은 빈자리가 모두 사라진다.

## 작업 방식

사이트 파일은 로컬(HomeDrive 포함)에 두지 않고 GitHub에서만 관리한다.

- 문구·설정·그림 수정: GitHub 웹 편집기(저장소 화면에서 `.` 키) 또는 Codespaces에서 고치고 커밋한다.
- `main`에 올리면 GitHub Actions가 `npm test`(빌드와 검사)를 통과한 경우에만 배포한다. 실패하면 Actions 탭에서 원인을 본다.

### CV 반영

원본 `cv.yaml`과 CV 생성 도구는 비공개 정보가 있어 HomeDrive(`3_Areas/CV 이력서 포트폴리오 자기소개서/`)에 있다. 반영할 때만 드라이브 밖 임시 폴더에 내려받아 실행하고 지운다.

```bash
gh repo clone hsjang545/hsjang545.github.io "$TEMP/site" && cd "$TEMP/site"
npm ci
npm run sync      # 드라이브 cv.yaml → data/cv.yaml (다른 위치면 CV_SOURCE 지정)
npm test          # 빌드와 검사
"$LOCALAPPDATA/cv-build/venv/Scripts/python.exe" tools/public_cv.py   # 공개용 CV PDF 갱신 (CV_BUILD로 도구 위치 지정 가능)
git add -A && git commit -m "CV 갱신" && git push
```

## 공개하지 않는 것

`tools/sync-cv.mjs`가 전화번호, 증빙 파일 경로, 철회 논문, 장학금 금액, 양산차 고객사, 공개 전 특허의 출원번호를 뺀다. 기업과제 로고는 `data/site.yaml`의 `project_logos`에서 정하며, MPC5.5 과제는 다임러 로고를 공개한다. 이 저장소와 사이트는 누구나 볼 수 있으므로 증빙 원본을 올리지 않는다.
