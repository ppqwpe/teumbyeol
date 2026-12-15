"""Save a consistent snapshot or restore into an empty destination."""

import argparse
import datetime
import os
import pathlib
import sqlite3


def copy(source, dest):
    s = pathlib.Path(source).resolve(strict=True)
    d = pathlib.Path(dest)
    if not s.is_file():
        raise ValueError("원본 파일을 찾지 못했어요.")
    with sqlite3.connect(s.as_uri() + "?mode=ro", uri=True) as a:
        if (
            a.execute("PRAGMA integrity_check").fetchone() != ("ok",)
            or a.execute("pragma foreign_key_check").fetchone()
        ):
            raise ValueError("원본 무결성 오류")
        a.execute("select id from beings limit 1")
        d.touch(exist_ok=False)
        with sqlite3.connect(d) as b:
            a.backup(b)
            if b.execute("PRAGMA integrity_check").fetchone() != ("ok",):
                raise ValueError("복사본 검사 실패")
            print(
                "검증 완료",
                d,
                b.execute("select count(*) from beings").fetchone()[0],
                "명",
            )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--source", default=os.getenv("TB_DB", "world.sqlite"))
    p.add_argument(
        "--to",
        default="world-"
        + datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
        + ".sqlite",
    )
    args = p.parse_args()
    copy(args.source, args.to)
