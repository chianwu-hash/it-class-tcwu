"""核對中正九下私有候選及隔離收據，只輸出各段彙總與指紋。"""
import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path


def require(condition, message):
    if not condition:
        raise ValueError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def fingerprint(row):
    return digest(json.dumps(row, ensure_ascii=False, separators=(",", ":")).encode())


def audit(folder):
    hashes = {}

    def read(name):
        data = (folder / (name + ".private.json")).read_bytes()
        hashes[name] = digest(data)
        return json.loads(data)

    upstream = read("upstream")
    require(len(upstream) == 68 and all(a == b for _, a, b, _ in upstream), "校方檔案有異動")
    partner = read("partner")
    plans = {row["plan"]["version"]: row for row in partner}
    require(len(plans) == len(partner) == 30, "夥伴版本缺漏或重複")
    guides = {(r["book_id"], r["id"]): r for r in read("live-guides")}
    books = read("docs")
    for page in books["pages"]:
        original = guides[page["book_id"], page["id"]]
        require(original["role"] == "teacher_guide" and original["sha256"] == page["sha256"]
                and original["source_sha256"] == books["books"][page["book_id"]]["source_sha256"],
                "教冊原頁指紋不符")
    pool = {(r["question_id"], r["course_id"]): r for r in read("pool")}
    totals = {}
    seen_files = Counter()
    seen_versions = set()
    for exam in (1, 2):
        name = f"mapped{exam}"
        batch = read(name)
        proof = read(f"proof{exam}")
        require(proof["candidateSha256"] == hashes[name] and proof["privateOnly"]
                and proof["stillRejectedInOriginalSemesterConfiguration"] and not proof["oauth"],
                "隔離驗證對象不符")
        grades = {r["paper"]: r for r in proof["grade"]}
        papers = batch["papers"]
        require(len(grades) == len(proof["grade"]) == len(papers) == 15
                and set(grades) == {p["paperId"] for p in papers}, "缺卷或缺收據")
        expected = {(y, s) for y in (112, 113, 114)
                    for s in ("chinese", "english", "math", "science", "social")}
        require({(p["sourceYear"], p["subjectKey"]) for p in papers} == expected, "學年科目不完整")
        count = Counter()
        for collection in ("files", "assets"):
            for sha, entry in batch[collection].items():
                data = Path(entry["path"]).read_bytes()
                require(digest(data) == sha and len(data) == entry["bytes"], "來源或媒體有異動")
                if collection == "files":
                    seen_files[sha] += 1
        for paper in papers:
            pid, version = paper["paperId"], paper["version"]
            require((paper["grade"], paper["semester"], paper["exam"]) == (9, 2, exam)
                    and paper["original"] in batch["files"] and paper["officialAnswers"] in batch["files"],
                    "來源或學期錯置")
            plan = plans[version]
            seen_versions.add(version)
            require(plan["hash"] == hashes[name] and plan["plan"]["paper"] == pid
                    and plan["plan"]["sha256"] == paper["documentSha256"] == fingerprint(paper["document"]),
                    "卷面版本不一致")
            groups = paper["document"]["groups"]
            items = paper["items"]
            n = paper["fields"]
            ids = [i["id"] for i in items]
            require(len(set(ids)) == len(ids) == n == grades[pid]["fields"]
                    and ids == [g["id"] for g in groups], "欄位不一致")
            require(len(set(paper["sample"])) == len(paper["sample"]) == math.ceil(n * .03)
                    and set(paper["sample"]) <= set(ids), "抽樣範圍不符")
            packs = plan["plan"]["packs"]
            require(sorted(ids) == sorted(f["id"] for u in packs for f in u["fields"])
                    and {u["id"]: [f["id"] for f in u["fields"]] for u in packs} == paper["allocation"]
                    and [len(load) for load in plan["results"]] == [2, 3, 4]
                    and all(min(load) > 0 and sum(load) == n for load in plan["results"]), "分題不完整")
            refs = 0
            manual = sum(g["kind"] == "manual" for g in groups)
            for item, group in zip(items, groups):
                require(item["concept"] and item["explanation"] and item["subjectScope"], "缺少考點、解析或範圍")
                if group["kind"] == "single":
                    require(group["fields"][0]["answer"] == item.get("official", item.get("originalAnswer")),
                            "單選原鍵不同")
                if item.get("primaryId"):
                    page = guides[item["bookId"], item["primaryId"]]
                    require(int(page["sequence"]) == item["page"] and item["anchors"], "教冊候選缺證據")
                    refs += 1
                else:
                    require(not item["practiceCandidates"], "無對照卻有配題")
                for link in item["practiceCandidates"]:
                    q = pool[link["id"], link["course"]]
                    require(link["hash"] == fingerprint(q) and q["book_id"] == item["bookId"]
                            and q["primary_page_id"] == item["primaryId"]
                            and set(link["anchors"]).intersection(item["anchors"]), "配題與教冊不符")
                count["practice"] += int(bool(item["practiceCandidates"]))
            require(refs == grades[pid]["refs"] and grades[pid]["selfCheck"] == manual
                    and grades[pid]["automatic"] == n - manual, "讀回統計不符")
            count.update(fields=n, refs=refs, manual=manual, sample=len(paper["sample"]))
        totals[str(exam)] = dict(count)
    require(seen_files == Counter(r[1] for r in upstream) and seen_versions == set(plans),
            "校方附件或版本未完整涵蓋")
    return {"totals": totals, "sha256": hashes}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    report = audit(parser.parse_args().folder)
    receipt = Path(__file__).resolve().parents[1] / "docs/development/zhongzheng-g9-lower-20261227.json"
    require(report == json.loads(receipt.read_text(encoding="utf-8")), "與固定批次的彙總或 SHA-256 不符")
    print(json.dumps(report["totals"], indent=2))
