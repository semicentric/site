// Pure geometry for the paper plates. Shared by the live figure on the page
// and the Open Graph image, so both draw exactly the same scene.

export type Diagram = "four-body" | "mixed-dimensional";

type Vector = readonly [number, number, number];
export type Point = { x: number; y: number; scale: number };
export type Scene = {
  surface: string;
  grid: string;
  guide: string;
  bonds: string;
  particles: Point[];
  projection?: Point;
};

/**
 * `phase` is the figure's clock in radians: it only advances while the card
 * is hovered, so wherever it stops is the new rest pose. `energy` (0–1) is how
 * "awake" the figure is; it eases in on hover and out on leave, and scales
 * every hover-only displacement so leaving always settles back smoothly.
 */
export type Pose = { phase: number; energy: number };

export const REST: Pose = { phase: 0, energy: 0 };

const TAU = Math.PI * 2;
export const VIEW = { width: 240, height: 160 };

const BASE: Vector[] = [
  [-37, -22, -25],
  [37, -22, -25],
  [0, -22, 41],
];
const TETRAHEDRON: Vector[] = [...BASE, [0, 37, -4]];
const CENTROID: Vector = [0, -7.25, -3.25];
const BONDS = [
  [0, 1],
  [1, 2],
  [2, 0],
  [0, 3],
  [1, 3],
  [2, 3],
] as const;
const ORBIT: Vector[] = Array.from({ length: 48 }, (_, i) => {
  const angle = (i * TAU) / 48;
  return [58 * Math.cos(angle), -22, 58 * Math.sin(angle)];
});

const PLANE_Y = -21;
const PLANE_EDGE = 53;
const PLANE: Vector[] = [
  [-PLANE_EDGE, PLANE_Y, -PLANE_EDGE],
  [PLANE_EDGE, PLANE_Y, -PLANE_EDGE],
  [PLANE_EDGE, PLANE_Y, PLANE_EDGE],
  [-PLANE_EDGE, PLANE_Y, PLANE_EDGE],
];
const GRID: Vector[][] = [-27, 0, 27].flatMap((step) => [
  [
    [step, PLANE_Y, -PLANE_EDGE],
    [step, PLANE_Y, PLANE_EDGE],
  ],
  [
    [-PLANE_EDGE, PLANE_Y, step],
    [PLANE_EDGE, PLANE_Y, step],
  ],
]);
const CONFINED: Vector[] = [
  [-27, PLANE_Y, 3],
  [23, PLANE_Y, -13],
  [11, PLANE_Y, 26],
];

function camera(yaw: number, pitch: number) {
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosPitch = Math.cos(pitch);
  const sinPitch = Math.sin(pitch);

  return ([x, y, z]: Vector): Point => {
    const horizontal = x * cosYaw - z * sinYaw;
    const depth = x * sinYaw + z * cosYaw;
    const vertical = y * cosPitch - depth * sinPitch;
    const scale = 340 / (340 - (y * sinPitch + depth * cosPitch));

    return { x: 120 + horizontal * scale, y: 80 - vertical * scale, scale };
  };
}

function coordinates({ x, y }: Point) {
  return `${x.toFixed(2)} ${y.toFixed(2)}`;
}

function path(points: Point[], closed = false) {
  return `M${points.map(coordinates).join("L")}${closed ? "Z" : ""}`;
}

export function particleTransform(point: Point) {
  return `translate(${coordinates(point)}) scale(${point.scale.toFixed(3)})`;
}

function fourBody({ phase, energy }: Pose): Scene {
  // The ring tilts a touch towards the viewer as the system wakes, and the
  // tetrahedron spins inside it while drawing in on itself: a slow, breathing
  // collapse towards the centre.
  const pitch = 0.57 + 0.06 * energy;
  const project = camera(phase + 0.35, pitch);
  const squeeze = energy * (0.12 + 0.06 * Math.sin(phase * 3));
  const particles = TETRAHEDRON.map(([x, y, z], index) => {
    const pull = index === 3 ? squeeze * 1.35 : squeeze;
    return project([
      x + (CENTROID[0] - x) * pull,
      y + (CENTROID[1] - y) * pull,
      z + (CENTROID[2] - z) * pull,
    ]);
  });

  return {
    surface: "",
    grid: "",
    guide: path(ORBIT.map(camera(0, pitch)), true),
    bonds: BONDS.map(([a, b]) => path([particles[a], particles[b]])).join(" "),
    particles,
  };
}

function mixedDimensional({ phase, energy }: Pose): Scene {
  // The free particle circles above the plane and bobs; its shadow tracks it
  // on the plane while the three confined particles drift, staying flat.
  const project = camera(0.61 + Math.sin(phase) * 0.19, 0.48);
  const x = Math.sin(phase) * 21;
  const z = Math.cos(phase) * 17 - 6;
  const lift = 39 + 4 * Math.sin(phase * 2) + 5 * energy;
  const raised = project([x, lift, z]);
  const projection = project([x, PLANE_Y, z]);
  const confined = CONFINED.map(([cx, cy, cz], index) => {
    const turn = phase * 1.6 + index * 2.1;
    return project([
      cx + Math.cos(turn) * 4 * energy,
      cy,
      cz + Math.sin(turn) * 4 * energy,
    ]);
  });

  return {
    surface: path(PLANE.map(project), true),
    grid: GRID.map((line) => path(line.map(project))).join(" "),
    guide: path([projection, raised]),
    bonds: "",
    particles: [...confined, raised],
    projection,
  };
}

export function scene(diagram: Diagram, pose: Pose = REST): Scene {
  return diagram === "four-body" ? fourBody(pose) : mixedDimensional(pose);
}

/** Dash offset for the guide line, so dashes flow while the figure moves. */
export function guideDashOffset({ phase }: Pose) {
  return (-phase * 6).toFixed(2);
}
