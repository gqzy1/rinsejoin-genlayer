import { TransactionHashVariant } from "genlayer-js/types";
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
const peer = createAccount(process.env.PEER),
  other = connect(peer);
await guard(c);
if (!log.deploy && send) {
  assert(process.env.SIGNER && process.env.PEER);
  log.peer = peer.address.toLowerCase();
  assert.notEqual(log.peer, account.address.toLowerCase());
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
async function call(id, method, args, error, client = c) {
  const actor = client === c ? log.owner : log.peer;
  if (!log[id] && send) {
    assert.equal(client.account.address.toLowerCase(), actor);
    log[id] = await client.writeContract({
      address,
      functionName: method,
      args,
      fees: await testFees(client),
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
  assert.equal(tx.from_address.toLowerCase(), actor);
  assert.equal(tx.to_address.toLowerCase(), address.toLowerCase());
  checkCall(tx, method, args);
  if (!error && method === spec.review) {
    const votes = tx.consensus_data.validators.map((v) => v.vote);
    assert(votes.includes("agree"));
    console.log("Validator votes", votes);
  }
  console.log(id, log[id], error || "SUCCESS");
}

const key = (i) => log.owner + "/case" + i;
const states = [];
for (const i of [0, 1]) {
  const [first, second] = spec.examples[i];
  const id = key(i);
  await call("open" + i, spec.start, [
    "case" + i,
    log.peer,
    JSON.stringify(first),
  ]);
  const args = [id, JSON.stringify(second)];
  await call("review" + i, spec.review, args, null, other);
  const decision = await read(c, address, id);
  console.log(decision);
  assert.deepEqual(decision.first, first);
  assert.deepEqual(decision.second, second);
  assert.equal(decision.peer, log.peer);
  assert.equal(decision.owner, log.owner);
  assert.equal(decision.proof.status, spec.status[i]);
  await call("act" + i, spec.action, [id], i ? "CLOSED" : null);
  const r = await read(c, address, id);
  assert.deepEqual(r, {
    ...decision,
    status: i ? spec.status[i] : spec.active,
  });
  states.push(r);
}
await call(
  "wrongRole",
  spec.review,
  [key(0), JSON.stringify(spec.examples[0][1])],
  "PEER",
);
if (send) {
  log.states = states;
  save();
}
assert.deepEqual(states, log.states);
const view = (functionName, args) =>
  c.readContract({
    address,
    functionName,
    args,
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  });
assert.equal(Number(await view("credits", [log.owner])), 1);
assert.equal(states[1].proof.credits, 0);
console.log("Verified", address);
