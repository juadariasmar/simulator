import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CuboidCollider, RigidBody, RapierRigidBody, useBeforePhysicsStep } from '@react-three/rapier';
import * as THREE from 'three';
import { FlightInputs } from '../input/useFlightController';
import {
  PHYSICS_CONSTANTS,
  RatesConfig,
  calculateBetaflightRate,
  computeAerodynamicDragForce,
  computeAngleModeWorldRates,
  computeGroundEffectMultiplier,
  stepMotorLag,
} from '../physics/dronePhysics';
import { DroneAttitude, computeDroneAttitude } from '../physics/droneTelemetry';

interface DroneProps {
  inputsRef: React.MutableRefObject<FlightInputs>;
  ratesRef: React.MutableRefObject<RatesConfig>;
  onPositionUpdate: (
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    speed: number,
    attitude: DroneAttitude,
    angularSpeedRad: number
  ) => void;
  resetCount: number;
  isPaused: boolean;
}

// Pre-allocated scratch math helpers to avoid per-frame GC allocations
const _posVec = new THREE.Vector3();
const _velVec = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _invQuat = new THREE.Quaternion();
const _targetLocalAngVel = new THREE.Vector3();
const _targetWorldAngVel = new THREE.Vector3();
const _currentLocalAngVel = new THREE.Vector3();
const _localTorque = new THREE.Vector3();
const _worldTorque = new THREE.Vector3();
const _localUp = new THREE.Vector3(0, 1, 0);
const _worldUp = new THREE.Vector3();
const _camOffset = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _lookDir = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _chasePos = new THREE.Vector3();

const DRONE_START_POS: [number, number, number] = [0, 1.5, 5];

function finiteOrZero(n: number): number {
  return Number.isFinite(n) ? n : 0;
}

export function Drone({
  inputsRef,
  ratesRef,
  onPositionUpdate,
  resetCount,
  isPaused,
}: DroneProps) {
  const rbRef = useRef<RapierRigidBody>(null);
  const droneMeshRef = useRef<THREE.Group>(null);
  const prop1Ref = useRef<THREE.Mesh>(null);
  const prop2Ref = useRef<THREE.Mesh>(null);
  const prop3Ref = useRef<THREE.Mesh>(null);
  const prop4Ref = useRef<THREE.Mesh>(null);

  const effectiveThrottleRef = useRef<number>(0);
  const smoothedLookAtRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 1.5, 5));
  const chaseHeadingRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, -1));
  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;

  // Deterministic reset triggered whenever resetCount increments
  useEffect(() => {
    if (resetCount > 0 && rbRef.current) {
      rbRef.current.setTranslation({ x: 0, y: 1.5, z: 5 }, true);
      rbRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rbRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
      rbRef.current.setRotation({ x: 0, y: 0, z: 0, w: 1 }, true);
      rbRef.current.resetForces(true);
      rbRef.current.resetTorques(true);
      effectiveThrottleRef.current = 0;
      smoothedLookAtRef.current.set(0, 1.5, 5);
      chaseHeadingRef.current.set(0, 0, -1);
    }
  }, [resetCount]);

  // Fixed-timestep (120Hz) physics step hook: runs once per Rapier substep so forces/torques never overshoot
  useBeforePhysicsStep((world) => {
    const rb = rbRef.current;
    if (!rb || isPausedRef.current) return;

    const dt = Math.min(Math.max(world.timestep || 1 / 120, 1 / 240), 1 / 30);
    const inputs = inputsRef.current;
    const rates = ratesRef.current;

    const translation = rb.translation();
    const linvel = rb.linvel();
    const angvel = rb.angvel();
    const rot = rb.rotation();

    _quat.set(rot.x, rot.y, rot.z, rot.w);

    const targetThrottle = inputs.armed ? inputs.throttle : 0;
    effectiveThrottleRef.current = stepMotorLag(
      effectiveThrottleRef.current,
      targetThrottle,
      dt
    );
    const effectiveThrottle = effectiveThrottleRef.current;

    const mass = rb.mass();
    const drag = computeAerodynamicDragForce(linvel.x, linvel.y, linvel.z, mass);

    rb.resetForces(true);
    rb.resetTorques(true);

    if (inputs.armed) {
      _invQuat.copy(_quat).invert();
      _currentLocalAngVel.set(angvel.x, angvel.y, angvel.z).applyQuaternion(_invQuat);

      if (rates.flightMode === 'ACRO') {
        const targetRollRate = calculateBetaflightRate(
          inputs.roll,
          rates.rcRate,
          rates.superRate,
          rates.expo
        );
        const targetPitchRate = calculateBetaflightRate(
          -inputs.pitch,
          rates.rcRate,
          rates.superRate,
          rates.expo
        );
        const targetYawRate = calculateBetaflightRate(
          inputs.yaw,
          rates.rcRate,
          rates.superRate,
          rates.expo
        );
        _targetLocalAngVel.set(targetPitchRate, targetYawRate, targetRollRate);
      } else {
        const worldRates = computeAngleModeWorldRates(
          _quat,
          inputs.roll,
          inputs.pitch,
          inputs.yaw
        );
        _targetWorldAngVel.set(worldRates.x, worldRates.y, worldRates.z);
        _targetLocalAngVel.copy(_targetWorldAngVel).applyQuaternion(_invQuat);
      }

      const inertia = rb.principalInertia();
      const pidGain = 28;
      _localTorque.set(
        inertia.x * pidGain * (_targetLocalAngVel.x - _currentLocalAngVel.x),
        inertia.y * pidGain * (_targetLocalAngVel.y - _currentLocalAngVel.y),
        inertia.z * pidGain * (_targetLocalAngVel.z - _currentLocalAngVel.z)
      );
      _worldTorque.copy(_localTorque).applyQuaternion(_quat);
      rb.addTorque(
        {
          x: finiteOrZero(_worldTorque.x),
          y: finiteOrZero(_worldTorque.y),
          z: finiteOrZero(_worldTorque.z),
        },
        true
      );

      const groundBoost = computeGroundEffectMultiplier(translation.y);
      const thrustAccel =
        effectiveThrottle * PHYSICS_CONSTANTS.maxThrustAccel * groundBoost;
      _worldUp.copy(_localUp).applyQuaternion(_quat);

      rb.addForce(
        {
          x: finiteOrZero(_worldUp.x * mass * thrustAccel + drag.x),
          y: finiteOrZero(_worldUp.y * mass * thrustAccel + drag.y),
          z: finiteOrZero(_worldUp.z * mass * thrustAccel + drag.z),
        },
        true
      );
    } else {
      rb.addForce(
        {
          x: finiteOrZero(drag.x),
          y: finiteOrZero(drag.y),
          z: finiteOrZero(drag.z),
        },
        true
      );
    }
  });

  // Visual render loop: propeller spin, speed telemetry, and smooth camera tracking
  useFrame((state, delta) => {
    if (!rbRef.current) return;
    const rb = rbRef.current;
    const inputs = inputsRef.current;
    const rates = ratesRef.current;

    const translation = rb.translation();
    const linvel = rb.linvel();
    const angvel = rb.angvel();
    const rot = rb.rotation();

    _posVec.set(translation.x, translation.y, translation.z);
    _velVec.set(linvel.x, linvel.y, linvel.z);
    const speedKmH = _velVec.length() * 3.6;
    _quat.set(rot.x, rot.y, rot.z, rot.w);

    const attitude = computeDroneAttitude(_quat);
    const angularSpeedRad = Math.hypot(angvel.x, angvel.y, angvel.z);

    onPositionUpdate(_posVec, _velVec, speedKmH, attitude, angularSpeedRad);

    const dt = Math.min(delta, 0.05);

    if (!isPaused) {
      const effectiveThrottle = effectiveThrottleRef.current;
      const propSpeed = inputs.armed
        ? (0.18 + effectiveThrottle * 0.82) * 55
        : effectiveThrottle * 35;
      if (prop1Ref.current) prop1Ref.current.rotation.y += propSpeed * dt;
      if (prop2Ref.current) prop2Ref.current.rotation.y -= propSpeed * dt;
      if (prop3Ref.current) prop3Ref.current.rotation.y += propSpeed * dt;
      if (prop4Ref.current) prop4Ref.current.rotation.y -= propSpeed * dt;
    }

    if (inputs.cameraMode === 'fpv') {
      const tiltRad = (rates.cameraTilt * Math.PI) / 180;
      _camOffset.set(0, 0.15, 0.1).applyQuaternion(_quat);
      _camPos.copy(_posVec).add(_camOffset);

      state.camera.position.copy(_camPos);
      state.camera.up.copy(_localUp).applyQuaternion(_quat);

      _lookDir.set(0, Math.sin(tiltRad), -Math.cos(tiltRad)).applyQuaternion(_quat);
      _lookTarget.copy(_camPos).addScaledVector(_lookDir, 10);
      state.camera.lookAt(_lookTarget);
      smoothedLookAtRef.current.copy(_posVec);
    } else {
      state.camera.up.set(0, 1, 0);
      _lookDir.set(0, 0, -1).applyQuaternion(_quat);
      const hLen = Math.hypot(_lookDir.x, _lookDir.z);
      if (hLen > 0.05) {
        chaseHeadingRef.current.set(_lookDir.x / hLen, 0, _lookDir.z / hLen);
      }

      _chasePos.copy(_posVec).addScaledVector(chaseHeadingRef.current, -3.2);
      _chasePos.y = Math.max(0.4, _posVec.y + 1.15);

      const posAlpha = 1 - Math.exp(-12 * dt);
      const lookAlpha = 1 - Math.exp(-24 * dt);

      state.camera.position.lerp(_chasePos, posAlpha);
      smoothedLookAtRef.current.lerp(_posVec, lookAlpha);
      state.camera.lookAt(smoothedLookAtRef.current);
    }
  });

  return (
    <RigidBody
      ref={rbRef}
      name="drone"
      position={DRONE_START_POS}
      linearDamping={0.05}
      angularDamping={0.15}
      restitution={0.35}
      friction={0.6}
      ccd
      colliders={false}
    >
      <CuboidCollider args={[0.16, 0.04, 0.16]} position={[0, 0.025, 0]} mass={0.65} />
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
        <group position={[0.12, 0.04, 0.12]}>
          <mesh>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 16]} />
            <meshStandardMaterial color="#374151" metalness={0.8} />
          </mesh>
          <mesh ref={prop1Ref} position={[0, 0.04, 0]}>
            <boxGeometry args={[0.18, 0.005, 0.02]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
        </group>

        <group position={[-0.12, 0.04, 0.12]}>
          <mesh>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 16]} />
            <meshStandardMaterial color="#374151" metalness={0.8} />
          </mesh>
          <mesh ref={prop2Ref} position={[0, 0.04, 0]}>
            <boxGeometry args={[0.18, 0.005, 0.02]} />
            <meshStandardMaterial color="#ef4444" />
          </mesh>
        </group>

        <group position={[-0.12, 0.04, -0.12]}>
          <mesh>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 16]} />
            <meshStandardMaterial color="#374151" metalness={0.8} />
          </mesh>
          <mesh ref={prop3Ref} position={[0, 0.04, 0]}>
            <boxGeometry args={[0.18, 0.005, 0.02]} />
            <meshStandardMaterial color="#3b82f6" />
          </mesh>
        </group>

        <group position={[0.12, 0.04, -0.12]}>
          <mesh>
            <cylinderGeometry args={[0.03, 0.03, 0.06, 16]} />
            <meshStandardMaterial color="#374151" metalness={0.8} />
          </mesh>
          <mesh ref={prop4Ref} position={[0, 0.04, 0]}>
            <boxGeometry args={[0.18, 0.005, 0.02]} />
            <meshStandardMaterial color="#3b82f6" />
          </mesh>
        </group>
      </group>
    </RigidBody>
  );
}
