import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { BASE, Block, Env, F, FOV, Halo, Rig, type V3, WBox, far } from "../inside/Factory3D";

// "Why Claude makes things up", set in a dark room at night (owner's reference, 2026-12-03: a cosy desk scene lit by a
// big monitor, Claude as a blocky 3D clay creature on the desk, a night window). Same camera rules as the word
// factory (no tilt, horizon at y 840, sets laid out in base-camera frame pixels), so the SVG overlays in Sets.tsx ride
// on layerMatrix. Two worlds: the room (desk, monitor, Claude) and "inside Claude" (the I DON'T KNOW switch room).
// Palette: night blue-violet, the monitor's cool glow, one warm lamp; red means made up, green means right.
export const BOARD_Z = -1.9; // the monitor's screen face
export const CLAUDE_Z = -0.85; // where Claude stands on the desk (feet)
export const PANEL_Z = -1.2; // the switch panel's face (inside Claude)
export const BOARD = { x: 300, y: 600, w: 760, h: 470 }; // the monitor's screen, frame pixels at BOARD_Z
export const PANEL = { x: 360, y: 700, w: 680, h: 820 };
export const LEVER: [number, number] = [570, 1290]; // pivot, panel pixels
export const LAMP: [number, number] = [570, 820];

const NIGHT = "#0b0a18";
const DESK_Y = 0.74; // desk top, metres
const CLAY = "#e58a63";
const EYE = "#151018";

// Claude as a blocky clay creature (the shape from the AI-mistakes video, now built in 3D): a wide body, two square
// eyes, a stub arm on each side, four legs. `hop` lifts him (m), `squash` flattens him, `armL`/`armR` 0..1 raise the
// arms, `look` shifts the eyes (-1 left .. 1 right), `eyes` 0..1 is the blink.
export type ClaudePose = { hop: number; squash: number; armL: number; armR: number; look: number; eyes: number; turn: number };
export const VoxelClaude: React.FC<{ pose: ClaudePose }> = ({ pose }) => {
  const [x] = far(830, 0, CLAUDE_Z);
  const BW = 0.62;
  const BH = 0.4;
  const BD = 0.38;
  const LEG = 0.12;
  const sq = 1 - pose.squash * 0.12;
  const mat = <meshStandardMaterial color={CLAY} roughness={0.85} metalness={0} />;
  const eyeH = 0.1 * Math.max(0.15, pose.eyes);
  return (
    <group position={[x, DESK_Y, CLAUDE_Z - BD / 2]} rotation={[0, pose.turn, 0]}>
      {[-0.24, -0.09, 0.09, 0.24].map((lx) => (
        <mesh key={lx} position={[lx, LEG / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.075, LEG, 0.075]} />
          {mat}
        </mesh>
      ))}
      <group position={[0, LEG + pose.hop, 0]} scale={[1 + pose.squash * 0.06, sq, 1]}>
        <mesh position={[0, BH / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[BW, BH, BD]} />
          {mat}
        </mesh>
        {[-1, 1].map((side) => {
          const up = side < 0 ? pose.armL : pose.armR;
          return (
            <group key={side} position={[side * (BW / 2), BH * 0.55, 0]} rotation={[0, 0, side * up * 2.2]}>
              <mesh position={[side * 0.06, 0, 0]} castShadow>
                <boxGeometry args={[0.12, 0.13, 0.13]} />
                {mat}
              </mesh>
            </group>
          );
        })}
        {[-0.13, 0.13].map((ex) => (
          <mesh key={ex} position={[ex + pose.look * 0.03, BH * 0.66, BD / 2 + 0.004]}>
            <boxGeometry args={[0.065, eyeH, 0.012]} />
            <meshStandardMaterial color={EYE} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// Stars in the window (metres on the back wall).
const STARS = Array.from({ length: 26 }, (_, i) => [-1.95 + ((i * 0.37) % 1.25), 2.2 + ((i * 0.53) % 2.1), i % 4 === 0 ? 0.018 : 0.01]);

const Room: React.FC<{ frame: number; glow: string; burst: number; claude: ClaudePose }> = ({ frame, glow, burst, claude }) => {
  const sq = (BASE[2] - BOARD_Z) / F;
  const [sx, sy] = far(BOARD.x + BOARD.w / 2, BOARD.y + BOARD.h / 2, BOARD_Z);
  const screenW = BOARD.w * sq;
  const screenH = BOARD.h * sq;
  const deskL = far(150, 0, -0.55)[0];
  const deskR = 3.2;
  const deskCx = (deskL + deskR) / 2;
  return (
    <>
      <color attach="background" args={[NIGHT]} />
      <fog attach="fog" args={[NIGHT, 9, 22]} />
      <Env strength={0.1} />
      <ambientLight intensity={0.16} color="#8f86ff" />
      <hemisphereLight args={["#5a5cc8", "#0d0a12", 0.28]} />
      {/* The monitor is the key light: cool, filling the desk and the front of Claude; a hit tints it. */}
      <pointLight position={[sx, sy - 0.1, BOARD_Z + 1.1]} intensity={9 + 10 * burst} distance={6} decay={1.4} color={glow} />
      <spotLight position={[sx, sy, BOARD_Z + 0.3]} angle={0.9} penumbra={1} intensity={10 + 8 * burst} distance={7} decay={1.4} color={glow} />
      {/* A warm lamp on the shelf at the right, and moonlight through the window from the left. */}
      <pointLight position={[2.3, 2.15, -2.1]} intensity={5} distance={5} decay={1.5} color="#ffb070" />
      <directionalLight
        position={[-4, 6, 3]}
        intensity={0.55}
        color="#9fb4ff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-2}
        shadow-camera-near={1}
        shadow-camera-far={25}
        shadow-bias={-0.0005}
      />
      <spotLight position={[-0.4, 6, 5]} angle={0.35} penumbra={1} intensity={14} distance={16} decay={1.5} color="#e9e4ff" />

      {/* Floor (dark boards) and a round rug under the desk. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
        <planeGeometry args={[20, 14]} />
        <meshStandardMaterial color="#1a1624" roughness={0.55} metalness={0.1} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => -4 + i * 0.5).map((x) => (
        <WBox key={`fb${x}`} p={[x, 0.002, -3]} s={[0.012, 0.004, 14]} c="#100d18" />
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.6, 0.006, -1.2]} receiveShadow>
        <circleGeometry args={[2.2, 64]} />
        <meshStandardMaterial color="#201b38" roughness={0.95} />
      </mesh>

      {/* Back wall with a window: night sky, stars, and the moon (the one the whole video is about). */}
      <mesh position={[0, 3, -2.6]} receiveShadow>
        <planeGeometry args={[14, 6]} />
        <meshStandardMaterial color="#1b1834" roughness={0.9} />
      </mesh>
      <WBox p={[-1.3, 3.15, -2.58]} s={[1.5, 2.2, 0.06]} c="#2a2546" m={0.2} r={0.6} />
      <mesh position={[-1.3, 3.15, -2.54]}>
        <planeGeometry args={[1.34, 2.04]} />
        <meshBasicMaterial color="#14214f" />
      </mesh>
      {STARS.map(([x, y, r], i) => (
        <mesh key={`st${i}`} position={[x, y, -2.53]}>
          <circleGeometry args={[r * (0.8 + 0.2 * Math.sin(frame / 9 + i)), 8]} />
          <meshBasicMaterial color="#e8ecff" />
        </mesh>
      ))}
      <mesh position={[-0.9, 2.75, -2.52]}>
        <circleGeometry args={[0.2, 40]} />
        <meshBasicMaterial color="#fff3cf" />
      </mesh>
      <Halo p={[-0.9, 2.75, -2.48]} size={1.1} color="#fff0c0" o={0.5} />
      <WBox p={[-1.3, 3.15, -2.5]} s={[0.04, 2.04, 0.04]} c="#2a2546" />
      <WBox p={[-1.3, 3.15, -2.5]} s={[1.34, 0.04, 0.04]} c="#2a2546" />
      {/* A shelf on the right with a warm lamp, a plant and books; a violet LED strip under it. */}
      <WBox p={[2.3, 1.9, -2.42]} s={[1.6, 0.05, 0.32]} c="#3a2f2a" r={0.7} />
      <mesh position={[2.3, 1.872, -2.3]}>
        <boxGeometry args={[1.5, 0.012, 0.02]} />
        <meshBasicMaterial color="#9a7bff" />
      </mesh>
      <Halo p={[2.3, 1.8, -2.25]} size={1.4} color="#7a5cff" o={0.35} />
      <mesh position={[2.55, 2.1, -2.4]}>
        <sphereGeometry args={[0.11, 20, 14]} />
        <meshBasicMaterial color="#ffd09a" />
      </mesh>
      <Halo p={[2.55, 2.1, -2.3]} size={0.9} color="#ffb070" o={0.7} />
      {[0, 1, 2, 3].map((k) => (
        <WBox key={`bk${k}`} p={[1.75 + k * 0.09, 2.05, -2.42]} s={[0.07, 0.24 - (k % 2) * 0.04, 0.2]} c={["#6b4bd0", "#3a7bd5", "#c9583f", "#e0b04a"][k]} r={0.8} />
      ))}
      <mesh position={[2.1, 2.02, -2.42]} castShadow>
        <cylinderGeometry args={[0.07, 0.06, 0.18, 16]} />
        <meshStandardMaterial color="#c9785a" roughness={0.8} />
      </mesh>
      <mesh position={[2.1, 2.2, -2.42]}>
        <icosahedronGeometry args={[0.13, 0]} />
        <meshStandardMaterial color="#3f8a5a" roughness={0.8} flatShading />
      </mesh>

      {/* The desk: top, front edge, legs. */}
      <mesh position={[deskCx, DESK_Y - 0.03, -1.45]} castShadow receiveShadow>
        <boxGeometry args={[deskR - deskL, 0.06, 1.8]} />
        <meshStandardMaterial color="#2c2633" roughness={0.6} metalness={0.15} />
      </mesh>
      {[deskL + 0.08, deskR - 0.08].flatMap((x) => [-0.65, -2.25].map((z) => (
        <WBox key={`dl${x}${z}`} p={[x, (DESK_Y - 0.06) / 2, z]} s={[0.06, DESK_Y - 0.06, 0.06]} c="#16131d" m={0.4} />
      )))}

      {/* The monitor: thin bezel, the glowing screen (its picture is SVG), the neck and the foot on the desk. */}
      <Block x={BOARD.x - 16} y={BOARD.y - 16} w={BOARD.w + 32} h={BOARD.h + 32} z={BOARD_Z - 0.005} d={0.05} c="#0b0a10" m={0.4} r={0.35} />
      <mesh position={[sx, sy, BOARD_Z]}>
        <planeGeometry args={[screenW, screenH]} />
        <meshBasicMaterial color="#14121c" />
      </mesh>
      <Halo p={[sx, sy, BOARD_Z + 0.2]} size={4.2} color={glow} o={0.16 + 0.25 * burst} />
      <WBox p={[sx, (DESK_Y + sy - screenH / 2) / 2, BOARD_Z - 0.12]} s={[0.1, sy - screenH / 2 - DESK_Y, 0.05]} c="#1a1822" m={0.5} r={0.35} />
      <WBox p={[sx, DESK_Y + 0.012, BOARD_Z - 0.05]} s={[0.5, 0.024, 0.28]} c="#1a1822" m={0.5} r={0.35} />
      {/* Keyboard with a faint violet underglow, and a mouse. */}
      <WBox p={[sx - 0.25, DESK_Y + 0.02, -1.25]} s={[0.95, 0.03, 0.3]} c="#1d1b26" m={0.3} r={0.5} />
      {Array.from({ length: 4 }, (_, r) => Array.from({ length: 14 }, (_, c) => (
        <WBox key={`k${r}-${c}`} p={[sx - 0.25 - 0.43 + c * 0.066, DESK_Y + 0.042, -1.36 + r * 0.068]} s={[0.054, 0.016, 0.054]} c="#2a2836" m={0.2} r={0.6} />
      )))}
      <mesh position={[sx - 0.25, DESK_Y + 0.004, -1.25]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.05, 0.4]} />
        <meshBasicMaterial color="#6d4bff" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[sx + 0.4, DESK_Y + 0.02, -1.2]} castShadow>
        <boxGeometry args={[0.08, 0.035, 0.12]} />
        <meshStandardMaterial color="#1d1b26" roughness={0.4} />
      </mesh>
      {/* A mug left of the keyboard. */}
      <mesh position={[deskL + 0.5, DESK_Y + 0.06, -1.0]} castShadow>
        <cylinderGeometry args={[0.055, 0.05, 0.12, 20]} />
        <meshStandardMaterial color="#d9d2c4" roughness={0.5} />
      </mesh>

      <VoxelClaude pose={claude} />
    </>
  );
};

// Inside Claude: a dark violet machine room with one big panel, the I DON'T KNOW lamp over a big lever, and a name-card
// reader. `lever` 1 is up (ON), 0 is down (OFF); `lamp` 0..1 is how lit the lamp is.
const Inside: React.FC<{ frame: number; lever: number; lamp: number; alarm: number }> = ({ frame, lever, lamp, alarm }) => {
  const q = (BASE[2] - PANEL_Z) / F;
  const pivot = far(LEVER[0], LEVER[1], PANEL_Z + 0.06);
  const lampAt = far(LAMP[0], LAMP[1], PANEL_Z + 0.1);
  // Up is 34 degrees right of vertical, down is the same below.
  const angle = -0.6 + (1 - lever) * -(Math.PI - 1.2);
  const ARM = 200 * q;
  return (
    <>
      <color attach="background" args={["#0d0b1a"]} />
      <fog attach="fog" args={["#0d0b1a", 8, 22]} />
      <Env strength={0.12} />
      <ambientLight intensity={0.22} color="#b9b0ff" />
      <hemisphereLight args={["#7a6ad8", "#0a0812", 0.3]} />
      <spotLight position={[-0.4, 6.5, 4.5]} angle={0.45} penumbra={0.9} intensity={36} distance={20} decay={1.5} color="#fff0de" />
      <directionalLight
        position={[-2.5, 7, 6]}
        intensity={0.6}
        color="#ffe2c8"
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
      {/* The lamp lights the room red-orange while it is on; the alarm pulses it when the switch flips wrongly. */}
      <pointLight position={[lampAt[0], lampAt[1], lampAt[2] + 0.5]} intensity={0.2 + 7 * lamp + 5 * alarm} distance={7} decay={1.5} color="#ff6a3c" />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]} receiveShadow>
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial color="#17131f" roughness={0.6} metalness={0.2} />
      </mesh>
      <mesh position={[0, 4, -2.4]} receiveShadow>
        <planeGeometry args={[20, 8]} />
        <meshStandardMaterial color="#1d1830" roughness={0.9} />
      </mesh>
      {/* Clay ribs on the walls (Claude's colour), and slow sparks drifting up: the room is alive. */}
      {[-3.6, -2.4, 3.2, 4.4].map((x) => (
        <WBox key={`rib${x}`} p={[x, 2.6, -2.3]} s={[0.22, 5.2, 0.16]} c="#a9573c" m={0.2} r={0.6} />
      ))}
      {Array.from({ length: 16 }, (_, i) => {
        const t = (frame / 260 + ((i * 0.41) % 1)) % 1;
        return <Halo key={`sp${i}`} p={[-3 + ((i * 1.37) % 6.4), 0.4 + t * 3.4, -1.6 - ((i * 0.53) % 1.2)]} size={0.04} color="#ffb48a" o={0.5 * Math.sin(Math.PI * t)} />;
      })}
      {/* Thick cables from the panel into the floor. */}
      {[-0.7, -0.45].map((x, i) => (
        <WBox key={`cb${x}`} p={[far(PANEL.x + PANEL.w, 0, PANEL_Z)[0] + 0.25 + i * 0.18, 1.4, PANEL_Z - 0.4]} s={[0.09, 2.8, 0.09]} c={i ? "#a9573c" : "#3a3f4a"} m={0.3} r={0.5} />
      ))}

      {/* The panel and its parts. */}
      <Block x={PANEL.x - 24} y={PANEL.y - 24} w={PANEL.w + 48} h={PANEL.h + 48} z={PANEL_Z - 0.02} d={0.35} c="#2b2440" m={0.35} r={0.5} />
      <Block x={PANEL.x} y={PANEL.y} w={PANEL.w} h={PANEL.h} z={PANEL_Z} d={0.04} c="#1a1528" m={0.2} r={0.7} cast={false} />
      <Block x={PANEL.x + 60} y={PANEL.y + PANEL.h + 24} w={60} h={1650 - PANEL.y - PANEL.h - 24} z={PANEL_Z - 0.1} d={0.2} c="#1a1528" />
      <Block x={PANEL.x + PANEL.w - 120} y={PANEL.y + PANEL.h + 24} w={60} h={1650 - PANEL.y - PANEL.h - 24} z={PANEL_Z - 0.1} d={0.2} c="#1a1528" />
      {/* Lamp: a dome in a ring, glowing when on. */}
      <mesh position={lampAt} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[100 * q, 100 * q, 0.08, 40]} />
        <meshStandardMaterial color="#1a1010" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[lampAt[0], lampAt[1], lampAt[2] + 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <sphereGeometry args={[80 * q, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={lamp > 0.5 ? "#ff6a3c" : "#4a1a12"} emissive="#ff4a24" emissiveIntensity={0.05 + 2.2 * Math.max(lamp, alarm)} roughness={0.25} />
      </mesh>
      <Halo p={[lampAt[0], lampAt[1], lampAt[2] + 0.3]} size={1.4} color="#ff6a3c" o={0.75 * Math.max(lamp, alarm)} />
      {/* Lever: a slotted base plate, the hub, the arm and its red knob, rotating about the hub. */}
      <Block x={LEVER[0] - 50} y={LEVER[1] - 215} w={100} h={430} z={PANEL_Z + 0.03} d={0.03} c="#0e0b18" cast={false} />
      <mesh position={pivot} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[46 * q, 46 * q, 0.12, 32]} />
        <meshStandardMaterial color="#c9c2b6" metalness={0.7} roughness={0.3} />
      </mesh>
      <group position={[pivot[0], pivot[1], pivot[2] + 0.06]} rotation={[0, 0, angle]}>
        <mesh position={[0, ARM / 2, 0]} castShadow>
          <cylinderGeometry args={[14 * q, 18 * q, ARM, 20]} />
          <meshStandardMaterial color="#d8d2c6" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh position={[0, ARM, 0]} castShadow>
          <sphereGeometry args={[42 * q, 24, 16]} />
          <meshStandardMaterial color="#e0402c" roughness={0.3} metalness={0.1} />
        </mesh>
      </group>
      {/* Name-card reader: a box with a slot on top, and the ticket printer under it. */}
      <Block x={760} y={760} w={240} h={150} z={PANEL_Z + 0.12} d={0.16} c="#3a3150" m={0.3} r={0.5} />
      <Block x={760} y={1040} w={240} h={110} z={PANEL_Z + 0.12} d={0.16} c="#3a3150" m={0.3} r={0.5} />
    </>
  );
};

export const REST: ClaudePose = { hop: 0, squash: 0, armL: 0, armR: 0, look: 0, eyes: 1, turn: 0 };
export const Stage: React.FC<{
  cam: V3;
  frame: number;
  world: "room" | "inside";
  glow?: string;
  burst?: number;
  claude?: ClaudePose;
  lever?: number;
  lamp?: number;
  alarm?: number;
}> = ({ cam, frame, world, glow = "#8a9cff", burst = 0, claude = REST, lever = 1, lamp = 1, alarm = 0 }) => (
  <ThreeCanvas
    width={1080}
    height={1920}
    style={{ position: "absolute", inset: 0 }}
    gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
    shadows="soft"
    camera={{ fov: FOV, position: cam }}
  >
    <Rig cam={cam} />
    {world === "room" ? <Room frame={frame} glow={glow} burst={burst} claude={claude} /> : <Inside frame={frame} lever={lever} lamp={lamp} alarm={alarm} />}
  </ThreeCanvas>
);
