"""Local state-machine checks with supplied model observations."""
import json
import unittest
from pathlib import Path
from types import SimpleNamespace

spec = json.loads(Path("cases.json").read_text())
owner, peer = ["0x" + x * 40 for x in "ab"]
identity = lambda f: f
gl = SimpleNamespace(Contract=object, public=SimpleNamespace(write=identity, view=identity),
                     vm=SimpleNamespace(UserError=ValueError, Return=SimpleNamespace),
                     message=SimpleNamespace(), nondet=SimpleNamespace())
scope = dict(gl=gl, TreeMap=dict, u256=int)
src = Path("contract.py").read_text()
exec(src[src.index("import json"):], scope)


class Protocol(unittest.TestCase):
    def setUp(self):
        self.c = scope["Rinsejoin"]()
        self.c.records = {}
        self.c.balances = {}
        self.first, self.second = spec["examples"][0]
        self.start = getattr(self.c, spec["start"])
        self.reply = getattr(self.c, spec["review"])
        self.act = getattr(self.c, spec["action"])
        gl.message.sender_address = owner
        self.key = self.start("alpha", peer, json.dumps(self.first))
        self.assertEqual(self.state(), "PENDING")

    def state(self):
        return json.loads(self.c.record(self.key))["status"]

    def resolve(self, leader, independent):
        gl.message.sender_address = peer
        answers = iter([leader, independent])
        gl.nondet.exec_prompt = lambda *a, **k: next(answers)

        def compare(observe, validate):
            proposal = gl.vm.Return(calldata=observe())
            if not validate(proposal):
                raise ValueError("DISAGREE")
            return proposal.calldata

        gl.vm.run_nondet_unsafe = compare
        self.reply(self.key, json.dumps(self.second))

    def test_wrong_party(self):
        with self.assertRaisesRegex(ValueError, "PEER"):
            self.reply(self.key, json.dumps(self.second))
        with self.assertRaisesRegex(ValueError, "CLOSED"):
            self.act(self.key)

    def test_no_overwrite_or_self_invite(self):
        for tag, addr in [("alpha", peer), ("beta", owner), ("bad/", peer), ("beta","0x"+"0"*40)]:
            with self.assertRaises(ValueError):
                self.start(tag, addr, json.dumps(self.first))

    def test_inconclusive(self):
        self.resolve({"unclear": True}, {"unclear": True})
        self.assertEqual(self.state(), "REVIEW")
        with self.assertRaisesRegex(ValueError, "CLOSED"):
            self.reply(self.key, json.dumps(self.second))
        gl.message.sender_address = owner
        with self.assertRaisesRegex(ValueError, "CLOSED"):
            self.act(self.key)

    def test_material_disagreement(self):
        with self.assertRaisesRegex(ValueError, "DISAGREE"):
            self.resolve(GOOD, BAD)
        self.assertEqual(self.state(), "PENDING")

    def test_bad_observation(self):
        with self.assertRaises(ValueError):
            self.resolve(INVALID, INVALID)
        self.assertEqual(self.state(), "PENDING")

    def test_distinct_equivalent_observations(self):
        self.resolve(GOOD, EQUIV)
        self.assertEqual(self.state(), spec["status"][0])
        with self.assertRaisesRegex(ValueError, "OWNER"):
            self.act(self.key)
        gl.message.sender_address = owner
        self.act(self.key)
        self.assertEqual(self.state(), spec["active"])
        with self.assertRaisesRegex(ValueError, "CLOSED"):
            self.act(self.key)
        self.assertEqual(self.c.credits(owner), 1)
        self.assertEqual(self.c.credits(peer), 0)

    def test_no_causal_link(self):
        obj = dict(GOOD, caused=False)
        self.resolve(obj,obj)
        self.assertEqual(self.state(), "REVIEW")

    def test_negative(self):
        self.resolve(BAD, BAD)
        gl.message.sender_address = owner
        with self.assertRaisesRegex(ValueError, "CLOSED"):
            self.act(self.key)

    def test_sizes(self):
        for lines in [[], [" "], ["a"*401]*4]:
            with self.assertRaises(ValueError):
                scope["lines"](json.dumps(lines), 1, 4)

GOOD = dict(term="Hand wash only", process="tumble dried", breach=True, authorized=False, caused=True)
EQUIV = dict(GOOD, term="Never tumble dry", process="We tumble dried")
BAD = dict(GOOD, authorized=True)
INVALID = dict(GOOD, process="invented evidence")
