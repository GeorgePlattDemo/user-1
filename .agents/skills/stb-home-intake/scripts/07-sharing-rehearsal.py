"""Offline fictional sharing contract checks. No network, storage or posting."""
import hashlib
import json
import unittest
from dataclasses import dataclass, replace

# Closed example vocabulary. Never serialize the private source as a card.
BASE = {
    "schema": "stb.example/1",
    "evidence": "simulated",
    "scope": "two installed window inserts with upgraded glass",
}
PRICE = {
    "price": {"basis": "paid", "USD_cents": 149000,
              "excludes": ["tax", "trim", "disposal"]}
}
OUTCOME = {
    "outcome": {"months": 3, "owner_report": "less afternoon heat", "callbacks": 1}
}
CHOICES = (frozenset({"price"}), frozenset({"outcome"}),
           frozenset({"price", "outcome"}))


def preview(fields):
    if fields == frozenset():
        return None
    if fields not in CHOICES:
        raise ValueError("unsupported projection")
    card = dict(BASE)
    if "price" in fields:
        card.update(PRICE)
    if "outcome" in fields:
        card.update(OUTCOME)
    return json.dumps(card, sort_keys=True, separators=(",", ":")).encode("utf-8")


def digest(payload):
    return hashlib.sha256(payload).hexdigest()


@dataclass(frozen=True)
class Decision:
    audience: str
    purpose: str
    revision: int
    fields: frozenset
    sha256: str
    expires: int
    approved: bool = False
    revoked: bool = False


def matches(payload, decision, *, audience="social-demo", revision=2, now=5):
    """Compare a fictional in-memory preview with a private fixture only."""
    if not decision or not decision.approved or decision.revoked:
        return False
    if not (decision.audience == audience == "social-demo"
            and decision.purpose == "social-preview"
            and revision == decision.revision and now < decision.expires
            and decision.fields in CHOICES and isinstance(payload, bytes)):
        return False
    return payload == preview(decision.fields) and digest(payload) == decision.sha256


class Sharing(unittest.TestCase):
    def setUp(self):
        self.body = preview(CHOICES[2])
        self.approval = Decision("social-demo", "social-preview", 2, CHOICES[2],
                                 digest(self.body), 10, approved=True)

    def test_private_default(self):
        self.assertIsNone(preview(frozenset()))
        self.assertFalse(matches(self.body, None))
        self.assertFalse(matches(self.body, replace(self.approval, approved=False)))

    def test_exact_fields_and_no_private_links(self):
        for fields in CHOICES:
            data = preview(fields)
            self.assertEqual(set(json.loads(data)), set(BASE) | fields)
            self.assertEqual(b"149000" in data, "price" in fields)
            self.assertEqual(b"callbacks" in data, "outcome" in fields)
            approval = replace(self.approval, fields=fields, sha256=digest(data))
            self.assertTrue(matches(data, approval))
        with self.assertRaises(ValueError):
            preview(frozenset({"address"}))

    def test_service_access_is_separate(self):
        for purpose in ("quote", "measure", "community", "external-ai"):
            self.assertFalse(matches(self.body, replace(self.approval, purpose=purpose)))

    def test_destination_or_revision_changes(self):
        self.assertFalse(matches(self.body, self.approval, audience="neighbor"))
        self.assertFalse(matches(self.body, self.approval, revision=3))

    def test_expiration_or_withdrawal(self):
        self.assertFalse(matches(self.body, self.approval, now=10))
        self.assertFalse(matches(self.body, replace(self.approval, revoked=True)))

    def test_exact_preview_required(self):
        self.assertFalse(matches(preview(CHOICES[1]), self.approval))
        self.assertFalse(matches(self.body + b" ", self.approval))
        self.assertFalse(matches(self.body, replace(self.approval, sha256="")))

    def test_unexpected_fields_even_with_matching_digest(self):
        for key in ("address", "home_id", "source_hash", "invoice", "photo"):
            data = json.dumps({**json.loads(self.body), key: "example"}).encode()
            self.assertFalse(matches(data, replace(self.approval, sha256=digest(data))))


if __name__ == "__main__":
    unittest.main(verbosity=2)
