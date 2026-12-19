#!/usr/bin/env python3
"""The source guard must fail on each fault it exists for, and pass on the real files (ZT-HONEST)."""
import copy, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import check_sources as cs

REAL = cs.inputs()
bad = 0


def row(reg, rid):
    return next(r for r in reg["rows"] if r["id"] == rid)


def case(name, expect, change=None):
    global bad
    reg, figs, en, he = (copy.deepcopy(x) for x in REAL)
    if change:
        change(reg, figs, en, he)
    errs = cs.check(reg, figs, en, he)
    good = not errs if expect is None else any(expect in e for e in errs)
    bad += not good
    print(("PASS " if good else "FAIL ") + name + ("" if good else f": {errs[:3]}"))


def two_left(reg, *_):
    r = row(reg, "schedule-b")
    r["sources"] = dict(list(r["sources"].items())[:2])


def same_site(reg, *_):
    row(reg, "schedule-b")["sources"] = {
        "IRS": "https://www.irs.gov/a", "IRS forms": "https://apps.irs.gov/b", "IRS help": "https://irs.gov/c"}


def set_en(key, text):
    return lambda reg, figs, en, he: en.__setitem__(key, text)


def drop_label(lang):
    def go(reg, figs, en, he):
        words = en if lang == "en" else he
        words["flag.TAX_TABLE_2026_INFERRED"] = words["flag.TAX_TABLE_2026_INFERRED"].replace("ESTIMATED", "")
    return go


case("the real files pass", None)
case("two publishers and no label", "2 publishers, 3 needed, and no label", two_left)
case("a one-word reason is not a reason", "the reason is too short",
     lambda reg, figs, en, he: row(reg, "housing-israel").__setitem__("reason", "none"))
case("three pages of one publisher count once", "1 publishers, 3 needed", same_site)
case("new figure without a row", "scheduleB.newFigure: figure without a row",
     lambda reg, figs, en, he: figs["scheduleB"].__setitem__("newFigure", {"value": 5, "source": "x"}))
case("new bare number without a row", "newNumber: figure without a row",
     lambda reg, figs, en, he: figs.__setitem__("newNumber", 7))
case("row for a figure that is gone", "names a figure that does not exist",
     lambda reg, figs, en, he: figs["scheduleB"].pop("partIThreshold"))
case("English label removed", "en flag.TAX_TABLE_2026_INFERRED does not start", drop_label("en"))
case("Hebrew label removed", "he flag.TAX_TABLE_2026_INFERRED does not start", drop_label("he"))
case("derived figure changed", "additionalChildTaxCredit.partIIBThreshold is 5200",
     lambda reg, figs, en, he: figs["additionalChildTaxCredit"]["partIIBThreshold"].__setitem__("value", 5200))
case("new amount in the words", "'$777' belongs to no row", set_en("welcome.card1.text", "You get $777."))
case("new date in the words", "'March 3' belongs to no row", set_en("welcome.card1.text", "By March 3."))
case("new period in the words", "'9 years' belongs to no row", set_en("welcome.card1.text", "Wait 9 years."))
case("a row for other words does not cover these", "'10 years' belongs to no row",
     set_en("welcome.card1.text", "Wait 10 years."))
case("shekel rate without its label", "prints 3.451 without ESTIMATED",
     lambda reg, figs, en, he: he.__setitem__("q.israeliTax.explain", he["q.israeliTax.explain"].replace("ESTIMATED", "")))
case("Hebrew amount differs", "he q.accounts.explain: amounts differ",
     lambda reg, figs, en, he: he.__setitem__("q.accounts.explain", he["q.accounts.explain"].replace("10,000", "20,000")))

print(f"{bad} failed")
sys.exit(1 if bad else 0)
