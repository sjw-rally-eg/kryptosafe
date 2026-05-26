import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { parseEther, formatEther } from "viem";
const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "deposit", type: "function", stateMutability: "payable", inputs: [{ name: "label", type: "string" }, { name: "unlockAt", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "withdraw", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getDeposit", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "owner", type: "address" }, { name: "amount", type: "uint256" }, { name: "unlockAt", type: "uint256" }, { name: "label", type: "string" }, { name: "withdrawn", type: "bool" }] },
  { name: "getMyDeposits", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "totalDeposits", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;
const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: "#34d399" },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? "#34d399" : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: "#34d399", color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};
function DepCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getDeposit", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [, amount, unlockAt, label, withdrawn] = data as [string, bigint, bigint, string, boolean];
  const unlocked = Date.now() / 1000 >= Number(unlockAt);
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontWeight: 700 }}>🔐 {label || "Deposit #" + id}</span>
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 12, background: withdrawn ? "#1e2533" : unlocked ? "#34d39922" : "#15803d22", color: withdrawn ? "#64748b" : unlocked ? "#34d399" : "#4ade80" }}>{withdrawn ? "Withdrawn" : unlocked ? "Unlocked" : "Locked"}</span>
      </div>
      <div style={{ color: "#34d399", fontWeight: 700, marginBottom: 8 }}>{formatEther(amount)} ETH</div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 8 }}>Unlocks: {new Date(Number(unlockAt) * 1000).toLocaleDateString()}</div>
      {!withdrawn && unlocked && <button style={{ ...s.btn, fontSize: 12, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "withdraw", args: [id] })} disabled={isPending || isLoading}>{isPending || isLoading ? "Withdrawing..." : "Withdraw ETH"}</button>}
    </div>
  );
}
export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"mine" | "create">("mine");
  const [form, setForm] = useState({ label: "", amount: "0.01", unlockDate: "" });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myDeposits } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyDeposits" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalDeposits" });
  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>🔐 KryptoSafe</div><div style={{ fontSize: 13, color: "#64748b" }}>Time-locked ETH vault • {total?.toString() ?? 0} deposits</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to deposit or withdraw</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "mine")} onClick={() => setTab("mine")}>My Deposits</button>
            <button style={s.tab(tab === "create")} onClick={() => setTab("create")}>Create</button>
          </div>
          {tab === "mine" && <div>{(myDeposits as bigint[])?.length ? (myDeposits as bigint[]).map(id => <DepCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No deposits yet</div>}</div>}
          {tab === "create" && (
            <div style={s.card}>
              <div style={{ fontWeight: 700, marginBottom: 16 }}>Create Deposit</div>
              <label style={s.label}>Label</label>
              <input style={s.input} value={form.label} onChange={e => setForm({ ...form, label: e.target.value })} placeholder="Savings, goal, gift..." />
              <label style={s.label}>Amount (ETH)</label>
              <input type="number" style={s.input} value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} step="0.001" />
              <label style={s.label}>Unlock Date</label>
              <input type="datetime-local" style={s.input} value={form.unlockDate} onChange={e => setForm({ ...form, unlockDate: e.target.value })} />
              <button style={{ ...s.btn, opacity: isPending || confirming ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "deposit", args: [form.label, BigInt(Math.floor(new Date(form.unlockDate).getTime() / 1000))], value: parseEther(form.amount || "0") })} disabled={isPending || confirming}>{isPending || confirming ? "Locking..." : "Lock ETH 🔐"}</button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
