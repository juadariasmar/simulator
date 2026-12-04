import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { RigidBody, CuboidCollider, CylinderCollider } from '@react-three/rapier';
import { ARENA_CENTER_Z, CIRCUIT_GATES } from '../physics/trackCircuit';

export const GATE_POSITIONS: [number, number, number][] = CIRCUIT_GATES.map(
  (g) => g.position
);

interface TrackProps {
  onGatePassed: (gateIndex: number) => void;
  activeGateIndex: number;
  completedGates: number[];
}

function createTarmacTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle surface grain
    for (let i = 0; i < 3500; i++) {
      const x = (i * 73) % 512;
      const y = (i * 197) % 512;
      const shade = i % 2 === 0 ? 'rgba(148,163,184,0.04)' : 'rgba(2,6,23,0.16)';
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 2, 2);
    }

    // Concrete slab seams
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.45)';
    ctx.lineWidth = 2;
    for (let p = 0; p <= 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }

    // Subtle corner rivets
    ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
    for (let x = 128; x < 512; x += 128) {
      for (let y = 128; y < 512; y += 128) {
        ctx.fillRect(x - 3, y - 3, 6, 6);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 24);
  tex.anisotropy = Math.min(8, maxAnisotropy || 1);
  return tex;
}

export function Track({ onGatePassed, activeGateIndex, completedGates }: TrackProps) {
  const { gl } = useThree();
  const pathMarkersRef = useRef<THREE.InstancedMesh>(null);
  const perimeterPylonsRef = useRef<THREE.InstancedMesh>(null);
  const perimeterCapsRef = useRef<THREE.InstancedMesh>(null);

  const floorTexture = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy();
    return createTarmacTexture(maxAniso);
  }, [gl]);

  useEffect(() => {
    return () => {
      floorTexture.dispose();
    };
  }, [floorTexture]);

  // Precompute racing-line floor markers connecting gates smoothly
  const pathPoints = useMemo(() => {
    const waypoints = [
      new THREE.Vector3(0, 0.04, 2),
      ...CIRCUIT_GATES.map((g) => new THREE.Vector3(g.position[0], 0.04, g.position[2])),
    ];
    const curve = new THREE.CatmullRomCurve3(waypoints, true, 'catmullrom', 0.45);
    const count = 48;
    const items: { pos: THREE.Vector3; rotY: number }[] = [];
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      items.push({
        pos,
        rotY: Math.atan2(tangent.x, tangent.z),
      });
    }
    return items;
  }, []);

  // Precompute perimeter fence pylons around the 220x220 playable zone
  const perimeterTransforms = useMemo(() => {
    const coords: { x: number; z: number }[] = [];
    const minX = -108;
    const maxX = 108;
    const minZ = -163;
    const maxZ = 53;
    const step = 24;

    for (let x = minX; x <= maxX; x += step) {
      coords.push({ x, z: minZ });
      coords.push({ x, z: maxZ });
    }
    for (let z = minZ + step; z <= maxZ - step; z += step) {
      coords.push({ x: minX, z });
      coords.push({ x: maxX, z });
    }
    return coords;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (pathMarkersRef.current) {
      pathPoints.forEach((pt, idx) => {
        dummy.position.set(pt.pos.x, 0.04, pt.pos.z);
        dummy.rotation.set(0, pt.rotY, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pathMarkersRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      pathMarkersRef.current.instanceMatrix.needsUpdate = true;
      pathMarkersRef.current.computeBoundingSphere();
    }

    if (perimeterPylonsRef.current && perimeterCapsRef.current) {
      perimeterTransforms.forEach((pt, idx) => {
        const hScale = 0.9 + ((idx * 37) % 30) * 0.01;
        dummy.position.set(pt.x, 4.5 * hScale, pt.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, hScale, 1);
        dummy.updateMatrix();
        perimeterPylonsRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(pt.x, 9.0 * hScale + 0.25, pt.z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        perimeterCapsRef.current!.setMatrixAt(idx, dummy.matrix);
      });
      perimeterPylonsRef.current.instanceMatrix.needsUpdate = true;
      perimeterPylonsRef.current.computeBoundingSphere();
      perimeterCapsRef.current.instanceMatrix.needsUpdate = true;
      perimeterCapsRef.current.computeBoundingSphere();
    }
  }, [pathPoints, perimeterTransforms]);

  const activeGate = CIRCUIT_GATES[activeGateIndex] ?? CIRCUIT_GATES[0];

  return (
    <group>
      {/* Expanded 260x260 Ground Plane & Single Clean Floor Collider */}
      <RigidBody type="fixed" colliders={false} friction={0.85} restitution={0.2}>
        <mesh position={[0, 0, ARENA_CENTER_Z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[260, 260]} />
          <meshStandardMaterial
            color="#ffffff"
            map={floorTexture}
            roughness={0.85}
            metalness={0.15}
          />
        </mesh>
        <CuboidCollider args={[130, 0.5, 130]} position={[0, -0.5, ARENA_CENTER_Z]} />
      </RigidBody>

      {/* Subtle architectural floor grid offset cleanly above y=0 */}
      <gridHelper args={[220, 44, '#1d4ed8', '#1e293b']} position={[0, 0.025, ARENA_CENTER_Z]} />

      {/* Outer Arena Safety Boundary Colliders */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[1, 22, 120]} position={[114, 22, ARENA_CENTER_Z]} />
        <CuboidCollider args={[1, 22, 120]} position={[-114, 22, ARENA_CENTER_Z]} />
        <CuboidCollider args={[120, 22, 1]} position={[0, 22, 60]} />
        <CuboidCollider args={[120, 22, 1]} position={[0, 22, -170]} />
      </RigidBody>

      {/* Instanced Perimeter Beacon Pylons */}
      <instancedMesh
        ref={perimeterPylonsRef}
        args={[undefined, undefined, perimeterTransforms.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1.4, 9, 1.4]} />
        <meshStandardMaterial color="#1e293b" metalness={0.55} roughness={0.45} />
      </instancedMesh>
      <instancedMesh
        ref={perimeterCapsRef}
        args={[undefined, undefined, perimeterTransforms.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[1.6, 0.45, 1.6]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0284c7"
          emissiveIntensity={1.2}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Instanced Centerline Racing Path Chevrons */}
      <instancedMesh
        ref={pathMarkersRef}
        args={[undefined, undefined, pathPoints.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.35, 0.02, 1.6]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#0ea5e9"
          emissiveIntensity={0.85}
          roughness={0.3}
          polygonOffset
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </instancedMesh>

      {/* Spawn Launchpad Platform (grounded at y=0, flush at [0, 0, 5]) */}
      <group position={[0, 0, 5]}>
        <mesh position={[0, 0.025, 0]} receiveShadow>
          <cylinderGeometry args={[2.6, 2.9, 0.05, 8]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.85, 2.05, 32]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={1.4}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, 0.06, -0.8]}>
          <boxGeometry args={[0.3, 0.02, 1.4]} />
          <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* ZONA 01: Launchpad Hangar Gantry flanking start straight (clear flight lane) */}
      <group position={[0, 0, -6]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.7, 4.2, 0.7]} position={[-7.5, 4.2, 0]} />
          <CuboidCollider args={[0.7, 4.2, 0.7]} position={[7.5, 4.2, 0]} />
          <CuboidCollider args={[8.4, 0.6, 0.8]} position={[0, 8.6, 0]} />
        </RigidBody>
        {[-7.5, 7.5].map((xPos, i) => (
          <group key={i} position={[xPos, 0, 0]}>
            <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.9, 0.7, 1.9]} />
              <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.2} />
            </mesh>
            <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.1, 8.2, 1.1]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.75} />
            </mesh>
            <mesh position={[0, 4.4, 0.58]}>
              <boxGeometry args={[0.16, 6.4, 0.06]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0ea5e9" emissiveIntensity={1.2} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 8.6, 0]} castShadow>
          <boxGeometry args={[16.8, 1.0, 1.4]} />
          <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.8} />
        </mesh>
        <mesh position={[0, 8.05, 0]}>
          <boxGeometry args={[12.5, 0.12, 0.3]} />
          <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={1.3} />
        </mesh>
      </group>

      {/* ZONA 02: Núcleo de Datos — Server Monoliths flanking Gate 1 */}
      <group position={[36, 0, -56]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[2.2, 9, 2.2]} position={[0, 9, 0]} />
          <CuboidCollider args={[1.6, 6.5, 1.6]} position={[7, 6.5, 6]} />
        </RigidBody>
        {/* Main Data Tower */}
        <group position={[0, 0, 0]}>
          <mesh position={[0, 0.4, 0]} receiveShadow>
            <boxGeometry args={[5.2, 0.8, 5.2]} />
            <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.2} />
          </mesh>
          <mesh position={[0, 9.2, 0]} castShadow receiveShadow>
            <boxGeometry args={[4.2, 17.6, 4.2]} />
            <meshStandardMaterial color="#1e293b" roughness={0.38} metalness={0.75} />
          </mesh>
          {[3, 6, 9, 12, 15].map((yPos, idx) => (
            <mesh key={idx} position={[0, yPos, 2.13]}>
              <boxGeometry args={[3.1, 0.25, 0.08]} />
              <meshStandardMaterial color="#60a5fa" emissive="#3b82f6" emissiveIntensity={1.5} />
            </mesh>
          ))}
          <mesh position={[0, 19.6, 0]}>
            <cylinderGeometry args={[0.08, 0.14, 3.2, 10]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
        {/* Secondary Data Rack */}
        <group position={[7, 0, 6]}>
          <mesh position={[0, 6.5, 0]} castShadow receiveShadow>
            <boxGeometry args={[3.0, 13, 3.0]} />
            <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.7} />
          </mesh>
          <mesh position={[0, 6.5, 1.53]}>
            <boxGeometry args={[0.25, 10, 0.06]} />
            <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.3} />
          </mesh>
        </group>
      </group>

      {/* ZONA 03: Pórtico Industrial — Tall Steel Truss Arch & Crane Bridge at Gate 2 */}
      <group position={[18, 0, -104]} rotation={[0, 0.21, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[1.4, 9.5, 1.4]} position={[-11, 9.5, 0]} />
          <CuboidCollider args={[1.4, 9.5, 1.4]} position={[11, 9.5, 0]} />
          <CuboidCollider args={[12.5, 1.1, 1.6]} position={[0, 18.2, 0]} />
        </RigidBody>
        {[-11, 11].map((xPos, i) => (
          <group key={i} position={[xPos, 0, 0]}>
            <mesh position={[0, 0.5, 0]} receiveShadow>
              <boxGeometry args={[3.6, 1.0, 3.6]} />
              <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.2} />
            </mesh>
            <mesh position={[0, 9.5, 0]} castShadow receiveShadow>
              <boxGeometry args={[2.6, 18.0, 2.6]} />
              <meshStandardMaterial color="#1f2937" roughness={0.4} metalness={0.78} />
            </mesh>
            <mesh position={[0, 19.1, 0]}>
              <boxGeometry args={[2.9, 0.5, 2.9]} />
              <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.4} />
            </mesh>
          </group>
        ))}
        {/* Overhead Bridge Deck */}
        <mesh position={[0, 18.2, 0]} castShadow>
          <boxGeometry args={[25, 2.0, 3.0]} />
          <meshStandardMaterial color="#1f2937" roughness={0.35} metalness={0.82} />
        </mesh>
        <mesh position={[0, 17.1, 0]}>
          <boxGeometry args={[19, 0.2, 0.5]} />
          <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={1.3} />
        </mesh>
      </group>

      {/* ZONA 04: Corredor de Turbinas — Twin Cooling Towers flanking Gate 3 */}
      <group position={[-26, 0, -108]} rotation={[0, 1.35, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[3.0, 7.5]} position={[-9.5, 7.5, 0]} />
          <CylinderCollider args={[3.0, 7.5]} position={[9.5, 7.5, 0]} />
        </RigidBody>
        {[-9.5, 9.5].map((xPos, i) => (
          <group key={i} position={[xPos, 0, 0]}>
            <mesh position={[0, 0.6, 0]} receiveShadow>
              <cylinderGeometry args={[3.5, 3.8, 1.2, 18]} />
              <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.2} />
            </mesh>
            <mesh position={[0, 7.5, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[2.4, 3.1, 13.8, 18]} />
              <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.55} />
            </mesh>
            <mesh position={[0, 14.5, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[2.45, 0.22, 10, 24]} />
              <meshStandardMaterial color="#fbbf24" emissive="#f59e0b" emissiveIntensity={1.3} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ZONA 05: Mirador Geodésico — Geodesic Dome & Radar Mast near Gate 4 */}
      <group position={[-54, 0, -56]}>
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[5.5, 3.2]} position={[0, 3.2, 0]} />
          <CuboidCollider args={[0.9, 9, 0.9]} position={[-6, 9, -8]} />
        </RigidBody>
        {/* Geodesic Pavilion */}
        <mesh position={[0, 0.45, 0]} receiveShadow>
          <cylinderGeometry args={[6.4, 6.8, 0.9, 12]} />
          <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.25} />
        </mesh>
        <mesh position={[0, 2.2, 0]} castShadow receiveShadow>
          <icosahedronGeometry args={[5.2, 1]} />
          <meshStandardMaterial
            color="#312e81"
            roughness={0.28}
            metalness={0.72}
            wireframe={false}
          />
        </mesh>
        <mesh position={[0, 2.2, 0]}>
          <icosahedronGeometry args={[5.28, 1]} />
          <meshStandardMaterial
            color="#a78bfa"
            emissive="#8b5cf6"
            emissiveIntensity={0.8}
            wireframe
          />
        </mesh>
        {/* Radar Mast */}
        <group position={[-6, 0, -8]}>
          <mesh position={[0, 9, 0]} castShadow>
            <boxGeometry args={[1.4, 18, 1.4]} />
            <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh position={[0, 18.4, 0]}>
            <sphereGeometry args={[0.6, 12, 12]} />
            <meshStandardMaterial color="#a78bfa" emissive="#a78bfa" emissiveIntensity={1.6} />
          </mesh>
        </group>
      </group>

      {/* ZONA 06: Recta de Meta — Finish Gantry flanking Gate 5 */}
      <group position={[-22, 0, -2]} rotation={[0, -2.81, 0]}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.65, 4.5, 0.65]} position={[-6.5, 4.5, 0]} />
          <CuboidCollider args={[0.65, 4.5, 0.65]} position={[6.5, 4.5, 0]} />
        </RigidBody>
        {[-6.5, 6.5].map((xPos, i) => (
          <group key={i} position={[xPos, 0, 0]}>
            <mesh position={[0, 0.35, 0]} receiveShadow>
              <boxGeometry args={[1.8, 0.7, 1.8]} />
              <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.2} />
            </mesh>
            <mesh position={[0, 4.5, 0]} castShadow>
              <boxGeometry args={[1.0, 9.0, 1.0]} />
              <meshStandardMaterial color="#1e293b" roughness={0.35} metalness={0.8} />
            </mesh>
            <mesh position={[0, 8.8, 0]}>
              <boxGeometry args={[1.2, 0.45, 1.2]} />
              <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.5} />
            </mesh>
          </group>
        ))}
      </group>

      {/* Active Gate Focal Light Beacon (1 light total for performance budget) */}
      <pointLight
        position={[activeGate.position[0], activeGate.position[1] + 2.8, activeGate.position[2]]}
        color={activeGate.accentColor}
        distance={26}
        intensity={4.5}
      />

      {/* 6 Composite FPV Racing Gates */}
      {CIRCUIT_GATES.map((gate) => {
        const isActive = activeGateIndex === gate.index;
        const isCompleted = completedGates.includes(gate.index);
        const gateColor = isActive
          ? '#38bdf8'
          : isCompleted
          ? '#10b981'
          : '#475569';
        const emissiveIntensity = isActive ? 2.4 : isCompleted ? 1.1 : 0.45;
        const postHeight = Math.max(0.5, gate.position[1] - 2.35);

        return (
          <group
            key={gate.index}
            position={gate.position}
            rotation={[0, gate.rotationY, 0]}
          >
            {/* Primary Luminous Ring */}
            <mesh castShadow>
              <torusGeometry args={[2.6, 0.24, 16, 36]} />
              <meshStandardMaterial
                color={gateColor}
                emissive={gateColor}
                emissiveIntensity={emissiveIntensity}
                roughness={0.18}
                metalness={0.35}
              />
            </mesh>

            {/* Structural Carbon Outer Frame Brackets (4 corners) */}
            {[
              [2.65, 0],
              [-2.65, 0],
              [0, 2.65],
              [0, -2.65],
            ].map(([bx, by], bIdx) => (
              <mesh key={bIdx} position={[bx, by, 0]}>
                <boxGeometry args={[0.42, 0.42, 0.65]} />
                <meshStandardMaterial color="#0f172a" roughness={0.7} metalness={0.4} />
              </mesh>
            ))}

            {/* Grounded Support Legs anchoring gate flush to y=0 */}
            {[-1.95, 1.95].map((lx, lIdx) => (
              <group key={lIdx}>
                <mesh position={[lx, -gate.position[1] + postHeight / 2, 0]} castShadow>
                  <cylinderGeometry args={[0.14, 0.2, postHeight + 0.6, 10]} />
                  <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.75} />
                </mesh>
                <mesh position={[lx, -gate.position[1] + 0.12, 0]} receiveShadow>
                  <boxGeometry args={[0.75, 0.24, 0.75]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.85} metalness={0.2} />
                </mesh>
              </group>
            ))}

            {/* Active Target Vertical Wayfinder Beam */}
            {isActive && (
              <mesh position={[0, 14, 0]}>
                <cylinderGeometry args={[0.18, 0.55, 22, 12, 1, true]} />
                <meshBasicMaterial
                  color="#38bdf8"
                  transparent
                  opacity={0.18}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {/* Gate Inner Sensor Trigger */}
            <RigidBody
              type="fixed"
              colliders={false}
              sensor
              onIntersectionEnter={({ other }) => {
                if (other.rigidBodyObject?.name === 'drone') {
                  onGatePassed(gate.index);
                }
              }}
            >
              <CuboidCollider args={[2.4, 2.4, 0.75]} />
            </RigidBody>
          </group>
        );
      })}
    </group>
  );
}
