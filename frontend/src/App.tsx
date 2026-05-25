import { useState } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ACCENT = "#94a3b8";

const ABI = [
  { name: "setAlarm", type: "function", stateMutability: "nonpayable", inputs: [{ name: "label", type: "string" }, { name: "triggerAt", type: "uint256" }], outputs: [{ type: "uint256" }] },
  { name: "trigger", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "cancel", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getAlarm", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ type: "tuple", components: [{ name: "owner", type: "address" }, { name: "label", type: "string" }, { name: "triggerAt", type: "uint256" }, { name: "triggered", type: "bool" }, { name: "cancelled", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyAlarms", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256[]" }] },
  { name: "getPending", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "tuple[]", components: [{ name: "owner", type: "address" }, { name: "label", type: "string" }, { name: "triggerAt", type: "uint256" }, { name: "triggered", type: "bool" }, { name: "cancelled", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "totalAlarms", type: "function", stateMutability: "view", inputs: [], outputs: [{ type: "uint256" }] },
] as const;

const s: Record<string, React.CSSProperties> = {
  page: { minHeight: "100vh", background: "#080b14", color: "#e2e8f0", fontFamily: "Inter,sans-serif", padding: "24px" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 },
  title: { fontSize: 24, fontWeight: 700, color: ACCENT },
  tabs: { display: "flex", gap: 8, marginBottom: 24 },
  tab: (a: boolean) => ({ padding: "8px 20px", borderRadius: 8, border: "none", cursor: "pointer", background: a ? ACCENT : "#1e2533", color: a ? "#000" : "#94a3b8", fontWeight: 600 }),
  card: { background: "#111827", borderRadius: 12, padding: 20, marginBottom: 16, border: "1px solid #1e2533" },
  label: { display: "block", fontSize: 13, color: "#94a3b8", marginBottom: 6 },
  input: { width: "100%", background: "#1e2533", border: "1px solid #374151", borderRadius: 8, padding: "10px 14px", color: "#e2e8f0", fontSize: 14, boxSizing: "border-box" as const, marginBottom: 14 },
  btn: { background: ACCENT, color: "#000", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, cursor: "pointer", fontSize: 14, marginRight: 8 },
};

function AlarmCard({ id }: { id: bigint }) {
  const { data } = useReadContract({ address: ADDR, abi: ABI, functionName: "getAlarm", args: [id] });
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash });
  if (!data) return null;
  const [, label, triggerAt, triggered, cancelled] = data as [string, string, bigint, boolean, boolean, bigint];
  const ready = Date.now() / 1000 >= Number(triggerAt);
  const date = new Date(Number(triggerAt) * 1000);
  const status = cancelled ? "Cancelled" : triggered ? "Triggered" : ready ? "Ready!" : "Pending";
  const statusColor = cancelled ? "#64748b" : triggered ? "#4ade80" : ready ? ACCENT : "#f59e0b";
  return (
    <div style={s.card}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <span style={{ fontWeight: 700 }}>⏰ {label}</span>
          <span style={{ marginLeft: 8, fontSize: 12, color: statusColor }}>{status}</span>
        </div>
        <span style={{ fontSize: 13, color: "#64748b" }}>{date.toLocaleString()}</span>
      </div>
      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
        {ready && !triggered && !cancelled && <button style={{ ...s.btn, opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "trigger", args: [id] })} disabled={isPending || isLoading}>Trigger</button>}
        {!triggered && !cancelled && <button style={{ ...s.btn, background: "#1e2533", color: "#fb7185", opacity: isPending || isLoading ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "cancel", args: [id] })} disabled={isPending || isLoading}>Cancel</button>}
      </div>
    </div>
  );
}

export default function App() {
  const { isConnected } = useAccount();
  const [tab, setTab] = useState<"alarms" | "set">("alarms");
  const [label, setLabel] = useState(""); const [triggerDate, setTriggerDate] = useState("");
  const { writeContract, data: hash, isPending } = useWriteContract();
  const { isLoading: confirming } = useWaitForTransactionReceipt({ hash });
  const { data: myAlarms } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyAlarms" });
  const { data: total } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalAlarms" });

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div><div style={s.title}>⏰ ChainClock</div><div style={{ fontSize: 13, color: "#64748b" }}>On-chain time alarms • {total?.toString() ?? 0} alarms</div></div>
        <ConnectButton />
      </div>
      {!isConnected ? <div style={{ textAlign: "center", padding: 60, color: "#64748b" }}>Connect wallet to set on-chain alarms</div> : (
        <>
          <div style={s.tabs}>
            <button style={s.tab(tab === "alarms")} onClick={() => setTab("alarms")}>My Alarms ({(myAlarms as bigint[])?.length ?? 0})</button>
            <button style={s.tab(tab === "set")} onClick={() => setTab("set")}>Set Alarm</button>
          </div>
          {tab === "alarms" && <div>{(myAlarms as bigint[])?.length ? (myAlarms as bigint[]).map(id => <AlarmCard key={id.toString()} id={id} />) : <div style={{ color: "#64748b", padding: 20 }}>No alarms set</div>}</div>}
          {tab === "set" && (
            <div style={s.card}>
              <label style={s.label}>Alarm Label</label>
              <input style={s.input} value={label} onChange={e => setLabel(e.target.value)} placeholder="Wake up! / Meeting time / etc..." />
              <label style={s.label}>Trigger Date & Time</label>
              <input type="datetime-local" style={s.input} value={triggerDate} onChange={e => setTriggerDate(e.target.value)} />
              <button style={{ ...s.btn, opacity: (isPending || confirming) ? 0.6 : 1 }} onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "setAlarm", args: [label, BigInt(Math.floor(new Date(triggerDate).getTime() / 1000))] })} disabled={isPending || confirming}>
                {isPending || confirming ? "Setting..." : "Set Alarm"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
