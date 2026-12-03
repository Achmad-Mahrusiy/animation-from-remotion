import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { AMBER } from "../theme";

// The word factory in three.js. Metres, y up. Every shot looks straight down -z (no tilt), with the horizon held at
// y=840 of the frame by a lens shift, so any plane facing the camera maps to the frame by a plain scale + shift.
// That lets the sets be laid out in the same frame pixels as before: a Block at depth z is given as the pixel box it
// covers from the base camera, and the SVG overlays (screens, labels, the stickman) ride on `layerMatrix` /
// `standMatrix`, so they stay glued to the 3D surfaces while the camera pushes.
export type V3 = [number, number, number];
export const K = 400; // px per metre on the z=0 plane, base camera
export const HORIZON = 840;
export const F = 2600; // focal length in px
const HALF = 1920 - HORIZON; // half height of the lens-shifted virtual frame
export const FOV = (2 * Math.atan(HALF / F) * 180) / Math.PI;
// Base camera: eye 2.025 m up, 6.5 m in front of the z=0 plane, so the floor line of that plane is frame y=1650.
export const BASE: V3 = [0, (1650 - HORIZON) / K, F / K];

export const INK = "#11181c";
export const STEEL_DARK = "#1d2730";
export const MACHINE = "#4f6d7a";
export const MACHINE_DARK = "#36505c";
const WOOD = "#8a5a3a";
const WOOD_DARK = "#5e3a24";

// World point that the base camera sees at frame pixel (px, py), at depth z.
export const far = (px: number, py: number, z = 0): V3 => {
  const q = (BASE[2] - z) / F;
  return [(px - 540) * q, BASE[1] + (HORIZON - py) * q, z];
};
// SVG matrix for overlay art drawn in base-camera pixels on the plane at depth z, seen from `cam`.
export const layerMatrix = (cam: V3, z = 0) => {
  const d = cam[2] - z;
  const s = (BASE[2] - z) / d;
  return `matrix(${s} 0 0 ${s} ${540 * (1 - s) - (cam[0] * F) / d} ${HORIZON * (1 - s) - ((BASE[1] - cam[1]) * F) / d})`;
};
// SVG matrix for the stickman: drawn at his usual size (feet y=1650 on the z=0 plane), standing at depth z.
export const standMatrix = (cam: V3, z = 0) => {
  const d = cam[2] - z;
  const s = F / (K * d);
  return `matrix(${s} 0 0 ${s} ${540 * (1 - s) - (cam[0] * F) / d} ${HORIZON - 1650 * s + (cam[1] * F) / d})`;
};

export const Rig: React.FC<{ cam: V3 }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera & { manual?: boolean };
  camera.manual = true; // keep R3F from resetting the aspect we set for the lens shift
  camera.position.set(...cam);
  camera.rotation.set(0, 0, 0);
  camera.fov = FOV;
  camera.aspect = 1080 / (2 * HALF);
  camera.near = 0.1;
  camera.far = 90;
  camera.setViewOffset(1080, 2 * HALF, 0, HALF - HORIZON, 1080, 1920);
  camera.updateProjectionMatrix();
  return null;
};

// Striped and brick textures, drawn once per repeat count.
const texCache = new Map<string, THREE.CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx: number, ry: number) => {
  const id = `${key}-${rx}-${ry}`;
  let t = texCache.get(id);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d") as CanvasRenderingContext2D);
    t = new THREE.CanvasTexture(cv);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    texCache.set(id, t);
  }
  return t;
};
// Two stripes per repeat; tiles seamlessly.
export const hazardTex = (rx: number, ry = 1) =>
  canvasTex(
    "hazard",
    128,
    64,
    (g) => {
      g.fillStyle = AMBER;
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = INK;
      for (let i = -1; i < 3; i++) {
        const x = i * 64;
        g.beginPath();
        g.moveTo(x, 64);
        g.lineTo(x + 64, 0);
        g.lineTo(x + 94, 0);
        g.lineTo(x + 30, 64);
        g.closePath();
        g.fill();
      }
    },
    rx,
    ry,
  );
const brickTex = (rx: number, ry: number) =>
  canvasTex(
    "brick",
    128,
    64,
    (g) => {
      g.fillStyle = "#4a2c25";
      g.fillRect(0, 0, 128, 64);
      g.fillStyle = "#7a4636";
      for (let row = 0; row < 4; row++) {
        for (let col = -1; col < 3; col++) {
          g.fillRect(col * 64 + (row % 2) * 32 + 3, row * 16 + 3, 58, 11);
        }
      }
    },
    rx,
    ry,
  );

// Soft round glow (fake bloom) and a vertical fade for light shafts.
const glowTex = () =>
  canvasTex(
    "glow",
    128,
    128,
    (g) => {
      const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(0.25, "rgba(255,255,255,0.45)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
    },
    1,
    1,
  );
const shaftTex = () =>
  canvasTex(
    "shaft",
    32,
    256,
    (g) => {
      const l = g.createLinearGradient(0, 0, 0, 256);
      l.addColorStop(0, "rgba(255,255,255,0.9)");
      l.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = l;
      g.fillRect(0, 0, 32, 256);
      const h = g.createLinearGradient(0, 0, 32, 0);
      h.addColorStop(0, "rgba(0,0,0,1)");
      h.addColorStop(0.5, "rgba(0,0,0,0)");
      h.addColorStop(1, "rgba(0,0,0,1)");
      g.globalCompositeOperation = "destination-out";
      g.fillStyle = h;
      g.fillRect(0, 0, 32, 256);
    },
    1,
    1,
  );
const skyTex = () =>
  canvasTex(
    "sky",
    8,
    256,
    (g) => {
      const l = g.createLinearGradient(0, 0, 0, 256);
      l.addColorStop(0, "#0c1220");
      l.addColorStop(0.6, "#1b2740");
      l.addColorStop(1, "#3b4b6b");
      g.fillStyle = l;
      g.fillRect(0, 0, 8, 256);
    },
    1,
    1,
  );
// Additive glow sprite at a world point; `size` in metres.
export const Halo: React.FC<{ p: V3; size: number; color: string; o?: number; fog?: boolean }> = ({ p, size, color, o = 1, fog = true }) =>
  o > 0.01 ? (
    <sprite position={p} scale={[size, size, 1]}>
      <spriteMaterial map={glowTex()} color={color} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} fog={fog} />
    </sprite>
  ) : null;
// Halo on the z=0 plane at a frame pixel, sized in px.
export const HaloPx: React.FC<{ px: number; py: number; size: number; color: string; o?: number; z?: number }> = ({ px, py, size, color, o = 1, z = 0.04 }) => (
  <Halo p={far(px, py, z)} size={(size * (BASE[2] - z)) / F} color={color} o={o} />
);
// Image-based light: a neutral studio room gives the metal and glass something to reflect.
export const Env: React.FC<{ strength: number }> = ({ strength }) => {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const env = useMemo(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const t = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    return t;
  }, [gl]);
  scene.environment = env;
  scene.environmentIntensity = strength;
  return null;
};

type BlockProps = {
  x: number;
  y: number;
  w: number;
  h: number;
  d?: number;
  z?: number; // depth of the front face
  c: string;
  m?: number;
  r?: number;
  e?: string;
  ei?: number;
  map?: THREE.Texture;
  o?: number; // opacity; passing it makes the material transparent for the whole shot
  rot?: number;
  dx?: number;
  dy?: number;
  cast?: boolean;
};
// A box given as the frame-pixel rectangle its front face covers from the base camera, `d` metres deep.
export const Block: React.FC<BlockProps> = ({ x, y, w, h, d = 0.5, z = 0, c, m = 0.1, r = 0.75, e = "#000000", ei = 1, map, o, rot = 0, dx = 0, dy = 0, cast = true }) => {
  const q = (BASE[2] - z) / F;
  const [cx, cy] = far(x + w / 2 + dx, y + h / 2 + dy, z);
  return (
    <mesh position={[cx, cy, z - d / 2]} rotation={[0, 0, rot]} castShadow={cast} receiveShadow>
      <boxGeometry args={[w * q, h * q, d]} />
      <meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e} emissiveIntensity={ei} {...(map ? { map } : {})} transparent={o !== undefined} opacity={o ?? 1} />
    </mesh>
  );
};
// A box placed in world metres.
export const WBox: React.FC<{ p: V3; s: V3; c: string; m?: number; r?: number; e?: string; ei?: number; map?: THREE.Texture }> = ({ p, s, c, m = 0.1, r = 0.8, e = "#000000", ei = 1, map }) => (
  <mesh position={p} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} metalness={m} roughness={r} emissive={e} emissiveIntensity={ei} {...(map ? { map } : {})} />
  </mesh>
);
// Scale children about a frame pixel on the z=0 plane (pop-ins).
const Scaled: React.FC<{ px: number; py: number; s: number; children: React.ReactNode }> = ({ px, py, s, children }) => {
  if (s <= 0.001) return null;
  const pv = far(px, py, 0);
  return (
    <group position={pv} scale={s}>
      <group position={[-pv[0], -pv[1], 0]}>{children}</group>
    </group>
  );
};
// Triangle (or any outline) in frame pixels at depth z, extruded `depth` metres back.
const Prism: React.FC<{ pts: [number, number][]; z: number; depth: number; c: string }> = ({ pts, z, depth, c }) => {
  const shape = useMemo(() => new THREE.Shape(pts.map(([px, py]) => new THREE.Vector2(...far(px, py, z).slice(0, 2)))), [pts, z]);
  return (
    <mesh position={[0, 0, z - depth]} castShadow receiveShadow>
      <extrudeGeometry args={[shape, { depth, bevelEnabled: false }]} />
      <meshStandardMaterial color={c} roughness={0.7} metalness={0.35} />
    </mesh>
  );
};

// A machine body on a pedestal down to the floor, with the hazard trim under it.
export const Machine: React.FC<{ x: number; y: number; w: number; h: number; d?: number; c?: string; dx?: number }> = ({ x, y, w, h, d = 1, c = MACHINE, dx = 0 }) => (
  <>
    <Block x={x} y={y} w={w} h={h} d={d} c={c} m={0.45} r={0.45} dx={dx} />
    {y + h < 1640 ? (
      <>
        <Block x={x + 24} y={y + h} w={w - 48} h={1660 - y - h} d={d - 0.14} z={-0.06} c={STEEL_DARK} m={0.3} r={0.6} dx={dx} />
        <Block x={x + 24} y={y + h} w={w - 48} h={22} d={0.02} z={-0.04} c="#ffffff" map={hazardTex(Math.max(1, Math.round((w - 48) / 112)))} dx={dx} cast={false} />
      </>
    ) : null}
  </>
);

export const Glow: React.FC<{ px: number; py: number; z?: number; color: string; i: number; dist?: number }> = ({ px, py, z = 0.6, color, i, dist = 4 }) =>
  i > 0.01 ? <pointLight position={far(px, py, z)} color={color} intensity={i} distance={dist} decay={1.5} /> : null;

const Lamp: React.FC<{ x: number; z: number }> = ({ x, z }) => (
  <group position={[x, 3.7, z]}>
    <WBox p={[0, 1.6, 0]} s={[0.02, 3, 0.02]} c="#0b1014" />
    <mesh position={[0, 0.06, 0]}>
      <coneGeometry args={[0.32, 0.26, 24, 1, true]} />
      <meshStandardMaterial color="#2c3a47" metalness={0.5} roughness={0.5} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, -0.04, 0]}>
      <sphereGeometry args={[0.08, 16, 12]} />
      <meshBasicMaterial color="#ffe3a8" />
    </mesh>
    <pointLight position={[0, -0.2, 0]} intensity={6} distance={9} decay={1.5} color="#ffc98a" />
    <Halo p={[0, -0.06, 0.05]} size={0.9} color="#ffcf8a" o={0.8} />
    {/* The visible cone of light under the shade, fading toward the floor. */}
    <mesh position={[0, -1.75, 0]}>
      <coneGeometry args={[1.25, 3.4, 32, 1, true]} />
      <meshBasicMaterial color="#ffcf8a" transparent opacity={0.022} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  </group>
);

// The factory hall every inside scene shares: concrete floor with the hazard edge right in front of his feet,
// steel back wall with high windows, columns, pipes, tanks, hanging lamps. The far end sinks into fog so the
// captions on top stay readable.
const Hall: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    <color attach="background" args={["#0d1317"]} />
    <fog attach="fog" args={["#0d1317", 9, 26]} />
    <Env strength={0.12} />
    <ambientLight intensity={0.2} color="#a9b8c9" />
    <hemisphereLight args={["#7d93b3", "#1b1510", 0.3]} />
    {/* Key: a soft spot pooling on the action area, so the eye goes to him and the machine. */}
    <spotLight position={[0.4, 7.5, 4.5]} angle={0.4} penumbra={0.9} intensity={45} distance={22} decay={1.5} color="#fff0d8" />
    {/* Cool rim from the high windows, edging the machines from behind. */}
    <directionalLight position={[2, 6, -8]} intensity={0.9} color="#8fb4ff" />
    <directionalLight
      position={[-2.5, 7, 6]}
      intensity={0.9}
      color="#ffe2b8"
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-6}
      shadow-camera-right={6}
      shadow-camera-top={7}
      shadow-camera-bottom={-3}
      shadow-camera-near={1}
      shadow-camera-far={30}
      shadow-bias={-0.0005}
    />
    {[-1.7, 0.15, 1.95].map((x) => (
      <Lamp key={x} x={x} z={-1.7} />
    ))}

    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
      <planeGeometry args={[18, 16]} />
      <meshStandardMaterial color="#2a333b" roughness={0.92} />
    </mesh>
    {[-4.5, -3, -1.5].map((z) => (
      <WBox key={`sz${z}`} p={[0, 0.002, z]} s={[18, 0.004, 0.025]} c="#1b2228" />
    ))}
    {[-3, -1.5, 0, 1.5, 3].map((x) => (
      <WBox key={`sx${x}`} p={[x + 0.75, 0.002, -3]} s={[0.025, 0.004, 9]} c="#1b2228" />
    ))}
    {/* Hazard edge on the floor just in front of his feet, and a painted walkway line further back. */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0.22]} receiveShadow>
      <planeGeometry args={[12, 0.24]} />
      <meshStandardMaterial color="#ffffff" map={hazardTex(44)} roughness={0.8} />
    </mesh>
    <WBox p={[0, 0.003, -2.4]} s={[18, 0.004, 0.1]} c="#a8812f" />

    {/* Back wall with ribs and a band of high windows. */}
    <mesh position={[0, 4.5, -6]} receiveShadow>
      <planeGeometry args={[18, 9]} />
      <meshStandardMaterial color="#26323d" roughness={0.9} />
    </mesh>
    {Array.from({ length: 11 }, (_, i) => -6 + i * 1.2).map((x) => (
      <WBox key={`r${x}`} p={[x, 4.5, -5.9]} s={[0.18, 9, 0.2]} c={STEEL_DARK} m={0.3} />
    ))}
    {Array.from({ length: 10 }, (_, i) => -5.4 + i * 1.2).map((x) => (
      <mesh key={`w${x}`} position={[x, 4.9, -5.97]}>
        <planeGeometry args={[0.9, 1]} />
        <meshStandardMaterial color="#1b2c40" emissive="#2a4a70" emissiveIntensity={0.55} />
      </mesh>
    ))}
    <WBox p={[0, 4.35, -5.85]} s={[18, 0.08, 0.3]} c={STEEL_DARK} />
    {/* Moonlight shafts slanting down from the windows, with dust drifting in them. */}
    {[-2.4, -0.2, 2.0].map((x, i) => (
      <mesh key={`sh${x}`} position={[x + 0.9, 2.6, -4.6]} rotation={[0.25, 0, -0.5]}>
        <planeGeometry args={[0.85, 5.2]} />
        <meshBasicMaterial map={shaftTex()} color="#7fa6e0" transparent opacity={0.11 - i * 0.015} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    ))}
    {/* Catwalk rail along the back. */}
    <WBox p={[0, 2.6, -5.3]} s={[18, 0.06, 0.06]} c="#a8812f" m={0.4} />
    <WBox p={[0, 2.2, -5.3]} s={[18, 0.04, 0.04]} c="#a8812f" m={0.4} />
    <WBox p={[0, 1.9, -5.45]} s={[18, 0.12, 0.9]} c={STEEL_DARK} />

    {/* Columns and big tanks at the sides, pipes overhead. */}
    {Array.from({ length: 26 }, (_, i) => {
      const t = (frame / 300 + (i * 0.37) % 1) % 1;
      const x = -2.6 + ((i * 1.13) % 5.4) + Math.sin(frame / 50 + i) * 0.15;
      return <Halo key={`d${i}`} p={[x, 0.6 + t * 3.6, -1.5 - ((i * 0.71) % 3)]} size={0.035} color="#ffe9c4" o={0.55 * Math.sin(Math.PI * t)} />;
    })}
    {[-1.8, 1.8].map((x) => (
      <group key={`c${x}`}>
        <WBox p={[x, 3.5, -4]} s={[0.32, 7, 0.32]} c={STEEL_DARK} m={0.4} />
        <WBox p={[x, 0.3, -4]} s={[0.36, 0.6, 0.36]} c="#ffffff" map={hazardTex(1, 1)} />
      </group>
    ))}
    {[
      [-2.8, -4.9, 1.0],
      [2.9, -5.0, 1.1],
    ].map(([x, z, r]) => (
      <group key={`t${x}`}>
        <mesh position={[x, 2.2, z]} castShadow receiveShadow>
          <cylinderGeometry args={[r, r, 4.4, 32]} />
          <meshStandardMaterial color="#34474f" metalness={0.55} roughness={0.45} />
        </mesh>
        {[0.8, 2.6].map((y) => (
          <mesh key={y} position={[x, y, z]}>
            <cylinderGeometry args={[r + 0.03, r + 0.03, 0.12, 32]} />
            <meshStandardMaterial color="#a8812f" metalness={0.4} roughness={0.5} />
          </mesh>
        ))}
      </group>
    ))}
    {[
      [4.3, -3.2, 0.11, "#3c4e5c"],
      [4.75, -4.4, 0.17, "#6e5420"],
      [5.2, -3.8, 0.08, "#3c4e5c"],
    ].map(([y, z, r, c]) => (
      <mesh key={`p${y}`} position={[0, y as number, z as number]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[r as number, r as number, 18, 16]} />
        <meshStandardMaterial color={c as string} metalness={0.5} roughness={0.45} />
      </mesh>
    ))}
  </>
);

// One WebGL canvas per frame. `outside` is the night street in front of the factory; otherwise the hall.
export const Stage: React.FC<{ cam: V3; frame: number; world: "hall" | "street" | "dc"; children: React.ReactNode }> = ({ cam, frame, world, children }) => (
  <ThreeCanvas
    width={1080}
    height={1920}
    style={{ position: "absolute", inset: 0 }}
    gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
    shadows="soft"
    camera={{ fov: FOV, position: cam }}
  >
    <Rig cam={cam} />
    {world === "hall" ? <Hall frame={frame} /> : null}
    {children}
  </ThreeCanvas>
);

// ---------------------------------------------------------------- outside: the gate (opening and end)
export const GATE_Z = -12; // front of the factory building, 18.5 m from the camera (its ground line is frame y 1125)
const STARS = Array.from({ length: 22 }, (_, i) => [((i * 211) % 1040) + 20, 160 + ((i * 97) % 640), i % 3 ? 3 : 5]);
export const GateSet: React.FC<{ frame: number; doors: number; board: number }> = ({ frame, doors, board }) => (
  <>
    <color attach="background" args={["#1b2433"]} />
    <fog attach="fog" args={["#1b2433", 18, 48]} />
    <Env strength={0.15} />
    <ambientLight intensity={0.55} color="#8fa3c8" />
    {/* Sky: deep blue at the top fading to a hazy city glow at the horizon. */}
    <mesh position={[0, 8, -38]}>
      <planeGeometry args={[90, 40]} />
      <meshBasicMaterial map={skyTex()} fog={false} />
    </mesh>
    <Halo p={far(200, 430, -30)} size={9} color="#9fb6e8" o={0.35} fog={false} />
    <hemisphereLight args={["#5a6f9a", "#2a2420", 0.7]} />
    <directionalLight
      position={[-6, 9, 4]}
      intensity={0.9}
      color="#a9bcff"
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-9}
      shadow-camera-right={9}
      shadow-camera-top={9}
      shadow-camera-bottom={-3}
      shadow-camera-near={1}
      shadow-camera-far={40}
    />
    {/* Sky: the moon kept up and left (well clear of his head and the board), and stars, untouched by fog. */}
    <mesh position={far(200, 430, -30)}>
      <sphereGeometry args={[(44 * (BASE[2] + 30)) / F, 32, 24]} />
      <meshBasicMaterial color="#f3ead8" fog={false} />
    </mesh>
    {STARS.map(([px, py, r], i) => (
      <mesh key={i} position={far(px, py * 0.4, -30)}>
        <sphereGeometry args={[(r * (BASE[2] + 30)) / F, 8, 6]} />
        <meshBasicMaterial color="#f3ead8" fog={false} transparent opacity={0.4 + 0.3 * Math.sin(frame / 9 + i)} />
      </mesh>
    ))}

    {/* Street, the pavement he stands on, and the pavement along the factory. */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]} receiveShadow>
      <planeGeometry args={[60, 40]} />
      <meshStandardMaterial color="#1c2330" roughness={1} />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} receiveShadow>
      <planeGeometry args={[30, 4]} />
      <meshStandardMaterial color="#3a4458" roughness={0.95} />
    </mesh>
    <WBox p={[0, 0.06, -2.0]} s={[30, 0.12, 0.18]} c="#3a4456" />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, GATE_Z + 1.6]} receiveShadow>
      <planeGeometry args={[30, 3.2]} />
      <meshStandardMaterial color="#2e3747" roughness={0.95} />
    </mesh>
    {[-6, -3, 0, 3, 6].map((x) => (
      <WBox key={x} p={[x, 0.004, -6.5]} s={[1.4, 0.004, 0.12]} c="#8c8670" />
    ))}

    {/* The factory: brick block with a saw-tooth roof, a chimney, the sign over the sliding doors. */}
    <Block x={330} y={300} w={1100} h={840} d={6} z={GATE_Z} c="#ffffff" map={brickTex(8, 12)} r={0.95} />
    <Prism pts={[[330, 300], [560, 170], [790, 300]]} z={GATE_Z} depth={6} c="#2c3a47" />
    <Prism pts={[[790, 300], [1020, 170], [1250, 300]]} z={GATE_Z} depth={6} c="#2c3a47" />
    <Prism pts={[[1250, 300], [1480, 170], [1710, 300]]} z={GATE_Z} depth={6} c="#2c3a47" />
    <Block x={1100} y={120} w={80} h={250} d={0.9} z={GATE_Z - 2.5} c="#ffffff" map={brickTex(1, 3)} r={0.95} />
    {[0, 1, 2].map((k) => {
      const t = ((frame + k * 30) % 90) / 90;
      return (
        <mesh key={k} position={far(1140 + t * 40, 100 - t * 110, GATE_Z - 3)}>
          <sphereGeometry args={[((22 + t * 26) * (BASE[2] - GATE_Z + 3)) / F, 16, 12]} />
          <meshStandardMaterial color="#d8d2c6" transparent opacity={0.28 * (1 - t)} roughness={1} />
        </mesh>
      );
    })}
    <Block x={470} y={600} w={600} h={110} d={0.15} z={GATE_Z + 0.15} c={INK} />
    {/* Warm doorway and two door leaves that slide apart; lit windows either side. */}
    <Block x={600} y={790} w={340} h={345} d={0.02} z={GATE_Z + 0.02} c="#f2c230" e="#f2b030" ei={0.9 * (0.35 + 0.65 * doors)} cast={false} />
    <Block x={600 - doors * 170} y={790} w={170} h={345} d={0.08} z={GATE_Z + 0.1} c={STEEL_DARK} m={0.5} r={0.5} />
    <Block x={770 + doors * 170} y={790} w={170} h={345} d={0.08} z={GATE_Z + 0.1} c={STEEL_DARK} m={0.5} r={0.5} />
    {[370, 470, 1010, 1110, 1210, 1310].map((x) => (
      <Block key={x} x={x} y={830} w={70} h={100} d={0.02} z={GATE_Z + 0.02} c="#e0a83a" e="#e0a83a" ei={0.55} cast={false} />
    ))}
    <pointLight position={far(770, 1000, GATE_Z + 1.5)} color="#ffc27a" intensity={4 + 10 * doors} distance={9} decay={1.4} />
    <Halo p={far(770, 960, GATE_Z + 0.3)} size={4.2} color="#ffb24a" o={0.25 + 0.45 * doors} />
    {/* Light from the open doors spilling onto the pavement. */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[far(770, 0, GATE_Z)[0], 0.01, GATE_Z + 2.2]}>
      <planeGeometry args={[4.2, 4.6]} />
      <meshBasicMaterial map={glowTex()} color="#ffb24a" transparent opacity={0.2 + 0.4 * doors} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    {[370, 470, 1010, 1110, 1210, 1310].map((x) => (
      <Halo key={`wh${x}`} p={far(x + 35, 880, GATE_Z + 0.1)} size={1.4} color="#ffb24a" o={0.3} />
    ))}
    {/* Street lamp on his side of the road: a warm pool on the pavement. */}
    <WBox p={[2.05, 1.6, -2.6]} s={[0.07, 3.2, 0.07]} c="#3a4456" m={0.5} />
    <WBox p={[1.75, 3.17, -2.6]} s={[0.6, 0.06, 0.07]} c="#3a4456" m={0.5} />
    <mesh position={[1.5, 3.08, -2.6]}>
      <sphereGeometry args={[0.1, 16, 12]} />
      <meshBasicMaterial color="#ffe3a8" />
    </mesh>
    <pointLight position={[1.5, 2.9, -2.6]} color="#ffc98a" intensity={10} distance={11} decay={1.4} castShadow />
    <Halo p={[1.5, 3.05, -2.55]} size={1.1} color="#ffd59a" o={0.9} />
    <mesh position={[1.5, 1.5, -2.6]}>
      <coneGeometry args={[1.3, 3.0, 32, 1, true]} />
      <meshBasicMaterial color="#ffcf8a" transparent opacity={0.022} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>

    {/* Directory board on a post, standing on the pavement in front (pops in with `board`). */}
    <Scaled px={745} py={680} s={board}>
      <Block x={430} y={440} w={630} h={470} d={0.1} z={0} c={INK} r={0.6} />
      <Block x={733} y={910} w={24} h={750} d={0.06} z={-0.04} c="#6f7c86" m={0.6} r={0.4} />
    </Scaled>
    <pointLight position={far(745, 380, 1.2)} color="#ffe2b8" intensity={board > 0.01 ? 2.5 : 0} distance={4} decay={1.5} />
  </>
);

// ---------------------------------------------------------------- 1 training: book mountain and the guess machine
const BOOK_COLORS = ["#c9583f", "#3b6e8f", "#7fa86a", "#c9913f", "#7a4b8c"];
const BELT_ANGLE = Math.atan2(200, 220);
export const LibrarySet: React.FC<{ feed: number; prompt: number }> = ({ feed, prompt }) => (
  <>
    {[0, 1].flatMap((layer) =>
      [0, 1, 2, 3, 4].flatMap((row) =>
        Array.from({ length: 5 - row }, (_, col) => {
          const i = row * 5 + col + layer * 3;
          const bx = 260 + row * 42 + col * 84 + layer * 30;
          const by = 1596 - row * 58 - layer * 12;
          return (
            <Block
              key={`${layer}-${row}-${col}`}
              x={bx}
              y={by}
              w={80}
              h={52}
              d={0.3}
              z={-layer * 0.32}
              c={BOOK_COLORS[i % 5]}
              r={0.8}
              rot={-((((i * 37) % 9) - 4) * Math.PI) / 180}
            />
          );
        }),
      ),
    )}
    {/* The belt from the top of the pile up into the machine; books ride it while `feed` runs. */}
    <Block x={580 - 150} y={1230 - 23} w={300} h={46} d={0.5} z={-0.05} c={STEEL_DARK} m={0.3} r={0.6} rot={BELT_ANGLE} />
    {feed > 0 && feed < 1
      ? [0, 1, 2, 3].map((k) => {
          const u = (feed * 3 + k / 4) % 1;
          return <Block key={k} x={470 + u * 220 - 26} y={1330 - u * 200 - 40} w={52} h={34} d={0.24} z={-0.1} c={BOOK_COLORS[k]} rot={BELT_ANGLE} />;
        })
      : null}
    <Machine x={680} y={900} w={370} h={560} d={1.1} />
    <HaloPx px={865} py={1070} size={520} color="#7fe0a8" o={0.18 + 0.2 * prompt} />
    <Glow px={865} py={1070} color="#9fe3b0" i={1 + 2 * prompt} />
  </>
);

// ---------------------------------------------------------------- 2 tokens: the chopper gantry over a conveyor
// The gantry spans the whole belt, so the blade carriage (SVG) can run along it to each cut.
export const ChopperSet: React.FC<{ few: number; chop: number; bladeX: number }> = ({ few, chop, bladeX }) => (
  <>
    {[0.1, -1.0].map((z) => (
      <group key={z}>
        <Block x={30} y={880} w={40} h={780} d={0.12} z={z} c={MACHINE_DARK} m={0.55} r={0.4} />
        <Block x={1010} y={880} w={40} h={780} d={0.12} z={z} c={MACHINE_DARK} m={0.55} r={0.4} />
      </group>
    ))}
    <Block x={15} y={856} w={1050} h={40} d={1.34} z={0.12} c="#ffffff" map={hazardTex(9)} />
    <Block x={-40} y={1420} w={1160} h={50} d={0.9} c={STEEL_DARK} m={0.3} r={0.6} />
    <Block x={-40} y={1412} w={1160} h={10} d={0.86} z={-0.02} c="#121a20" r={0.95} />
    {Array.from({ length: 12 }, (_, i) => (
      <mesh key={i} position={[...far(40 + i * 92, 1445, 0).slice(0, 2), -0.45] as V3} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.92, 16]} />
        <meshStandardMaterial color={MACHINE_DARK} metalness={0.6} roughness={0.4} />
      </mesh>
    ))}
    {[100, 540, 960].flatMap((x) =>
      [-0.08, -0.74].map((z) => <Block key={`${x}${z}`} x={x} y={1470} w={30} h={190} d={0.08} z={z} c={STEEL_DARK} m={0.4} />),
    )}
    <Block x={330} y={1520} w={596} h={108} d={0.04} z={0.06} c={INK} o={few} cast={false} />
    <Glow px={bladeX} py={1180} z={0.8} color="#ffffff" i={6 * chop} dist={3} />
  </>
);

// ---------------------------------------------------------------- 3 one token at a time: guess machine and tray
export const NextSet: React.FC<{ rolling: boolean }> = ({ rolling }) => (
  <>
    <Machine x={140} y={880} w={560} h={360} d={1.0} />
    <HaloPx px={420} py={1055} size={560} color={rolling ? "#bcd7ff" : "#7fe0a8"} o={0.25} />
    <Block x={50} y={1330} w={760} h={150} d={0.7} c={STEEL_DARK} m={0.3} r={0.6} />
    {[80, 760].map((x) => (
      <Block key={x} x={x} y={1480} w={30} h={180} d={0.6} z={-0.05} c="#151d24" m={0.3} />
    ))}
    <Glow px={420} py={1055} color={rolling ? "#cfe3ff" : "#9fe3b0"} i={2.5} />
  </>
);

// ---------------------------------------------------------------- the plan: a chalkboard on an easel
export const RhymeSet: React.FC<{ study: number }> = ({ study }) => (
  <>
    <Block x={380} y={900} w={660} h={560} d={0.06} c="#22312b" r={1} />
    {[
      [366, 886, 688, 16],
      [366, 1458, 688, 16],
      [366, 886, 16, 588],
      [1038, 886, 16, 588],
    ].map(([x, y, w, h]) => (
      <Block key={`${x}${y}${w}`} x={x} y={y} w={w} h={h} d={0.1} z={0.03} c={WOOD} r={0.7} />
    ))}
    <Block x={380} y={1466} w={660} h={24} d={0.22} z={0.1} c={WOOD_DARK} />
    {[420, 996].map((x) => (
      <Block key={x} x={x} y={1490} w={24} h={170} d={0.06} z={-0.02} c={WOOD_DARK} />
    ))}
    <Glow px={710} py={1150} z={1.2} color="#fff2d6" i={2 + 2 * study} dist={4} />
  </>
);

// ---------------------------------------------------------------- 4 people graded it: desk and the answer stand
export const GradingSet: React.FC = () => {
  const top = (1650 - 1420) / K;
  return (
    <>
      <Block x={400} y={1380} w={660} h={40} d={1.1} c={WOOD} r={0.6} />
      {[440, 990].map((x) => (
        <group key={x}>
          <Block x={x} y={1420} w={30} h={240} d={0.06} z={-0.02} c={WOOD_DARK} />
          <WBox p={[(x + 15 - 540) / K, top / 2, -1.02]} s={[0.075, top, 0.06]} c={WOOD_DARK} />
        </group>
      ))}
      <Block x={468} y={1168} w={324} h={214} d={0.04} z={-0.03} c="#6b4a30" />
      <WBox p={[(630 - 540) / K, (1650 - 1330) / K, -0.2]} s={[0.05, 0.25, 0.3]} c="#6b4a30" />
    </>
  );
};

// ---------------------------------------------------------------- 5 memory: glass tank, pipe, the machine
export const MemorySet: React.FC<{ push: number }> = ({ push }) => (
  <>
    <mesh position={[...far(240, 1180, 0).slice(0, 2), -0.35] as V3}>
      <boxGeometry args={[380 / K, 560 / K, 0.7]} />
      <meshPhysicalMaterial color="#8fc7e8" transparent opacity={0.16} roughness={0.08} metalness={0} />
    </mesh>
    {[
      [42, 892, 396, 16],
      [42, 1452, 396, 16],
      [42, 892, 16, 576],
      [422, 892, 16, 576],
    ].map(([x, y, w, h]) => (
      <Block key={`${x}${y}${w}`} x={x} y={y} w={w} h={h} d={0.74} z={0.02} c="#9aa5ad" m={0.7} r={0.35} />
    ))}
    <Block x={70} y={1468} w={340} h={192} d={0.6} z={-0.05} c={STEEL_DARK} m={0.3} />
    <mesh position={[...far(576, 1180, 0).slice(0, 2), -0.3] as V3} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.045, 0.045, 277 / K, 16]} />
      <meshStandardMaterial color="#c9913f" metalness={0.5} roughness={0.4} />
    </mesh>
    {/* Claude as a server rack: a dark cabinet standing on the floor, the unit fronts below the name plate. */}
    <Block x={715} y={830} w={300} h={830} d={0.9} c="#151b22" m={0.6} r={0.4} />
    <Block x={735} y={990} w={260} h={640} d={0.02} z={0.012} c="#ffffff" map={rackFrontTex()} m={0.4} r={0.5} />
    <Block x={715} y={824} w={300} h={12} d={0.92} z={0.01} c="#2a333d" m={0.6} r={0.4} />
    <HaloPx px={865} py={1190} size={460} color="#7fe0a8" o={0.15 + 0.25 * (push > 0 && push < 1 ? 1 : 0)} />
    <Glow px={240} py={1180} z={0.3} color="#8fc7e8" i={2} dist={3} />
    <Glow px={865} py={1190} color="#9fe3b0" i={1.5 + 3 * (push > 0 && push < 1 ? 1 : 0)} />
  </>
);

const rackFrontTex = () =>
  canvasTex(
    "rackfront",
    128,
    256,
    (g) => {
      g.fillStyle = "#0d1217";
      g.fillRect(0, 0, 128, 256);
      for (let u = 0; u < 16; u++) {
        g.fillStyle = u % 4 === 0 ? "#2a3541" : "#1d262f";
        g.fillRect(4, 2 + u * 16, 120, 13);
        g.fillStyle = "#0a0e12";
        for (let k = 0; k < 12; k++) g.fillRect(8 + k * 7, 5 + u * 16, 4, 7);
      }
    },
    1,
    1,
  );

// ---------------------------------------------------------------- 6 tools: overhead crane and the stuck machine
export const ToolSet: React.FC<{ crane: number; alarm: number }> = ({ crane, alarm }) => (
  <>
    <Block x={985} y={-200} w={55} h={1045} d={0.3} z={-0.35} c="#a8812f" m={0.4} r={0.5} />
    <Block x={400} y={840} w={640} h={36} d={0.3} c="#ffffff" map={hazardTex(6)} />
    {crane > 0 ? <Block x={470} y={960} w={180} h={110} d={0.4} z={-0.05} c="#c9583f" m={0.3} r={0.5} dy={crane * 220} /> : null}
    <Machine x={700} y={1180} w={320} h={360} d={1.0} />
    <Glow px={860} py={1290} z={0.7} color="#ff5040" i={6 * alarm} dist={4} />
    <HaloPx px={860} py={1290} size={420} color="#ff5040" o={0.45 * alarm} />
  </>
);

// ---------------------------------------------------------------- next time: the guess machine jams
export const JamSet: React.FC<{ frame: number; jam: number; sign: number }> = ({ frame, jam, sign }) => {
  const shake = jam > 0 ? Math.sin(frame * 2.2) * 6 * Math.min(jam, 1) : 0;
  return (
    <>
      <Machine x={420} y={1000} w={520} h={440} d={1.1} dx={shake} />
      {jam > 0
        ? [0, 1, 2].map((k) => {
            const t = ((frame + k * 12) % 36) / 36;
            return (
              <mesh key={k} position={far(560 + k * 110 + t * 30, 990 - t * 150, -0.5)}>
                <sphereGeometry args={[((30 + t * 30) * (BASE[2] + 0.5)) / F, 16, 12]} />
                <meshStandardMaterial color="#9aa4ad" transparent opacity={0.55 * (1 - t)} roughness={1} />
              </mesh>
            );
          })
        : null}
      <Scaled px={680} py={860} s={sign > 0 ? 0.7 + 0.3 * Math.min(sign, 1) : 0}>
        <Block x={520} y={800} w={320} h={110} d={0.1} c={INK} />
        {[560, 800].map((x) => (
          <Block key={x} x={x} y={-200} w={6} h={1000} d={0.02} z={-0.05} c="#0b1014" cast={false} />
        ))}
      </Scaled>
      <Glow px={680} py={1180} z={0.8} color="#ff5040" i={jam > 0 ? 3 + 2 * Math.sin(frame / 2) : 0} />
      <HaloPx px={680} py={1180} size={520} color={jam > 0 ? "#ff5040" : "#7fe0a8"} o={jam > 0 ? 0.3 + 0.15 * Math.sin(frame / 2) : 0.15} />
    </>
  );
};

// ---------------------------------------------------------------- 7 data center: where a chat really goes
// Two rows of server racks down a long aisle, a fibre-optic run over the aisle. The message leaves his phone as a
// glowing packet, rides the fibre into the far racks; the reply comes back as token sparks, one per word on the phone.
const RACK_Z = Array.from({ length: 18 }, (_, i) => -1.3 - i * 0.74);
const rackTex = () =>
  canvasTex(
    "rack",
    64,
    256,
    (g) => {
      g.fillStyle = "#0d1217";
      g.fillRect(0, 0, 64, 256);
      for (let u = 0; u < 16; u++) {
        g.fillStyle = u % 4 === 0 ? "#26303b" : "#1b232c";
        g.fillRect(4, 6 + u * 15, 56, 12);
        g.fillStyle = "#0a0e12";
        for (let k = 0; k < 6; k++) g.fillRect(8 + k * 8, 9 + u * 15, 5, 6);
      }
    },
    1,
    1,
  );
const tileTex = (rx: number, ry: number) =>
  canvasTex(
    "tile",
    64,
    64,
    (g) => {
      g.fillStyle = "#3b4651";
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = "#2a333c";
      g.fillRect(0, 0, 64, 2);
      g.fillRect(0, 0, 2, 64);
      g.fillStyle = "#333d47";
      for (let y = 10; y < 60; y += 8) for (let x = 10; x < 60; x += 8) g.fillRect(x, y, 3, 3);
    },
    rx,
    ry,
  );
// The packet's road: up from his phone (where the drawing puts it, 0.3 m in front), onto the fibre, down the aisle,
// and into a rack far down on the right.
export const PHONE_AT: V3 = [-0.6, 1.24, 0.3];
const ROUTE = new THREE.CatmullRomCurve3(
  [PHONE_AT, [-0.3, 2.15, -0.5], [0, 2.56, -2.4], [0, 2.56, -8], [0.25, 2.3, -11], [0.95, 1.45, -12.3]].map((p) => new THREE.Vector3(...(p as V3))),
);
const routeAt = (t: number): V3 => {
  const v = ROUTE.getPoint(Math.max(0, Math.min(1, t)));
  return [v.x, v.y, v.z];
};
const Rack: React.FC<{ side: number; z: number; i: number; frame: number; boost: number }> = ({ side, z, i, frame, boost }) => (
  <group>
    <mesh position={[side * 1.5, 1.05, z]} castShadow receiveShadow>
      <boxGeometry args={[1, 2.1, 0.66]} />
      <meshStandardMaterial color="#141a21" metalness={0.6} roughness={0.4} />
    </mesh>
    <mesh position={[side * 0.995, 1.05, z]} rotation={[0, side > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
      <planeGeometry args={[0.6, 2.0]} />
      <meshStandardMaterial map={rackTex()} metalness={0.4} roughness={0.5} />
    </mesh>
    {Array.from({ length: 14 }, (_, k) => {
      const on = (i * 7 + k * 13 + Math.floor(frame / (3 + (k % 4)))) % 5 > 1;
      const lit = Math.min(1.4, (on ? 0.85 : 0.15) + boost * 1.2);
      return (
        <mesh key={k} position={[side * 0.99, 0.2 + k * 0.13, z + (k % 2 ? 0.2 : -0.2)]}>
          <boxGeometry args={[0.016, 0.035, 0.08]} />
          <meshBasicMaterial color={new THREE.Color(k % 3 ? "#4dff9a" : "#4db6ff").multiplyScalar(lit)} />
        </mesh>
      );
    })}
    {/* The compute wave: the rack front washes blue as the work reaches it. */}
    {boost > 0.02 ? <Halo p={[side * 0.95, 1.1, z]} size={1.5} color="#3fb6ff" o={boost * 0.55} /> : null}
  </group>
);
export const DataCenterSet: React.FC<{ frame: number; packet: number; wave: number; tokens: number[] }> = ({ frame, packet, wave, tokens }) => (
  <>
    <color attach="background" args={["#04070b"]} />
    <fog attach="fog" args={["#04070b", 8, 24]} />
    <Env strength={0.16} />
    <ambientLight intensity={0.18} color="#8fb4ff" />
    <hemisphereLight args={["#5a7aaa", "#0a0d12", 0.35]} />
    {/* Soft key on the front of the aisle where he stands. */}
    <spotLight position={[-0.6, 5.5, 3.5]} angle={0.45} penumbra={0.9} intensity={26} distance={14} decay={1.5} color="#e8f0ff" />
    {/* Ceiling: two rows of light panels down the aisle (lines that lead the eye in), point lights under every third. */}
    {RACK_Z.filter((_, i) => i % 2 === 0).map((z, j) => (
      <group key={`l${z}`}>
        {[-0.62, 0.62].map((x) => (
          <group key={x}>
            <mesh position={[x, 3.15, z]}>
              <boxGeometry args={[0.2, 0.02, 1.1]} />
              <meshBasicMaterial color="#e4eeff" />
            </mesh>
            <Halo p={[x, 3.1, z]} size={0.8} color="#bcd4ff" o={0.22} />
          </group>
        ))}
        {j % 2 === 0 ? <pointLight position={[0, 2.8, z]} intensity={4} distance={5.5} decay={1.5} color="#cfe0ff" /> : null}
      </group>
    ))}
    {/* Walls behind the racks and the cable ladders on top of them. */}
    {[-1, 1].map((side) => (
      <group key={`w${side}`}>
        <mesh position={[side * 2.05, 1.6, -7]} rotation={[0, -side * Math.PI / 2, 0]}>
          <planeGeometry args={[24, 3.2]} />
          <meshStandardMaterial color="#111921" roughness={0.9} />
        </mesh>
        <WBox p={[side * 1.45, 2.38, -7.5]} s={[0.42, 0.04, 19]} c="#3a4652" m={0.6} />
        <WBox p={[side * 1.45, 2.46, -7.5]} s={[0.3, 0.1, 19]} c="#7a6230" m={0.2} />
      </group>
    ))}
    {/* The far end of the aisle glows cool, so the racks stand out against it. */}
    <Halo p={[0, 1.5, -14.6]} size={5} color="#2c5f8a" o={0.5} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -7]} receiveShadow>
      <planeGeometry args={[8, 24]} />
      <meshStandardMaterial map={tileTex(13, 40)} roughness={0.55} metalness={0.25} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3.2, -7]}>
      <planeGeometry args={[8, 24]} />
      <meshStandardMaterial color="#0c1117" />
    </mesh>
    <mesh position={[0, 1.6, -15]}>
      <planeGeometry args={[8, 3.2]} />
      <meshStandardMaterial color="#0c1117" />
    </mesh>
    {[-1, 1].flatMap((side) =>
      RACK_Z.map((z, i) => <Rack key={`${side}${i}`} side={side} z={z} i={i + (side > 0 ? 40 : 0)} frame={frame} boost={Math.max(0, 1 - Math.abs(i - wave) / 1.6) * 0.9} />),
    )}
    {/* The fibre run: a tray over the aisle and the lit fibre in it, with faint traffic pulses. */}
    <WBox p={[0, 2.64, -7.5]} s={[0.36, 0.05, 19]} c="#2a333d" m={0.6} />
    <mesh position={[0, 2.59, -7.5]}>
      <boxGeometry args={[0.025, 0.025, 19]} />
      <meshBasicMaterial color="#2f8fd0" />
    </mesh>
    {[0, 1, 2, 3].map((k) => {
      const t = ((frame + k * 22) % 88) / 88;
      return <Halo key={`tp${k}`} p={[0, 2.59, 1.5 - t * 17]} size={0.35} color="#3fb6ff" o={0.5 * Math.sin(Math.PI * t)} />;
    })}
    {/* The message: a bright packet with a short trail. */}
    {packet > 0 && packet < 1
      ? Array.from({ length: 8 }, (_, k) => <Halo key={`pk${k}`} p={routeAt(packet - k * 0.012)} size={k ? 0.32 - k * 0.03 : 0.7} color={k ? "#7fd0ff" : "#e8f6ff"} o={1 - k * 0.11} />)
      : null}
    {packet >= 1 && packet < 1.25 ? <Halo p={routeAt(1)} size={1.6 * (1.25 - packet) * 4} color="#7fd0ff" o={(1.25 - packet) * 4} /> : null}
    {/* The reply: one spark per token, flying back down the route to his phone. */}
    {tokens.map((t, k) => (t > 0 && t < 1 ? <Halo key={`tk${k}`} p={routeAt(1 - t)} size={0.45} color="#ffd27a" o={1} /> : null))}
  </>
);
