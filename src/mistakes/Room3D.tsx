import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

// The bedroom in three.js: a night room lit by the desk lamp and the monitor. Units are metres, y is up,
// the back wall is z = -2.2. The stickman and Claude are 2D drawings placed on top by projecting world points
// with the same camera, so they stand on this floor and shrink or grow with the shot.
type V3 = [number, number, number];
export type Shot = { pos: V3; look: V3; fov: number; push: V3 };
export const W = 1080;
export const H = 1920;

// The laptop on the desk (desk top y 0.765). The lid is hinged at the back edge of the base and leans back
// LID_TILT radians; the screen is 0.5 x 0.3125 m (16:10) on the lid's front face.
const DESK_TOP = 0.765;
export const HINGE: V3 = [0.55, DESK_TOP + 0.02, -1.75];
const LID_TILT = -0.26;
const SCREEN_LOCAL = { y: 0.19, w: 0.5, h: 0.3125 };
// World point at (u, v) on the screen: u 0..1 left to right, v 0..1 top to bottom; `out` lifts it off the glass.
export const screenPoint = (u: number, v: number, out = 0.002): V3 => {
  const p = new THREE.Vector3(-SCREEN_LOCAL.w / 2 + SCREEN_LOCAL.w * u, SCREEN_LOCAL.y + SCREEN_LOCAL.h / 2 - SCREEN_LOCAL.h * v, 0.009 + out);
  p.applyEuler(new THREE.Euler(LID_TILT, 0, 0)).add(new THREE.Vector3(...HINGE));
  return [p.x, p.y, p.z];
};
// Unit normal of the screen (where it looks).
export const SCREEN_NORMAL: V3 = [0, -Math.sin(LID_TILT), Math.cos(LID_TILT)];
// Where his hands rest on the keyboard, his hip on the stool and his feet on the floor (world metres).
export const KEYS_L: V3 = [0.47, DESK_TOP + 0.03, -1.56];
export const KEYS_R: V3 = [0.63, DESK_TOP + 0.03, -1.56];
export const HIP: V3 = [0.55, 0.48, -1.12];
export const FOOT_L: V3 = [0.5, 0, -1.46];
export const FOOT_R: V3 = [0.6, 0, -1.42];
// Claude's spot on the desk, right of the laptop (feet).
export const CLAUDE_SPOT: V3 = [1.08, DESK_TOP, -1.62];

export const makeCamera = (shot: Shot, u: number) => {
  const c = new THREE.PerspectiveCamera(shot.fov, W / H, 0.05, 60);
  c.position.set(shot.pos[0] + shot.push[0] * u, shot.pos[1] + shot.push[1] * u, shot.pos[2] + shot.push[2] * u);
  c.lookAt(...shot.look);
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
  return c;
};

// World point -> pixel on the 1080x1920 frame.
export const project = (cam: THREE.PerspectiveCamera, p: V3): [number, number] => {
  const v = new THREE.Vector3(...p).project(cam);
  return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H];
};

// SVG matrix that maps a flat box (w x h) onto three world corners (top-left, top-right, bottom-left) as this
// camera sees them. Affine, so keep the box small or seen from the front (the laptop screen, a sticky note).
export const planeMatrix = (cam: THREE.PerspectiveCamera, w: number, h: number, tlW: V3, trW: V3, blW: V3) => {
  const tl = project(cam, tlW);
  const tr = project(cam, trW);
  const bl = project(cam, blW);
  return `matrix(${(tr[0] - tl[0]) / w} ${(tr[1] - tl[1]) / w} ${(bl[0] - tl[0]) / h} ${(bl[1] - tl[1]) / h} ${tl[0]} ${tl[1]})`;
};
export const screenMatrix = (cam: THREE.PerspectiveCamera, cw: number, ch: number) => planeMatrix(cam, cw, ch, screenPoint(0, 0), screenPoint(1, 0), screenPoint(0, 1));

export const Rig: React.FC<{ cam: THREE.PerspectiveCamera }> = ({ cam }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.copy(cam.position);
  camera.quaternion.copy(cam.quaternion);
  camera.fov = cam.fov;
  camera.aspect = W / H;
  camera.near = cam.near;
  camera.far = cam.far;
  camera.updateProjectionMatrix();
  return null;
};

export const Box: React.FC<{ p: V3; s: V3; c: string; e?: string; r?: number; m?: number }> = ({ p, s, c, e, r = 0.85, m = 0 }) => (
  <mesh position={p}>
    <boxGeometry args={s} />
    <meshStandardMaterial color={c} emissive={e ?? "#000000"} roughness={r} metalness={m} />
  </mesh>
);
export const Flat: React.FC<{ p: V3; s: [number, number]; c: string; rot?: V3 }> = ({ p, s, c, rot = [0, 0, 0] }) => (
  <mesh position={p} rotation={rot}>
    <planeGeometry args={s} />
    <meshBasicMaterial color={c} />
  </mesh>
);

// City lights seen through the window: fixed pattern, no randomness between frames.
const WINDOW_LIGHTS: V3[] = Array.from({ length: 22 }, (_, i) => [-1.58 + ((i * 37) % 76) / 100, 1.25 + ((i * 53) % 70) / 100, -2.185]);

// One WebGL canvas for every 3D set; the set itself is the children.
export const Canvas3D: React.FC<{ cam: THREE.PerspectiveCamera; bg: string; fog?: [string, number, number]; children: React.ReactNode }> = ({ cam, bg, fog, children }) => (
  <ThreeCanvas width={W} height={H} style={{ position: "absolute", inset: 0 }} gl={{ antialias: true }} camera={{ fov: cam.fov, position: [0, 1.5, 4] }}>
    <Rig cam={cam} />
    <color attach="background" args={[bg]} />
    {fog ? <fog attach="fog" args={fog} /> : null}
    {children}
  </ThreeCanvas>
);

export const Room3D: React.FC<{ cam: THREE.PerspectiveCamera; lamp: number; glow: number }> = ({ cam, lamp, glow }) => (
  <Canvas3D cam={cam} bg="#0b111b">
    <ambientLight intensity={0.55} color="#8fa3c8" />
    <hemisphereLight args={["#5a6f9a", "#2a1c14", 0.6]} />
    {/* moonlight through the window */}
    <directionalLight position={[-2, 3, 1]} intensity={0.5} color="#9db4ff" />
    {/* desk lamp, warm */}
    <pointLight position={[0.0, 1.15, -1.75]} intensity={5 * lamp} distance={6} decay={1.4} color="#ffc27a" />
    {/* laptop glow, cool: it lights his side of the desk */}
    <pointLight position={[0.55, 1.0, -1.45]} intensity={3.2 * glow} distance={4} decay={1.4} color="#bcd7ff" />

    {/* floor, rug, walls */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0.8]}>
      <planeGeometry args={[9, 7]} />
      <meshStandardMaterial color="#5c3f2b" roughness={0.9} />
    </mesh>
    {Array.from({ length: 12 }, (_, i) => (
      <Box key={i} p={[-4.4 + i * 0.8, 0.002, 0.8]} s={[0.012, 0.004, 7]} c="#3f2a1c" />
    ))}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.35, 0.006, 0.55]}>
      <circleGeometry args={[1.05, 48]} />
      <meshStandardMaterial color="#7d4636" roughness={1} />
    </mesh>
    <mesh position={[0, 2.4, -2.2]}>
      <planeGeometry args={[9, 4.8]} />
      <meshStandardMaterial color="#26344d" roughness={0.95} />
    </mesh>
    <mesh position={[-2.6, 2.4, 0.6]} rotation={[0, Math.PI / 2, 0]}>
      <planeGeometry args={[6, 4.8]} />
      <meshStandardMaterial color="#202c42" roughness={0.95} />
    </mesh>
    <mesh position={[2.6, 2.4, 0.6]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[6, 4.8]} />
      <meshStandardMaterial color="#202c42" roughness={0.95} />
    </mesh>
    <Box p={[0, 0.06, -2.18]} s={[5.2, 0.12, 0.03]} c="#18202e" />

    {/* window with the night city, curtains in clay */}
    <Box p={[-1.2, 1.6, -2.18]} s={[1.0, 1.1, 0.04]} c="#3a4a64" />
    <Flat p={[-1.2, 1.6, -2.155]} s={[0.9, 1.0]} c="#0e1a33" />
    <Flat p={[-0.98, 1.9, -2.15]} s={[0.12, 0.12]} c="#f3ead8" />
    {[[-1.52, 0.32], [-1.35, 0.5], [-1.15, 0.26], [-0.95, 0.44]].map(([x, h]) => (
      <Flat key={x} p={[x, 1.1 + h / 2, -2.152]} s={[0.17, h]} c="#0a1222" />
    ))}
    {WINDOW_LIGHTS.filter(([x, y]) => y < 1.5).map((p, i) => (
      <Flat key={i} p={[p[0], p[1] - 0.1, -2.15]} s={[0.025, 0.03]} c="#f2c230" />
    ))}
    <Flat p={[-1.2, 1.6, -2.148]} s={[0.03, 1.0]} c="#3a4a64" />
    <Box p={[-1.78, 1.55, -2.1]} s={[0.16, 1.4, 0.05]} c="#6e3a2c" />
    <Box p={[-0.64, 1.55, -2.1]} s={[0.16, 1.4, 0.05]} c="#6e3a2c" />

    {/* poster */}
    <Box p={[-2.585, 1.75, -0.9]} s={[0.02, 0.8, 0.6]} c="#f2c230" />
    <Box p={[-2.57, 1.75, -0.9]} s={[0.02, 0.6, 0.42]} c="#26344d" />

    {/* bed against the left wall */}
    <Box p={[-1.85, 0.2, -0.6]} s={[1.4, 0.3, 2.1]} c="#3b2c25" />
    <Box p={[-1.85, 0.42, -0.6]} s={[1.32, 0.16, 2.0]} c="#e9e2d3" />
    <Box p={[-1.85, 0.53, -0.25]} s={[1.36, 0.1, 1.3]} c="#c86f4f" />
    <Box p={[-1.85, 0.56, -1.35]} s={[0.9, 0.14, 0.35]} c="#f3ead8" />
    <Box p={[-1.85, 0.75, -1.63]} s={[1.4, 0.75, 0.08]} c="#3b2c25" />

    {/* desk, laptop, mug, lamp, stool */}
    <Box p={[0.6, DESK_TOP - 0.025, -1.78]} s={[1.7, 0.05, 0.75]} c="#8a6243" r={0.6} />
    {[
      [-0.2, -2.1],
      [1.4, -2.1],
      [-0.2, -1.45],
      [1.4, -1.45],
    ].map(([x, z]) => (
      <Box key={`${x}${z}`} p={[x, 0.36, z]} s={[0.05, 0.72, 0.05]} c="#5a3f2b" />
    ))}
    <Box p={[0.55, DESK_TOP + 0.01, -1.58]} s={[0.56, 0.02, 0.34]} c="#b9c0ca" r={0.35} m={0.3} />
    <Box p={[0.55, DESK_TOP + 0.021, -1.62]} s={[0.46, 0.003, 0.16]} c="#3a414d" />
    <Box p={[0.55, DESK_TOP + 0.021, -1.47]} s={[0.16, 0.002, 0.08]} c="#a3aab5" />
    <group position={HINGE} rotation={[LID_TILT, 0, 0]}>
      <Box p={[0, 0.18, 0]} s={[0.56, 0.36, 0.016]} c="#9aa2ad" r={0.35} m={0.3} />
      <mesh position={[0, SCREEN_LOCAL.y, 0.0085]}>
        <planeGeometry args={[SCREEN_LOCAL.w, SCREEN_LOCAL.h]} />
        <meshBasicMaterial color="#f4f1ea" />
      </mesh>
    </group>
    <mesh position={[1.35, DESK_TOP + 0.055, -1.9]}>
      <cylinderGeometry args={[0.045, 0.045, 0.11, 20]} />
      <meshStandardMaterial color="#a8553a" />
    </mesh>
    <mesh position={[0.0, DESK_TOP + 0.015, -1.95]}>
      <cylinderGeometry args={[0.08, 0.09, 0.03, 20]} />
      <meshStandardMaterial color="#1b2230" />
    </mesh>
    <Box p={[0.0, DESK_TOP + 0.215, -1.95]} s={[0.025, 0.4, 0.025]} c="#1b2230" />
    <mesh position={[0.0, DESK_TOP + 0.435, -1.88]} rotation={[0.5, 0, 0]}>
      <coneGeometry args={[0.12, 0.16, 24, 1, true]} />
      <meshStandardMaterial color="#f2c230" emissive="#f2c230" emissiveIntensity={0.6 * lamp} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[HIP[0], HIP[1] - 0.075, HIP[2] + 0.04]}>
      <cylinderGeometry args={[0.17, 0.17, 0.05, 28]} />
      <meshStandardMaterial color="#2a3140" />
    </mesh>
    <Box p={[HIP[0], (HIP[1] - 0.1) / 2, HIP[2] + 0.04]} s={[0.04, HIP[1] - 0.1, 0.04]} c="#1b2230" />
    <mesh position={[HIP[0], 0.01, HIP[2] + 0.04]}>
      <cylinderGeometry args={[0.16, 0.16, 0.02, 28]} />
      <meshStandardMaterial color="#1b2230" />
    </mesh>

    {/* the wall behind the camera: door and a light switch, seen in the reverse shots */}
    <mesh position={[0, 2.4, 2.6]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[9, 4.8]} />
      <meshStandardMaterial color="#202c42" roughness={0.95} />
    </mesh>
    <Box p={[-1.1, 1.0, 2.58]} s={[0.9, 2.0, 0.04]} c="#1a2336" />
    <Box p={[-0.75, 1.0, 2.55]} s={[0.05, 0.05, 0.04]} c="#c9a86a" />

    {/* shelf with books above the desk */}
    <Box p={[0.6, 2.16, -2.08]} s={[1.3, 0.04, 0.22]} c="#8a6243" />
    {["#c86f4f", "#f2c230", "#4f8a8b", "#e9e2d3", "#7d4636", "#4f8a8b", "#c86f4f"].map((c, i) => (
      <Box key={i} p={[0.05 + i * 0.09 + (i > 3 ? 0.25 : 0), 2.29, -2.08]} s={[0.07, 0.22 - (i % 3) * 0.03, 0.17]} c={c} />
    ))}

    {/* plant in the right corner */}
    <mesh position={[2.2, 0.2, -1.8]}>
      <cylinderGeometry args={[0.17, 0.13, 0.4, 20]} />
      <meshStandardMaterial color="#a8553a" />
    </mesh>
    {[
      [2.2, 0.62, -1.8, 0.28],
      [2.05, 0.8, -1.75, 0.2],
      [2.32, 0.85, -1.85, 0.18],
    ].map(([x, y, z, r]) => (
      <mesh key={`${x}${y}`} position={[x, y, z]}>
        <sphereGeometry args={[r, 20, 16]} />
        <meshStandardMaterial color="#4f7d4a" roughness={1} />
      </mesh>
    ))}
  </Canvas3D>
);
