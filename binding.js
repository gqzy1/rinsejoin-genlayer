import { abi } from "genlayer-js";
import assert from "node:assert/strict";
export function checkCall(tx, method, args) {
  const data = tx.data.calldata;
  const bytes = Buffer.from(data.base64 ?? data, "base64");
  const decoded = abi.calldata.decode(bytes);
  const call = decoded instanceof Map ? Object.fromEntries(decoded) : decoded;
  assert.equal(call[""], method);
  assert.deepEqual([...call.args], args);
}
