"""Offline User-1 policy rehearsal. Fictional facts only. No order capability."""
from dataclasses import dataclass, replace


@dataclass(frozen=True)
class Scope:
    revision: int
    openings: tuple
    provider: str = "Provider-A"
    home: str = "Home-1"
    method: str = "insert"


@dataclass(frozen=True)
class Case:
    scope: Scope
    consent: bool = False
    scheduled: bool = False
    visit: tuple = ()  # home, provider, visit reference
    fields: tuple = ()  # scope, visit, per-opening dispositions from field sheet
    acceptance: tuple = ()  # scope and reviewed field return
    offer: tuple = ()  # scope, acceptance, offer ID
    current: bool = False
    approval: tuple = ()


def next_step(c):
    s = c.scope
    if not s.openings or len(set(s.openings)) != len(s.openings):
        return "CHECK_SCOPE"
    if not c.consent:
        return "ASSESSMENT_CONSENT"
    if len(c.visit) != 3 or c.visit[:2] != (s.home, s.provider) or not c.visit[2]:
        return "SITE_VISIT"
    if len(c.fields) != 3 or c.fields[:2] != (s, c.visit):
        return "FIELD_RETURN"
    rows = c.fields[2]
    if len(rows) != len(s.openings) or set(dict(rows)) != set(s.openings):
        return "CHECK_COVERAGE"
    for opening, result in rows:
        if result != "verified":
            return "HOLD " + opening
    if c.acceptance != (s, c.fields):
        return "PROVIDER_ACCEPTANCE"
    if (not c.current or len(c.offer) != 3 or
            c.offer[:2] != (s, c.acceptance) or not c.offer[2]):
        return "STORE_ANSWER"
    if c.approval != c.offer:
        return "OWNER_APPROVAL"
    return "REVIEW_SEPARATE_ORDER_ACTION"


def check(label, case, expected):
    actual = next_step(case)
    if actual != expected:
        raise AssertionError((label, expected, actual))
    print(label, '=>', actual)


if __name__ == "__main__":
    a, b, d = "W-003", "W-007", "W-014"
    original = Scope(1, (a, b, d))
    draft = Case(original)
    check("Draft", draft, "ASSESSMENT_CONSENT")
    booked = replace(draft, consent=True, scheduled=True)
    check("Appointment only", booked, "SITE_VISIT")
    visit = ("Home-1", "Provider-A", "visit-1")
    seen = replace(booked, visit=visit)
    check("Visit alone", seen, "FIELD_RETURN")
    clear = ((a, "verified"), (b, "verified"))
    partial = replace(seen, fields=(original, visit, clear))
    check("Missing third opening", partial, "CHECK_COVERAGE")
    held = replace(seen, fields=(original, visit, clear + ((d, "flashing"),)))
    check("Failed flashing", held, "HOLD W-014")
    subset = Scope(2, (a, b))
    revised = replace(held, scope=subset)
    check("Stale field return", revised, "FIELD_RETURN")
    confirmed = replace(revised, fields=(subset, visit, clear))
    check("Reconfirmed subset", confirmed, "PROVIDER_ACCEPTANCE")
    accepted = replace(confirmed, acceptance=(subset, confirmed.fields))
    check("Provider agreed", accepted, "STORE_ANSWER")
    priced = replace(accepted, offer=(subset, accepted.acceptance, "Q2"), current=True)
    check("Current quote", priced, "OWNER_APPROVAL")
    ready = replace(priced, approval=priced.offer)
    check("Exact approval", ready, "REVIEW_SEPARATE_ORDER_ACTION")
    check("Expired", replace(ready, current=False), "STORE_ANSWER")
    check("Repriced", replace(ready, offer=(subset, accepted.acceptance, "Q3")), "OWNER_APPROVAL")
    check("New provider", replace(ready, scope=replace(subset, provider="B")), "SITE_VISIT")
    check("Changed method", replace(ready, scope=replace(subset, method="full-frame")), "FIELD_RETURN")
    check("Wrong home", replace(ready, scope=replace(subset, home="Home-2")), "SITE_VISIT")
