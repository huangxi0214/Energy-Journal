"""Import the public Markdown archive once, independently of personal reading history."""
import argparse
import json
from pathlib import Path
from types import SimpleNamespace
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from jalert.cards import collect
from jalert.config import load_config, enabled_journals
from jalert.score import Scorer, tier_of, TIER_TITLES


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reports", type=Path, help="Original upstream reports/ directory")
    parser.add_argument("--revision", required=True, help="Commit identifying this snapshot")
    args = parser.parse_args()
    cfg = load_config()
    if not args.reports.is_dir():
        parser.error("Cannot locate reports/")
    articles, days, _ = collect(args.reports, [], [j["name"] for j in enabled_journals(cfg)])
    if not articles:
        parser.error("No matching reports found")
    focus = [k for k in cfg['keywords'] if k.get('focus')]
    scorer = Scorer(focus, [], [])
    for a in articles:
        a.pop("id", None)
        a.pop("archive", None)
        a["source"] = "Journal-learning"
        # Keep old labels even where the original report retained only an
        # excerpt. Add only missing focus tags based on text actually available.
        matches = scorer.score(SimpleNamespace(**a)).matches
        extra = [m for m in matches if m.label not in a["topics"]]
        if extra:
            a["score"] = (a["score"] or 0) + sum(m.points for m in extra)
            a["topics"] = [m.label for m in extra] + a["topics"]
            where = ["标题：" + m.term if m.field_name == "title" else "摘要：" + m.term for m in extra]
            a["matchWhere"] = "、".join(where + ([a["matchWhere"]] if a["matchWhere"] else []))
            a["matchTerm"] = extra[0].term
            a["topic"] = extra[0].label
            a["tier"] = tier_of(a["score"], cfg['tiers'])
            a["tierLabel"] = TIER_TITLES[a["tier"]]
    data = {"repository": "https://github.com/manyanjiang/Journal-learning", "revision": args.revision,
            "dates": [d["date"] for d in days], "articles": articles}
    output = ROOT / "data" / "archive.json"
    output.parent.mkdir(exist_ok=True)
    output.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding="utf-8")
    print(f"{len(articles)} 篇 / {len(days)} 期")


if __name__ == "__main__":
    main()
