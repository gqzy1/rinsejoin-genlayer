import { createClient } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import {
  TransactionHashVariant,
  transactionResultNumberToName,
  transactionsStatusNumberToName,
} from "genlayer-js/types";

export const connect = (account) =>
  createClient({
    account,
    chain: studionet,
    endpoint: "https://studio.genlayer.com/api",
  });
export async function guard(client) {
  if (
    Number(await client.request({ method: "eth_chainId" })) !== 61999 ||
    BigInt(await client.request({ method: "eth_gasPrice" })) !== 0n
  )
    throw Error("Requires zero-cost StudioNet 61999");
}
export async function read(client, address, key) {
  const result = await client.readContract({
    address,
    functionName: "record",
    args: [key],
    transactionHashVariant: TransactionHashVariant.LATEST_FINAL,
  });
  if (!result) throw Error("No finalized record under this key");
  return JSON.parse(result);
}
export async function final(client, hash, progress = console.log) {
  for (let i = 0; i < 120; i++) {
    if (i) await new Promise((resolve) => setTimeout(resolve, 12000));
    let tx;
    try {
      tx = await client.getTransaction({ hash });
    } catch (e) {
      if (i >= 119) throw e;
      progress("Receipt query unavailable · retrying read");
      continue;
    }
    const status =
      tx.statusName ?? transactionsStatusNumberToName[tx.status] ?? tx.status;
    progress(String(status));
    if (status === "FINALIZED") {
      const leader = tx.consensus_data?.leader_receipt
        ?.filter((x) => x.mode === "leader")
        .at(-1);
      if (
        tx.hash !== hash ||
        transactionResultNumberToName[tx.result] !== "MAJORITY_AGREE" ||
        tx.txExecutionResultName !== "FINISHED_WITH_RETURN" ||
        leader?.execution_result !== "SUCCESS" ||
        tx.leader_only !== false ||
        tx.execution_mode !== "NORMAL"
      )
        throw Error("Execution or consensus failed");
      return tx;
    }
    if (["CANCELED", "UNDETERMINED"].includes(status)) throw Error(status);
  }
  throw Error("Still pending. Check explorer before retrying.");
}

export async function testFees(client) {
  await guard(client);
  const fees = await client.estimateTransactionFees();
  const address = client.account.address;
  if (fees.feeValue > 10n ** 18n) throw Error("Test budget exceeded");
  if ((await client.getBalance({ address })) < fees.feeValue) {
    await client.request({
      method: "sim_fundAccount",
      params: [address, "1000000000000000000"],
    });
    for (let i = 0; i < 15; i++) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      if ((await client.getBalance({ address })) >= fees.feeValue) return fees;
    }
    throw Error("Studio faucet pending");
  }
  return fees;
}
