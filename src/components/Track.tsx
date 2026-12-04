import React, { useRef } from 'react';
import * as THREE from 'three';
import { RigidBody, CuboidCollider } from '@react-three/rapier';

interface TrackProps {
  onGatePassed: (gateIndex: number) => void;
  activeGateIndex: number;
}

export const GATE_POSITIONS: [number, number, number][] = [
  [0, 2, -10],     // Gate 0: About
  [8, 3, -22],     // Gate 1: Stack
  [0, 5, -35],     // Gate 2: Projects
  [-8, 3, -22],    // Gate 3: Experience
  [-12, 2, -8],    // Gate 4: Certifications
  [0, 3, 2],       // Gate 5: Contact
];

export function Track({ onGatePassed, activeGateIndex }: TrackProps) {
  const gateRefs = useRef<(THREE.Group | null)[]>([]);

  return (
    <group>
      {/* Ground floor */}
      <RigidBody type="fixed" friction={0.8} restitution={0.2}>
        <mesh position={[0, 0, -15]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[100, 100]} />
          <meshStandardMaterial color="#111827" roughness={0.8} metalness={0.2} />
        </mesh>
        <CuboidCollider args={[50, 0.5, 50]} position={[0, -0.5, -15]} />
      </RigidBody>

      {/* Grid helper lines on floor */}
      <gridHelper args={[100, 40, '#3b82f6', '#1f2937']} position={[0, 0.01, -15]} />

      {/* Industrial Arena Walls & Pillars */}
      <group>
        {/* Central columns */}
        <mesh position={[12, 5, -20]} castShadow receiveShadow>
          <boxGeometry args={[2, 10, 2]} />
          <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.2} />
        </mesh>
        <RigidBody type="fixed">
          <CuboidCollider args={[1, 5, 1]} position={[12, 5, -20]} />
        </RigidBody>

        <mesh position={[-12, 5, -20]} castShadow receiveShadow>
          <boxGeometry args={[2, 10, 2]} />
          <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.2} />
        </mesh>
        <RigidBody type="fixed">
          <CuboidCollider args={[1, 5, 1]} position={[-12, 5, -20]} />
        </RigidBody>

        <mesh position={[0, 6, -38]} castShadow receiveShadow>
          <boxGeometry args={[25, 12, 2]} />
          <meshStandardMaterial color="#1f2937" metalness={0.8} roughness={0.2} />
        </mesh>
        <RigidBody type="fixed">
          <CuboidCollider args={[12.5, 6, 1]} position={[0, 6, -38]} />
        </RigidBody>
      </group>

      {/* FPV Gates (Portals / Checkpoints) */}
      {GATE_POSITIONS.map((pos, index) => {
        const isActive = activeGateIndex === index;
        const gateColor = isActive ? '#3b82f6' : '#10b981';

        return (
          <group key={index} position={pos} ref={el => { gateRefs.current[index] = el; }}>
            {/* Gate Ring Mesh */}
            <mesh castShadow receiveShadow>
              <torusGeometry args={[2.2, 0.25, 16, 32]} />
              <meshStandardMaterial 
                color={gateColor} 
                emissive={gateColor} 
                emissiveIntensity={isActive ? 2.5 : 0.8} 
                roughness={0.1} 
              />
            </mesh>

            {/* Gate Inner Sensor Box / Trigger */}
            <RigidBody 
              type="fixed" 
              sensor 
              onIntersectionEnter={({ other }) => {
                // Check if drone passed through
                if (other.rigidBodyObject?.name === 'drone') {
                  onGatePassed(index);
                }
              }}
            >
              <CuboidCollider args={[2, 2, 0.5]} />
            </RigidBody>

            {/* Gate Number floating indicator */}
            <pointLight color={gateColor} distance={6} intensity={2} />
          </group>
        );
      })}
    </group>
  );
}
