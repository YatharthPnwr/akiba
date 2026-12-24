"use client";

/**
 * The savings badge as a real 3D card hanging from a lanyard. Drag it with
 * the mouse or a finger and let go to fling it; rope physics does the rest.
 * Loaded lazily (three.js + Rapier are large), see SavingsBadge.tsx.
 */
import { Environment, Lightformer } from "@react-three/drei";
import { Canvas, extend, useThree, type ThreeElement, type ThreeEvent } from "@react-three/fiber";
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useAfterPhysicsStep,
  useBeforePhysicsStep,
  useRopeJoint,
  useSphericalJoint,
  type RapierRigidBody,
  type RigidBodyProps,
} from "@react-three/rapier";
import { MeshLineGeometry, MeshLineMaterial } from "meshline";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { BadgeData } from "@/lib/results/badge";
import {
  CARD_H,
  CARD_RADIUS,
  CARD_W,
  drawBack,
  drawFront,
  drawStrap,
  pageFontFamily,
  TEX_W,
} from "./drawCard";

extend({ MeshLineGeometry, MeshLineMaterial });

declare module "@react-three/fiber" {
  interface ThreeElements {
    meshLineGeometry: ThreeElement<typeof MeshLineGeometry>;
    meshLineMaterial: ThreeElement<typeof MeshLineMaterial>;
  }
}

const THICKNESS = 0.02;
const SEGMENT_LENGTH = 1;
/** Where the strap meets the clip, in card space (above the card's top edge). */
const CLIP_ANCHOR: [number, number, number] = [0, CARD_H / 2 + 0.25, 0];
/** Pixels per world unit in the card textures. */
const PX = TEX_W / CARD_W;

function cardShape(): THREE.Shape {
  const w = CARD_W;
  const h = CARD_H;
  const r = CARD_RADIUS;
  const x = -w / 2;
  const y = -h / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y);
  shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + h - r);
  shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  shape.lineTo(x + r, y + h);
  shape.quadraticCurveTo(x, y + h, x, y + h - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  // The punched slot, matching the one painted in drawCard.ts.
  const sw = 160 / PX;
  const sh = 30 / PX;
  const top = h / 2 - 46 / PX;
  const slot = new THREE.Path();
  slot.absarc(-sw / 2 + sh / 2, top - sh / 2, sh / 2, Math.PI / 2, (Math.PI * 3) / 2, false);
  slot.lineTo(sw / 2 - sh / 2, top - sh);
  slot.absarc(sw / 2 - sh / 2, top - sh / 2, sh / 2, -Math.PI / 2, Math.PI / 2, false);
  slot.lineTo(-sw / 2 + sh / 2, top);
  shape.holes.push(slot);
  return shape;
}

/** Shape UVs are in world units; map the card's extent onto the texture. */
function fitToCard(texture: THREE.Texture, anisotropy: number) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  texture.repeat.set(1 / CARD_W, 1 / CARD_H);
  texture.offset.set(0.5, 0.5);
  return texture;
}

function canvasTexture(paint: (canvas: HTMLCanvasElement) => void) {
  const canvas = document.createElement("canvas");
  paint(canvas);
  return new THREE.CanvasTexture(canvas);
}

function makeScratch() {
  return {
    pointer: new THREE.Vector3(),
    dir: new THREE.Vector3(),
    target: new THREE.Vector3(),
    euler: new THREE.Euler(),
    quat: new THREE.Quaternion(),
    lerpedJ1: null as THREE.Vector3 | null,
    lerpedJ2: null as THREE.Vector3 | null,
    curve: new THREE.CatmullRomCurve3(
      [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
      false,
      "chordal",
    ),
  };
}

function Badge({ data, onYellow }: { data: BadgeData; onYellow: boolean }) {
  const band = useRef<THREE.Mesh<MeshLineGeometry, MeshLineMaterial>>(null);
  const fixed = useRef<RapierRigidBody>(null!);
  const j1 = useRef<RapierRigidBody>(null!);
  const j2 = useRef<RapierRigidBody>(null!);
  const j3 = useRef<RapierRigidBody>(null!);
  const card = useRef<RapierRigidBody>(null!);

  const { size, gl } = useThree();
  const anisotropy = gl.capabilities.getMaxAnisotropy();
  const [dragOffset, setDragOffset] = useState<THREE.Vector3 | null>(null);
  const [hovered, setHovered] = useState(false);

  // Scratch objects reused every frame, so the loop allocates nothing.
  const scratch = useRef<ReturnType<typeof makeScratch> | null>(null);

  const geometry = useMemo(() => {
    const shape = cardShape();
    const face = new THREE.ShapeGeometry(shape, 16);
    const edge = new THREE.ExtrudeGeometry(shape, { depth: THICKNESS, bevelEnabled: false, curveSegments: 16 });
    edge.translate(0, 0, -THICKNESS / 2);
    return { face, edge };
  }, []);
  useEffect(() => () => {
    geometry.face.dispose();
    geometry.edge.dispose();
  }, [geometry]);

  // Repaint the front only when what it shows changes.
  const key = JSON.stringify(data);
  const family = useMemo(() => pageFontFamily(), []);
  const front = useMemo(
    () => fitToCard(canvasTexture((c) => drawFront(c, JSON.parse(key) as BadgeData, family)), anisotropy),
    [key, family, anisotropy],
  );
  const back = useMemo(() => fitToCard(canvasTexture((c) => drawBack(c, family)), anisotropy), [family, anisotropy]);
  const strap = useMemo(() => {
    const t = canvasTexture((c) => drawStrap(c, family, onYellow));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = anisotropy;
    return t;
  }, [family, anisotropy, onYellow]);
  const strapMaterial = useMemo(
    () => ({
      color: "white",
      resolution: new THREE.Vector2(size.width, size.height),
      useMap: 1,
      map: strap,
      repeat: new THREE.Vector2(-3, 1),
      lineWidth: 1,
    }),
    [size.width, size.height, strap],
  );
  useEffect(() => () => front.dispose(), [front]);
  useEffect(() => () => {
    back.dispose();
    strap.dispose();
  }, [back, strap]);

  useRopeJoint(fixed, j1, [[0, 0, 0], [0, 0, 0], SEGMENT_LENGTH]);
  useRopeJoint(j1, j2, [[0, 0, 0], [0, 0, 0], SEGMENT_LENGTH]);
  useRopeJoint(j2, j3, [[0, 0, 0], [0, 0, 0], SEGMENT_LENGTH]);
  useSphericalJoint(j3, card, [[0, 0, 0], CLIP_ANCHOR]);

  useEffect(() => {
    if (!hovered) return;
    document.body.style.cursor = dragOffset ? "grabbing" : "grab";
    return () => {
      document.body.style.cursor = "";
    };
  }, [hovered, dragOffset]);

  const getThree = useThree((state) => state.get);

  // Before each physics step: move a dragged card to the pointer, and turn
  // the card gently back to face the viewer.
  useBeforePhysicsStep(() => {
    const body = card.current;
    if (!body) return;
    const s = (scratch.current ??= makeScratch());

    if (dragOffset) {
      const { pointer, camera } = getThree();
      // Project the pointer onto the plane the card hangs in.
      s.pointer.set(pointer.x, pointer.y, 0.5).unproject(camera);
      s.dir.copy(s.pointer).sub(camera.position).normalize();
      s.pointer.add(s.dir.multiplyScalar(camera.position.length()));
      [fixed, j1, j2, j3, card].forEach((r) => r.current?.wakeUp());
      body.setNextKinematicTranslation({
        x: s.pointer.x - dragOffset.x,
        y: s.pointer.y - dragOffset.y,
        z: s.pointer.z - dragOffset.z,
      });
    }

    // Only while awake: nudging a resting card would keep waking it up.
    if (!body.isSleeping()) {
      const q = body.rotation();
      s.euler.setFromQuaternion(s.quat.set(q.x, q.y, q.z, q.w));
      const ang = body.angvel();
      body.setAngvel({ x: ang.x, y: ang.y - s.euler.y * 0.25, z: ang.z }, false);
    }
  });

  // After each step: redraw the strap from where the bodies are now. With a
  // variable time step that is exactly where the meshes are drawn this frame,
  // so the strap's end stays locked to the clip.
  useAfterPhysicsStep((world) => {
    const [f, a, b, c, mesh] = [fixed.current, j1.current, j2.current, j3.current, band.current];
    if (!f || !a || !b || !c || !mesh) return;
    const s = (scratch.current ??= makeScratch());
    const dt = world.timestep;

    // Smooth the two middle joints so the strap doesn't jitter.
    const smooth = (current: THREE.Vector3 | null, target: { x: number; y: number; z: number }) => {
      const t = s.target.set(target.x, target.y, target.z);
      const v = current ?? t.clone();
      const dist = Math.max(0.1, Math.min(1, v.distanceTo(t)));
      return v.lerp(t, Math.min(1, dt * (10 + dist * 40)));
    };
    s.lerpedJ1 = smooth(s.lerpedJ1, a.translation());
    s.lerpedJ2 = smooth(s.lerpedJ2, b.translation());

    const p = s.curve.points;
    const ct = c.translation();
    const ft = f.translation();
    p[0].set(ct.x, ct.y, ct.z);
    p[1].copy(s.lerpedJ2);
    p[2].copy(s.lerpedJ1);
    p[3].set(ft.x, ft.y, ft.z);
    mesh.geometry.setPoints(s.curve.getPoints(32));
  });

  const segment: RigidBodyProps = {
    type: "dynamic",
    canSleep: true,
    colliders: false,
    angularDamping: 4,
    linearDamping: 4,
  };

  const grab = (e: ThreeEvent<PointerEvent>) => {
    const body = card.current;
    if (!body) return;
    (e.target as unknown as Element).setPointerCapture(e.pointerId);
    const t = body.translation();
    setDragOffset(new THREE.Vector3().copy(e.point).sub(new THREE.Vector3(t.x, t.y, t.z)));
  };
  const release = (e: ThreeEvent<PointerEvent>) => {
    (e.target as unknown as Element).releasePointerCapture(e.pointerId);
    setDragOffset(null);
  };

  return (
    <>
      {/* Hung a little higher on the poster, where a headline follows right below. */}
      <group position={[0, onYellow ? 4.12 : 4, 0]}>
        <RigidBody ref={fixed} {...segment} type="fixed" />
        <RigidBody position={[0.5, 0, 0]} ref={j1} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1, 0, 0]} ref={j2} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody position={[1.5, 0, 0]} ref={j3} {...segment}>
          <BallCollider args={[0.1]} />
        </RigidBody>
        <RigidBody
          position={[2, 0, 0]}
          ref={card}
          {...segment}
          type={dragOffset ? "kinematicPosition" : "dynamic"}
        >
          <CuboidCollider args={[CARD_W / 2, CARD_H / 2, THICKNESS / 2]} />
          <group
            onPointerOver={() => setHovered(true)}
            onPointerOut={() => setHovered(false)}
            onPointerDown={grab}
            onPointerUp={release}
          >
            <mesh geometry={geometry.face} position={[0, 0, THICKNESS / 2 + 0.0005]}>
              <meshPhysicalMaterial
                map={front}
                // On the poster the print glows in its exact colours and the lights only add
                // reflections. Lit normally, its yellow never matches the page around it.
                color={onYellow ? "black" : "white"}
                emissive={onYellow ? "white" : "black"}
                emissiveMap={front}
                clearcoat={1}
                clearcoatRoughness={0.1}
                roughness={0.45}
                metalness={0.1}
                envMapIntensity={0.7}
              />
            </mesh>
            <mesh geometry={geometry.face} position={[0, 0, -THICKNESS / 2 - 0.0005]} rotation={[0, Math.PI, 0]}>
              <meshPhysicalMaterial map={back} clearcoat={1} clearcoatRoughness={0.1} roughness={0.45} metalness={0.1} envMapIntensity={0.7} />
            </mesh>
            <mesh geometry={geometry.edge}>
              <meshStandardMaterial color="#2a2b30" metalness={0.6} roughness={0.35} />
            </mesh>
            {/* Metal clip from the slot up to the strap. */}
            <mesh position={[0, CARD_H / 2 + 0.06, 0]}>
              <boxGeometry args={[0.2, 0.26, 0.045]} />
              <meshStandardMaterial color="#c9ccd3" metalness={1} roughness={0.22} />
            </mesh>
            <mesh position={[0, CLIP_ANCHOR[1] - 0.04, 0]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.07, 0.018, 12, 32]} />
              <meshStandardMaterial color="#c9ccd3" metalness={1} roughness={0.22} />
            </mesh>
          </group>
        </RigidBody>
      </group>
      <mesh ref={band}>
        <meshLineGeometry />
        <meshLineMaterial args={[strapMaterial]} depthTest={false} />
      </mesh>
    </>
  );
}

interface LanyardProps {
  data: BadgeData;
  /** False while scrolled out of view: rendering pauses to save battery. */
  active: boolean;
  /** Hangs over a yellow background, so the strap is dark. */
  onYellow?: boolean;
  /** Called once WebGL is up, so the flat placeholder can fade out. */
  onReady?: () => void;
}

export default function Lanyard({ data, active, onYellow = false, onReady }: LanyardProps) {
  return (
    <Canvas
      camera={{ position: [0, 0, 8], fov: 25 }}
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      // No film-like tone curve on the poster: it would grey out the yellow.
      flat={onYellow}
      frameloop={active ? "always" : "never"}
      aria-hidden
      style={{ touchAction: "pan-y" }}
      onCreated={() => onReady?.()}
    >
      <ambientLight intensity={Math.PI * 0.18} />
      <Suspense fallback={null}>
        <Physics gravity={[0, -40, 0]} timeStep="vary">
          <Badge data={data} onYellow={onYellow} />
        </Physics>
      </Suspense>
      <Environment background={false} blur={0.75} resolution={256} environmentIntensity={onYellow ? 0.4 : 1}>
        <Lightformer intensity={2} color="white" position={[0, -1, 5]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[-1, -1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={3} color="white" position={[1, 1, 1]} rotation={[0, 0, Math.PI / 3]} scale={[100, 0.1, 1]} />
        <Lightformer intensity={8} color="#9cc7f7" position={[-10, 0, 14]} rotation={[0, Math.PI / 2, Math.PI / 3]} scale={[100, 10, 1]} />
      </Environment>
    </Canvas>
  );
}
