"""Keyword scoring: transparent, explainable relevance ranking."""

from __future__ import annotations

import re
import unicodedata
from functools import lru_cache
from dataclasses import dataclass, field

TITLE_MULTIPLIER = 3
ABSTRACT_MULTIPLIER = 1


def _normalise(value: str) -> str:
    text = unicodedata.normalize("NFKC", value or "").casefold()
    text = re.sub(r"\bco\s+2\b", "co2", text)
    return re.sub(r"[\s\-‐‑‒–—−]+", " ", text).strip()


class Matcher:
    def __init__(self, term):
        self.text = _normalise(term)
        self.rule = re.compile(r"(?<![a-z0-9])" + re.escape(self.text) + r"(?![a-z0-9])")

    def search(self, value):
        if self.text and self.text in value:
            return self.rule.search(value)
        return None


@lru_cache(maxsize=2048)
def _pattern(term: str) -> Matcher:
    """Build a case-insensitive, alphanumeric-boundary matcher for ``term``."""
    return Matcher(term)


@dataclass
class Match:
    label: str
    term: str
    field_name: str
    points: int


@dataclass
class Scored:
    score: int = 0
    matches: list[Match] = field(default_factory=list)
    excluded: bool = False
    exclude_term: str = ""

    @property
    def labels(self) -> list[str]:
        seen: list[str] = []
        for match in self.matches:
            if match.label not in seen:
                seen.append(match.label)
        return seen

    @property
    def title_hits(self) -> list[str]:
        return [m.label for m in self.matches if m.field_name == "title"]


class Scorer:
    def __init__(self, keywords: list[dict], exclude_terms: list[str], exclude_doi_prefixes: list[str]):
        self.groups = []
        for entry in keywords:
            label = entry.get("label") or entry.get("term") or "keyword"
            weight = int(entry.get("weight", 3))
            terms = entry.get("terms") or ([entry["term"]] if entry.get("term") else [])
            compiled = [(t, _pattern(t)) for t in terms if t and t.strip()]
            if compiled:
                required = [_pattern(t) for t in entry.get("requires_any", []) if t.strip()]
                contextual = [(t, _pattern(t)) for t in entry.get("context_terms", []) if t.strip()]
                context = [(t, _pattern(t)) for t in entry.get("context_any", []) if t.strip()]
                self.groups.append((label, weight, compiled, required, contextual, context))
        self.excludes = [(t, _pattern(t)) for t in exclude_terms if t and t.strip()]
        self.exclude_doi_prefixes = [p.lower() for p in exclude_doi_prefixes if p]

    def score(self, item) -> Scored:
        title = _normalise(item.title)
        abstract = _normalise(item.abstract)
        result = Scored()

        for prefix in self.exclude_doi_prefixes:
            if (item.doi or "").lower().startswith(prefix):
                result.excluded = True
                result.exclude_term = f"doi:{prefix}"
                return result

        haystack = f"{title} {abstract}"
        for term, pattern in self.excludes:
            # Climate downscaling papers often include "bias correction".
            match = pattern.search(title) if term == "correction" else pattern.search(haystack)
            if match and (term != "correction" or match.start() == 0):
                result.excluded = True
                result.exclude_term = term
                return result

        for label, weight, terms, required, contextual, context in self.groups:
            if required and not any(p.search(haystack) for p in required):
                continue
            hit = None
            for term, pattern in terms:
                if pattern.search(title):
                    hit = (term, "title", weight * TITLE_MULTIPLIER)
                    break
            if hit is None:
                for term, pattern in terms:
                    if pattern.search(abstract):
                        hit = (term, "abstract", weight * ABSTRACT_MULTIPLIER)
                        break
            if not hit and contextual:
                qualifier = next((t for t, p in context if p.search(haystack)), None)
                if qualifier:
                    for field_name, text, multiplier in (("title", title, TITLE_MULTIPLIER),
                                                         ("abstract", abstract, ABSTRACT_MULTIPLIER)):
                        term = next((t for t, p in contextual if p.search(text)), None)
                        if term:
                            hit = (f"{term} + {qualifier}", field_name, weight * multiplier)
                            break
            if hit is not None:
                term, field_name, points = hit
                result.matches.append(Match(label=label, term=term, field_name=field_name, points=points))
                result.score += points
        return result


def tier_of(score: int, tiers: dict) -> str:
    if score >= int(tiers.get("must_read", 12)):
        return "must_read"
    if score >= int(tiers.get("worth_reading", 6)):
        return "worth_reading"
    return "other"


TIER_TITLES = {
    "must_read": "必读",
    "worth_reading": "值得一读",
    "other": "其他相关",
}
