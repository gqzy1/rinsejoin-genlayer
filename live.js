import { createAccount } from "genlayer-js";
import { readFileSync as file, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { connect, guard, read, final, testFees } from "./network.js";
import { checkCall } from "./binding.js";
import spec from "./cases.json" with { type: "json" };
const send = process.argv.includes("--deploy"),
  path = "evidence.json";
const log = existsSync(path) ? JSON.parse(file(path)) : {},
  save = () => writeFileSync(path, JSON.stringify(log, null, 2) + "\n");
const account = createAccount(process.env.SIGNER),
  c = connect(account),
  code = file("contract.py"),
  sha = (x) => createHash("sha256").update(x).digest("hex");
await guard(c);
if (!log.deploy && send) {
  assert(process.env.SIGNER);
  log.owner = account.address.toLowerCase();
  log.sha256 = sha(code);
  log.deploy = await c.deployContract({
    code,
    args: [],
    leaderOnly: false,
    fees: await testFees(c),
  });
  save();
}
console.log(log.deploy);
const dep = await final(c, log.deploy);
const address =
  dep.data?.contract_address ??
  dep.txDataDecoded?.contractAddress ??
  dep.to_address;
assert.equal(dep.from_address.toLowerCase(), log.owner);
assert.equal(sha(await c.getContractCode(address)), sha(code));
assert.equal(log.sha256, sha(code));
if (log.address) assert.equal(log.address, address);
log.address = address;
if (send) save();
async function call(id, method, args, error) {
  if (!log[id] && send) {
    assert.equal(account.address.toLowerCase(), log.owner);
    log[id] = await c.writeContract({
      address,
      functionName: method,
      args,
      fees: await testFees(c),
      leaderOnly: false,
    });
    save();
  }
  assert(log[id]);
  let tx;
  if (!error) tx = await final(c, log[id]);
  else {
    for (let i = 0; i < 100; i++) {
      tx = await c.getTransaction({ hash: log[id] });
      if (tx.statusName === "FINALIZED") break;
      await new Promise((r) => setTimeout(r, 4000));
    }
    assert.equal(tx.statusName, "FINALIZED");
    assert.equal(tx.result_name, "MAJORITY_AGREE");
    assert.equal(tx.leader_only, false);
    const leader = tx.consensus_data.leader_receipt
      .filter((x) => x.mode === "leader")
      .at(-1);
    assert.equal(leader.execution_result, "ERROR");
    assert.equal(leader.result.payload, error);
  }
  assert.equal(tx.hash, log[id]);
  assert.equal(tx.from_address.toLowerCase(), log.owner);
  assert.equal(tx.to_address.toLowerCase(), address.toLowerCase());
  checkCall(tx, method, args);
  console.log(id, log[id], error || "SUCCESS");
}
const args = (i) => ["case" + i, JSON.stringify(spec.examples[i])];
const key = (i) => log.owner + "/case" + i;
for (const i of [0, 1]) {
  await call("entry" + i, spec.method, args(i));
  const r = await read(c, address, key(i));
  console.log(r);
  assert.deepEqual(r.source, spec.examples[i]);
  assert.equal(r.proof.ready, i === 0);
}
await call("seal", "seal", [key(0)]);
await call("duplicate", spec.method, args(1), "EXISTS");
await call("blocked", "seal", [key(1)], "CLOSED");
const states = await Promise.all([0, 1].map((i) => read(c, address, key(i))));
assert.deepEqual(
  states.map((r) => r.status),
  ["SEALED", "BLOCKED"],
);
if (send) {
  log.states = states;
  save();
}
assert.deepEqual(states, log.states);
console.log("Verified", address);
