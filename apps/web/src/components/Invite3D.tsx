import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface Design { name: string; bg: [string, string]; accent: string; ink: string }
const designs: Design[] = [
  { name: "Royal Gold", bg: ["#2a2418", "#0a0908"], accent: "#c9a96e", ink: "#f3eee3" },
  { name: "Temple Red", bg: ["#6b1a1a", "#240808"], accent: "#e2c58a", ink: "#f3eee3" },
  { name: "Ivory Lotus", bg: ["#f3eee3", "#d8c9a3"], accent: "#8c7344", ink: "#1a1918" },
];

const W = 512, H = 704;
function tex(draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const serif = (px: number, w = 500) => `${w} ${px}px "Cormorant Garamond", Georgia, serif`;
function centered(g: CanvasRenderingContext2D, lines: [string, number][], y: number, color: string) {
  g.fillStyle = color; g.textAlign = "center";
  lines.forEach(([s, px], i) => { g.font = serif(px); g.fillText(s, W / 2, y + i * (px + 18)); });
}
function cover(d: Design, back = false) {
  return tex(g => {
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, d.bg[0]); gr.addColorStop(1, d.bg[1]);
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = d.accent; g.lineWidth = 3; g.strokeRect(28, 28, W - 56, H - 56);
    g.lineWidth = 1; g.strokeRect(42, 42, W - 84, H - 84);
    if (back) centered(g, [["Sri Balaji Cards", 44], ["Hyderabad", 28]], H / 2 - 10, d.accent);
    else centered(g, [["Sri Balaji", 76], ["Cards", 76], [d.name, 30]], H / 2 - 80, d.accent);
  });
}
const page = (lines: [string, number][], y: number) =>
  tex(g => { g.fillStyle = "#f3eee3"; g.fillRect(0, 0, W, H); g.strokeStyle = "#c9a96e"; g.lineWidth = 2; g.strokeRect(30, 30, W - 60, H - 60); centered(g, lines, y, "#1a1918"); });

function shadowTex() {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, "rgba(0,0,0,.65)"); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
}

function Card({ d, open, flip, drag }: { d: Design; open: boolean; flip: boolean; drag: React.MutableRefObject<number> }) {
  const root = useRef<THREE.Group>(null!), lid = useRef<THREE.Group>(null!);
  const t = useMemo(() => ({
    front: cover(d), back: cover(d, true),
    inner: page([["Together with their families", 40], ["request the pleasure", 30], ["of your company", 30]], 250),
    blessing: page([["With the blessings", 36], ["of our elders", 36]], 300),
    shadow: shadowTex(),
  }), [d]);
  useEffect(() => () => Object.values(t).forEach(x => x.dispose()), [t]);
  const edge = <meshStandardMaterial color="#e4d9bd" />;
  useFrame((_, dt) => {
    const k = 1 - Math.pow(0.0005, dt);
    lid.current.rotation.y += ((open ? -Math.PI * 0.93 : 0) - lid.current.rotation.y) * k;
    root.current.rotation.y += (((flip ? Math.PI : 0) + drag.current) - root.current.rotation.y) * k;
    root.current.position.x += ((open ? 0.8 : 0) - root.current.position.x) * k;
  });
  return (
    <>
      <group ref={root} rotation={[0.05, 0, 0]}>
        <mesh>{/* right page, with the back of the card behind it */}
          <boxGeometry args={[1.6, 2.2, 0.02]} />
          {[edge, edge, edge, edge].map((m, i) => <meshStandardMaterial key={i} color="#e4d9bd" attach={`material-${i}`} />)}
          <meshStandardMaterial map={t.inner} roughness={0.8} attach="material-4" />
          <meshStandardMaterial map={t.back} roughness={0.5} attach="material-5" />
        </mesh>
        <group ref={lid} position={[-0.8, 0, 0.02]}>
          <mesh position={[0.8, 0, 0]}>
            <boxGeometry args={[1.6, 2.2, 0.03]} />
            {[0, 1, 2, 3].map(i => <meshStandardMaterial key={i} color={d.accent} metalness={0.6} roughness={0.4} attach={`material-${i}`} />)}
            <meshStandardMaterial map={t.front} roughness={0.35} metalness={0.25} attach="material-4" />
            <meshStandardMaterial map={t.blessing} roughness={0.8} attach="material-5" />
          </mesh>
        </group>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.3, 0]}>
        <planeGeometry args={[4, 1.4]} /><meshBasicMaterial map={t.shadow} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

export default function Invite3D() {
  const [di, setDi] = useState(0), [open, setOpen] = useState(false), [flip, setFlip] = useState(false), [full, setFull] = useState(false);
  const drag = useRef(0), start = useRef<{ x: number; d: number } | null>(null), moved = useRef(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === "Escape" && setFull(false); window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const btn = "btn btn-line !px-4 !py-2";
  return (
    <div className={full ? "fixed inset-0 z-50 flex flex-col bg-ink p-4" : "w-full"}>
      <div className={full ? "min-h-0 flex-1" : "h-[420px] md:h-[480px]"}
        style={{ touchAction: "pan-y", cursor: "grab" }} role="img" aria-label={`Interactive 3D invitation, ${designs[di].name} design. Drag to turn it.`}
        onPointerDown={e => { start.current = { x: e.clientX, d: drag.current }; moved.current = false; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={e => { if (!start.current) return; const dx = e.clientX - start.current.x; if (Math.abs(dx) > 5) moved.current = true; drag.current = Math.max(-0.9, Math.min(0.9, start.current.d + dx * 0.008)); }}
        onPointerUp={() => { start.current = null; if (!moved.current) setOpen(o => !o); }}>
        <Canvas dpr={[1, 1.75]} camera={{ position: [0, 0, 4.6], fov: 35 }} gl={{ antialias: true }}>
          <ambientLight intensity={1.1} /><directionalLight position={[2, 3, 4]} intensity={2.2} /><pointLight position={[-3, -1, 3]} intensity={6} color="#ffd9a0" />
          <Card d={designs[di]} open={open} flip={flip} drag={drag} />
        </Canvas>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        {designs.map((x, i) => <button key={x.name} className={`${btn} ${i === di ? "!border-gold !bg-gold/20" : ""}`} aria-pressed={i === di} onClick={() => setDi(i)}>{x.name}</button>)}
        <button className={btn} onClick={() => setOpen(o => !o)}>{open ? "Close card" : "Open card"}</button>
        <button className={btn} onClick={() => { setOpen(false); setFlip(f => !f); }}>{flip ? "Front" : "Back"}</button>
        <button className={btn} onClick={() => setFull(f => !f)}>{full ? "Exit full screen" : "Full screen"}</button>
      </div>
    </div>
  );
}
