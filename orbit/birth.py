import hashlib
import unicodedata

from build import load_pool

pool = [[5242880 + 65536 * f + x for x in a] for f, a in enumerate(load_pool())]


def select_gene(alias, answers, nonce, occupied):
    t, f, w = answers
    if not all(type(i) is int and 0 <= i < m for i, m in zip(answers, (5, 6, 4))):
        raise ValueError("답을 확인해 줘.")
    key = "|".join(
        ["v5", unicodedata.normalize("NFC", alias), str(t), str(f), str(w), nonce]
    )
    h = hashlib.sha256(key.encode()).digest()
    s = list(h[:24])
    s[0] = (f + 2 * t) % 6
    s[13] = w
    a = pool[f]
    idx = int.from_bytes(h[24:28], "big") % len(a)
    for j in range(len(a)):
        code = a[(idx + j) % len(a)]
        if not occupied(code):
            return s + [code, t, f, w, 5], j
    raise ValueError("이 계통의 빈자리가 없어. 기존 주민은 유지돼.")
