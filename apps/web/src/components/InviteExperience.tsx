import { Component, lazy, ReactNode, Suspense, useState } from "react";

const Invite3D = lazy(() => import("./Invite3D"));

function canUse3D() {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number };
    const c = document.createElement("canvas");
    const gl = !!(c.getContext("webgl2") || c.getContext("webgl"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const low = (nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2;
    return gl && !reduced && !low;
  } catch { return false; }
}

// Lightweight CSS card for low-end phones, reduced-motion users or no WebGL.
export function InviteFallback() {
  const [open, setOpen] = useState(false);
  return (
    <div className={`scene flex justify-center py-10 ${open ? "open" : ""}`} onClick={() => setOpen(!open)} tabIndex={0} role="button"
      aria-label="Open the sample invitation" onKeyDown={e => (e.key === "Enter" || e.key === " ") && setOpen(!open)}>
      <div className="invite">
        <div className="inner flex flex-col items-center justify-center p-8 text-center">
          <p className="font-serif text-3xl">Together with their families</p><p className="mt-4 text-sm">request the pleasure of your company</p>
        </div>
        <div className="cover flex flex-col items-center justify-center text-center">
          <p className="font-serif text-4xl gold-text">Sri Balaji Cards</p><p className="mt-3 text-sm text-ivory/60">Touch to open</p>
        </div>
      </div>
    </div>
  );
}

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() { return this.state.bad ? <InviteFallback /> : this.props.children; }
}

export default function InviteExperience() {
  const [ok] = useState(canUse3D);
  if (!ok) return <InviteFallback />;
  return <Guard><Suspense fallback={<InviteFallback />}><Invite3D /></Suspense></Guard>;
}
