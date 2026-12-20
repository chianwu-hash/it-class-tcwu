"""依核對過的媒體對照表，把書商公式轉為 quiz-render 可讀的文字。"""

from copy import deepcopy


def _lines(layout):
    for part in layout:
        if part["type"] == "paragraph":
            yield part["runs"]
        elif part["type"] == "table":
            for row in part["rows"]:
                yield from row
        else:
            raise ValueError("不支援的題目版面")


def _plain(layout):
    return "\n".join(
        "".join(r["text"] for r in line if r["type"] == "text")
        for line in _lines(layout)
    ).strip()


def replace_formula_runs(content, by_url, *, display=()):
    """傳回新內容與實際替換次數。對照值是不含 $ 的 KaTeX 原始碼。"""
    media = content["media"]
    mapped = {i: by_url[m["url"]] for i, m in enumerate(media)
              if m["kind"] == "image" and m["url"] in by_url}
    result = deepcopy(content)
    if not mapped:
        return result, 0
    if not content.get("layout") or content["text"] != _plain(content["layout"]):
        raise ValueError("無法確認原公式的文字位置")
    remaining = result["media"]
    result["media"] = []
    indices = {}
    for i, item in enumerate(remaining):
        if i not in mapped:
            indices[i] = len(result["media"])
            result["media"].append(item)

    count = 0
    used = set()
    for line in _lines(result["layout"]):
        for j, run in enumerate(line):
            if run["type"] != "image":
                continue
            i = run["media_index"]
            if i not in mapped:
                run["media_index"] = indices[i]
                continue
            tex = mapped[i].strip()
            if not tex or any(ch in tex for ch in "$\r\n"):
                raise ValueError("公式為空或含有分隔符號")
            delim = "$$" if tex in display or r"\begin{array}" in tex or len(tex) >= 85 else "$"
            line[j] = {"type": "text", "text": delim + tex + delim}
            count += 1
            used.add(i)
        # 平面文字也會用於詳解，避免相鄰的 $ 意外被解析成獨立行公式。
        for left, right in zip(line, line[1:]):
            if left.get("text", "").endswith("$") and right.get("text", "").startswith("$"):
                right["text"] = " " + right["text"]
    if used != set(mapped):
        raise ValueError("有公式未對應圖文位置")
    result["text"] = _plain(result["layout"])
    return result, count
