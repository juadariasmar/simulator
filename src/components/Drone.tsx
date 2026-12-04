import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RigidBody, RapierRigidBody } from '@react-three/rapier';
import * as THREE from 'three';
import { FlightInputs } from '../input/useFlightController';
import { RatesConfig, calculateBetaflightRate } from '../physics/dronePhysics';

interface DroneProps {
  inputsRef: React.MutableRefObject<FlightInputs>;
  rates: RatesConfig;
  onPositionUpdate: (pos: THREE.Vector3, vel: THREE.Vector3, speed: number) => void;
  resetTrigger: boolean;
}

export function Drone({ inputsRef, rates, onPositionUpdate, resetTrigger }: DroneProps) {
  const rbRef = useRef<RapierRigidBody>(null);
  const droneMeshRef = useRef<THREE.Group>(null);
  const prop1Ref = useRef<THREE.Mesh>(null);
  const prop2Ref = useRef<THREE.Mesh>(null);
  const prop3Ref = useRef<THREE.Mesh>(null);
  const prop4Ref = useRef<THREE.Mesh>(null);

  const currentRotation = useRef(new THREE.Quaternion());

  // Reset position when requested
  React.useEffect(() => {
    if (resetTrigger && rbRef.current) {
      rbRef.current.setTranslation({ x: 0, y: 1.5, z: 5 }, true);
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rbRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
      rbRef.current.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
    }
  }, [resetTrigger]);

  useFrame((state, delta) => {
    if (!rbRef.current) return;
    const rb = rbRef.current;
    const inputs = inputsRef.current;

    const translation = rb.translation();
    const linvel = rb.linvel();
    const rot = rb.rotation();

    const posVec = new THREE.Vector3(translation.x, translation.y, translation.z);
    const velVec = new THREE.Vector3(linvel.x, linvel.y, linvel.z);
    const speedKmH = velVec.length() * 3.6;

    onPositionUpdate(posVec, velVec, speedKmH);

    currentRotation.current.set(rot.x, rot.y, rot.z, rot.w);

    // Spin propellers if armed
    const propSpeed = inputs.armed ? (0.2 + inputs.throttle * 0.8) * 50 : 0;
    if (prop1Ref.current) prop1Ref.current.rotation.y += propSpeed * delta;
    if (prop2Ref.current) prop2Ref.current.rotation.y -= propSpeed * delta;
    if (prop3Ref.current) prop3Ref.current.rotation.y += propSpeed * delta;
    if (prop4Ref.current) prop4Ref.current.rotation.y -= propSpeed * delta;

    if (!inputs.armed) {
      return;
    }

    // Physics calculations
    const dt = Math.min(delta, 0.1);

    // 1. Angular rates calculation based on flight mode
    let targetRollRate = 0;
    let targetPitchRate = 0;
    let targetYawRate = 0;

    if (rates.flightMode === 'ACRO') {
      targetRollRate = calculateBetaflightRate(inputs.roll, rates.rcRate, rates.superRate, rates.expo);
      targetPitchRate = calculateBetaflightRate(-inputs.pitch, rates.rcRate, rates.superRate, rates.expo);
      targetYawRate = calculateBetaflightRate(inputs.yaw, rates.rcRate, rates.superRate, rates.expo);
    } else {
      const maxAngle = 35 * Math.PI / 180;
      const targetRollAngle = inputs.roll * maxAngle;
      const targetPitchAngle = -inputs.pitch * maxAngle;

      const euler = new THREE.Euler().setFromQuaternion(currentRotation.current, 'YXZ');
      const rollError = targetRollAngle - euler.z;
      const pitchError = targetPitchAngle - euler.x;

      targetRollRate = rollError * 8.0;
      targetPitchRate = pitchError * 8.0;
      targetYawRate = inputs.yaw * 3.0;
    }

    const localAngVel = new THREE.Vector3(targetPitchRate, targetYawRate, targetRollRate);
    localAngVel.applyQuaternion(currentRotation.current);
    rb.setAngvel({ x: localAngVel.x, y: localAngVel.y, z: localAngVel.z }, true);

    // 2. Thrust vectoring
    const maxThrust = 26.0;
    const thrustMagnitude = inputs.throttle * maxThrust;
    
    const localUp = new THREE.Vector3(0, 1, 0);
    const worldUp = localUp.clone().applyQuaternion(currentRotation.current);

    const currentLinvel = rb.linvel();
    const newVelX = currentLinvel.x + worldUp.x * thrustMagnitude * dt;
    const newVelY = currentLinvel.y + (worldUp.y * thrustMagnitude - 9.81) * dt;
    const newVelZ = currentLinvel.z + worldUp.z * thrustMagnitude * dt;

    const dragCoeff = 0.02;
    const finalVelX = newVelX * (1 - dragCoeff);
    const finalVelY = newVelY * (1 - dragCoeff * 0.5);
    const finalVelZ = newVelZ * (1 - dragCoeff);

    rb.setLinvel({ x: finalVelX, y: finalVelY, z: finalVelZ }, true);

    // Camera follow logic
    if (inputs.cameraMode === 'fpv') {
      const tiltRad = (rates.cameraTilt * Math.PI) / 180;
      const camOffset = new THREE.Vector3(0, 0.15, 0.1).applyQuaternion(currentRotation.current);
      const camPos = posVec.clone().add(camOffset);
      
      state.camera.position.copy(camPos);
      
      const lookDir = new THREE.Vector3(0, Math.sin(tiltRad), -1).applyQuaternion(currentRotation.current);
      const lookAtTarget = camPos.clone().add(lookDir.multiplyScalar(10));
      state.camera.lookAt(lookAtTarget);
    } else {
      const chaseOffset = new THREE.Vector3(0, 1.2, 3.5).applyQuaternion(currentRotation.current);
      const chasePos = posVec.clone().sub(chaseOffset);
      state.camera.position.lerp(chasePos, 0.2);
      state.camera.lookAt(posVec);
    }
  });

  return (
    <RigidBody
      ref={rbRef}
      name="drone"
      position={[0, 1.5, 5]}
      linearDamping={0.5}
      angularDamping={0.8}
      mass={0.65}
      colliders="cuboid"
    >
      <group ref={droneMeshRef} scale={[0.8, 0.8, 0.8]}>
        {/* Carbon fiber frame X shape */}
        <mesh castShadow>
          <boxGeometry args={[0.22, 0.03, 0.22]} />
          <meshStandardMaterial color="#1f2937" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Flight Controller stack in center */}
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.08, 0.04, 0.08]} />
          <meshStandardMaterial color="#3b82f6" emissive="#1d4ed8" emissiveIntensity={0.5} />
        </mesh>

        {/* FPV Camera lens */}
        <mesh position={[0, 0.05, 0.12]} rotation={[Math.PI / 6, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 0.04, 16]} />
          <meshStandardMaterial color="#000000" metalness={0.9} roughness={0.1} />
        </mesh>

        {/* Motors & Propellers (4 corners) */}
        {/* Motor 1: Front-Right */}
        <group position={[0.12, 0.04, 0.12]}>
          <mesh><cylinderGeometry args={[0.03, 0.03, 0.06, 16]} /><meshStandardMaterial color="#374151" metalness={0.8} /></mesh>
          <mesh ref={prop1Ref} position={[0, 0.04, 0]}><boxGeometry args={[0.18, 0.005, 0.02]} /><meshStandardMaterial color="#ef4444" /></mesh>
        </group>

        {/* Motor 2: Front-Left */}
        <group position={[-0.12, 0.04, 0.12]}>
          <mesh><cylinderGeometry args={[0.03, 0.03, 0.06, 16]} /><meshStandardMaterial color="#374151" metalness={0.8} /></mesh>
          <mesh ref={prop2Ref} position={[0, 0.04, 0]}><boxGeometry args={[0.18, 0.005, 0.02]} /><meshStandardMaterial color="#ef4444" /></mesh>
        </group>

        {/* Motor 3: Back-Left */}
        <group position={[-0.12, 0.04, -0.12]}>
          <mesh><cylinderGeometry args={[0.03, 0.03, 0.06, 16]} /><meshStandardMaterial color="#374151" metalness={0.8} /></mesh>
          <mesh ref={prop3Ref} position={[0, 0.04, 0]}><boxGeometry args={[0.18, 0.005, 0.02]} /><meshStandardMaterial color="#3b82f6" /></mesh>
        </group>

        {/* Motor 4: Back-Right */}
        <group position={[0.12, 0.04, -0.12]}>
          <mesh><cylinderGeometry args={[0.03, 0.03, 0.06, 16]} /><meshStandardMaterial color="#374151" metalness={0.8} /></mesh>
          <mesh ref={prop4Ref} position={[0, 0.04, 0]}><boxGeometry args={[0.18, 0.005, 0.02]} /><meshStandardMaterial color="#3b82f6" /></mesh>
        </group>
      </group>
    </RigidBody>
  );
}
