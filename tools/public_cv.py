"""data/cv.yaml(공개용)로 영문 CV PDF를 만들어 assets/cv/에 저장한다. 비공개 문구가 있으면 저장하지 않는다.

실행: %LOCALAPPDATA%\\cv-build\\venv\\Scripts\\python.exe tools/public_cv.py (pymupdf 필요)
CV 생성 도구는 HomeDrive 3_Areas/CV 이력서 포트폴리오 자기소개서/_system/build_cv.py에 있다. 다른 위치면 환경변수 CV_BUILD로 지정한다.
"""
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

import pymupdf

PROJECT = Path(__file__).resolve().parents[1]
# 사이트는 GitHub에서만 관리하므로 저장소 위치로 드라이브 경로를 추측하지 않는다.
BUILD_CV = Path(os.environ.get("CV_BUILD", "M:/HomeDrive/3_Areas/CV 이력서 포트폴리오 자기소개서/_system/build_cv.py"))
# 장학 내역은 공개 CV에 싣지 않는다. 기타사항의 "Scholarship Recipients"(한국장학재단 멘토링)만 허용한다.
OUTPUTS = {"*HyeonsooJang_EN.pdf": "CV_HyeonsooJang_EN.pdf"}
FORBIDDEN = re.compile(r"7640|Daimler|벤츠|Benz|10-2026-0194890|10-2025-0200611|만원|KRW|증빙|evidence|Scholarship(?! Recipients)|Literary|Essay Contest|Idea Contest|Valedictorian Award|Vibe Coding|TRAINING", re.I)


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    text = (PROJECT / "data" / "cv.yaml").read_text(encoding="utf-8").replace("\r\n", "\n")
    # 공개 전 특허는 번호가 없다. CV 도구는 "-"를 번호 없는 출원으로 표시한다.
    text = re.sub(r"(?m)^(\s+)application:\n\1  date:", r'\1application:\n\1  no: "-"\n\1  date:', text)
    with tempfile.TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "cv.yaml").write_text(text, encoding="utf-8")
        subprocess.run([sys.executable, str(BUILD_CV), "--root", str(root), "--lang", "en"], check=True)
        target = PROJECT / "assets" / "cv"
        target.mkdir(exist_ok=True)
        for pattern, name in OUTPUTS.items():
            doc = pymupdf.open(next((root / "출력").glob(pattern)))
            found = FORBIDDEN.findall("".join(page.get_text() for page in doc))
            if found:
                print(f"{name}: 비공개 문구 발견 {found}, 저장하지 않음")
                return 1
            doc.set_metadata({"title": "CV", "author": "Hyeonsoo Jang"})
            doc.save(target / name, garbage=3, deflate=True)
            doc.close()
            print(f"저장: assets/cv/{name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
