"""Fixed fictional cohort only. No input files, publication, contact or live market data."""
from calendar import isleap
from dataclasses import dataclass, replace
from datetime import date, timedelta
from fractions import Fraction
from statistics import median
import unittest

REGION = "Piedmont Triad, NC"
START, END = date(2025, 12, 22), date(2026, 12, 22)
SCOPE = "architectural asphalt replacement, 6/12, one tear-off layer, four deck sheets"
TEST_FLOOR = 5  # Exercise only. Never a production release rule.


@dataclass(frozen=True)
class Roof:
    project: int
    household: int
    revision: int = 1
    region: str = REGION
    completed: date | None = date(2026, 10, 1)
    scope: str = SCOPE
    consent_revision: int | None = None
    statistics: bool = False
    card: bool = False
    share_price: bool = False
    share_outcome: bool = False
    withdrawn: bool = False
    expires: date = date(2027, 1, 1)
    currency: str = "USD"
    basis: str = "settled"
    all_in: bool = True
    paid_cents: int = 1_560_000
    invoice_cents: int = 1_560_000
    quote_cents: int = 1_420_000
    area_ft2: int = 3000
    area_basis: str = "installed roof"
    purchased_squares: int = 33
    callbacks: int | None = 0


def rate(r):
    """Exact cents per installed square for this fixed cost boundary."""
    if (r.completed is None or r.completed > END or r.basis != "settled"
            or r.currency != "USD" or not r.all_in or r.area_basis != "installed roof"
            or type(r.area_ft2) is not int or r.area_ft2 <= 0
            or type(r.paid_cents) is not int or r.paid_cents < 0
            or r.invoice_cents != r.paid_cents):
        return None
    return Fraction(100 * r.paid_cents, r.area_ft2)


def current(rows):
    # Supersede before filtering. Conflicting copies of a revision fail closed.
    by_project = {}
    for r in rows:
        by_project.setdefault(r.project, {}).setdefault(r.revision, set()).add(r)
    for versions in by_project.values():
        latest = versions[max(versions)]
        if len(latest) == 1:
            yield next(iter(latest))


def eligible(r):
    return (r.region == REGION and r.scope == SCOPE and r.completed is not None
            and START < r.completed <= END and r.expires > END
            and r.consent_revision == r.revision and not r.withdrawn)


def search(rows, region, *, cards=False):
    if region != REGION:
        return "ASK_BEFORE_CHANGING_REGION"
    pool = [r for r in current(rows) if eligible(r)]
    if cards:
        # Fictional view of separately approved fields. No IDs or private history.
        results = []
        for r in pool:
            if not r.card:
                continue
            item = {"region": REGION, "scope": SCOPE, "evidence": "simulated"}
            if r.share_price and rate(r) is not None:
                item["USD_cents_per_square"] = rate(r)
            if r.share_outcome:
                item["callbacks_at_closeout"] = r.callbacks
            if len(item) > 3:
                results.append(item)
        return results
    priced = [r for r in pool if r.statistics and r.share_price and rate(r) is not None]
    if len({r.household for r in priced}) < TEST_FLOOR:
        return "INSUFFICIENT_SHAREABLE_EVIDENCE"
    values = sorted(rate(r) for r in priced)
    return {"evidence": "simulated", "region": REGION, "scope": SCOPE,
            "period": (START + timedelta(days=1), END), "projects": len(values),
            "median_USD_cents_per_square": median(values),
            "distribution_below_500_500_to_549_550_plus":
                (sum(v < 50000 for v in values), sum(50000 <= v < 55000 for v in values),
                 sum(v >= 55000 for v in values))}


def invite(completed, helper, already_offered, declined):
    return completed and helper and not already_offered and not declined


def due(day, closed, permissions, sent):
    def anniversary(years):
        year = closed.year + years
        if closed.month == 2 and closed.day == 29 and not isleap(year):
            return date(year, 2, 28)
        return closed.replace(year=year)
    schedule = {"30d": closed + timedelta(days=30), "1y": anniversary(1),
                "5y": anniversary(5)}
    return {k for k, d in schedule.items() if d == day and k in permissions and k not in sent}


def fixtures():
    return [Roof(i, i, statistics=True, share_price=True, consent_revision=1,
                 invoice_cents=price * 3000, paid_cents=price * 3000)
            for i, price in enumerate((480, 500, 520, 540, 560))]


class Regional(unittest.TestCase):
    def setUp(self):
        self.rows = fixtures()
        self.r = self.rows[2]

    def test_installed_denominator(self):
        self.assertEqual(rate(self.r), 52000)
        self.assertEqual(rate(replace(self.r, purchased_squares=40)), 52000)
        self.assertEqual(rate(replace(self.r, paid_cents=0, invoice_cents=0)), 0)

    def test_incomparable_prices(self):
        for change in (dict(area_ft2=0), dict(area_basis="floor"), dict(basis="quote"),
                       dict(basis="invoiced"), dict(all_in=False), dict(currency="CAD"),
                       dict(paid_cents=500), dict(completed=None)):
            self.assertIsNone(rate(replace(self.r, **change)))

    def test_exact_region(self):
        self.assertEqual(search(self.rows, "50 miles from Greensboro"),
                         "ASK_BEFORE_CHANGING_REGION")

    def test_median_distribution_and_no_reader_contribution(self):
        result = search(self.rows + self.rows, REGION)
        self.assertEqual(result["projects"], 5)
        self.assertEqual(result["median_USD_cents_per_square"], 52000)
        self.assertEqual(result["distribution_below_500_500_to_549_550_plus"], (1, 3, 1))

    def test_statistics_never_make_cards(self):
        self.assertEqual(search(self.rows, REGION, cards=True), [])

    def test_card_only_and_outcome_only(self):
        card = replace(self.r, card=True, statistics=False, share_price=False,
                       share_outcome=True, callbacks=None)
        result = search([card], REGION, cards=True)[0]
        self.assertEqual(set(result), {"region", "scope", "evidence", "callbacks_at_closeout"})
        self.assertIsNone(result["callbacks_at_closeout"])
        self.assertEqual(search([card] + self.rows[:2] + self.rows[3:], REGION),
                         "INSUFFICIENT_SHAREABLE_EVIDENCE")

    def test_no_inherited_or_stale_permission(self):
        for change in (dict(withdrawn=True), dict(consent_revision=None),
                       dict(expires=END), dict(region="elsewhere"), dict(completed=START),
                       dict(scope="repair"), dict(share_price=False)):
            edited = replace(self.r, revision=2, **{"consent_revision": 2, **change})
            self.assertEqual(search(self.rows + [edited], REGION),
                             "INSUFFICIENT_SHAREABLE_EVIDENCE")
        self.assertEqual(search(self.rows + [replace(self.r, revision=2)], REGION),
                         "INSUFFICIENT_SHAREABLE_EVIDENCE")

    def test_conflict_or_repeated_household(self):
        for extra in [replace(self.r, withdrawn=True), replace(self.r, revision=2,
                      household=0, consent_revision=2)]:
            self.assertEqual(search(self.rows + [extra], REGION),
                             "INSUFFICIENT_SHAREABLE_EVIDENCE")

    def test_followup_does_not_duplicate_price(self):
        newer = replace(self.r, revision=2, consent_revision=2, callbacks=1)
        self.assertEqual(search([newer] + self.rows, REGION)["projects"], 5)

    def test_invitation_is_optional(self):
        self.assertTrue(invite(True, True, False, False))
        for case in ((False, True, False, False), (True, False, False, False),
                     (True, True, True, False), (True, True, False, True)):
            self.assertFalse(invite(*case))

    def test_reminder_permissions(self):
        closed = date(2024, 2, 29)
        for name, when in (("30d", date(2024, 3, 30)), ("1y", date(2025, 2, 28)),
                           ("5y", date(2029, 2, 28))):
            self.assertEqual(due(when, closed, {name}, set()), {name})
            self.assertFalse(due(when, closed, set(), set()))
            self.assertFalse(due(when, closed, {name}, {name}))
            self.assertFalse(due(when + timedelta(days=1), closed, {name}, set()))


if __name__ == "__main__":
    result = search(fixtures(), REGION)
    start, end = result["period"]
    price = result["median_USD_cents_per_square"] / 100
    print(f"Fictional example only | {REGION} | {start} through {end}")
    print(f"{result['projects']} simulated jobs | {SCOPE}")
    print(f"Median USD {float(price):.2f} per installed square")
    print("Below $500 / $500 to under $550 / $550 and up:",
          result["distribution_below_500_500_to_549_550_plus"])
    unittest.main(verbosity=2)
