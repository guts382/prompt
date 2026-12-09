import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLOBE_HUBS } from '../../data/chennaiSeed';

function latLngToVec3(lat: number, lng: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  return new THREE.Vector3(
    -(radius * Math.sin(phi) * Math.cos(theta)),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta)
  );
}

const HumanChainGlobeMesh: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);

  const hubPoints = useMemo(
    () =>
      GLOBE_HUBS.map((hub) => ({
        ...hub,
        position: latLngToVec3(hub.lat, hub.lng, 1.56)
      })),
    []
  );

  const lineMaterial = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.78 }),
    []
  );

  const arcs = useMemo(() => {
    const chennai = hubPoints[0];
    if (!chennai) return [];
    return hubPoints.slice(1).map((hub) => {
      const mid = chennai.position.clone().add(hub.position).multiplyScalar(0.5).normalize().multiplyScalar(2.05);
      const curve = new THREE.QuadraticBezierCurve3(hub.position, mid, chennai.position);
      const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
      const lineObj = new THREE.Line(geometry, lineMaterial);
      return { id: hub.id, lineObj };
    });
  }, [hubPoints, lineMaterial]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.22;
    }
  });

  return (
    <group ref={groupRef} rotation={[0.25, -2.6, 0]}>
      <mesh>
        <sphereGeometry args={[1.52, 28, 28]} />
        <meshStandardMaterial color="#0b1b36" roughness={0.75} metalness={0.2} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.54, 24, 24]} />
        <meshBasicMaterial color="#22d3ee" wireframe transparent opacity={0.18} />
      </mesh>

      {hubPoints.map((hub) => {
        const color =
          hub.kind === 'disaster' ? '#f43f5e' : hub.kind === 'supplier' ? '#10b981' : '#22d3ee';
        return (
          <mesh key={hub.id} position={hub.position}>
            <sphereGeometry args={[hub.kind === 'disaster' ? 0.06 : 0.045, 12, 12]} />
            <meshBasicMaterial color={color} />
          </mesh>
        );
      })}

      {arcs.map((arc) => (
        <primitive key={arc.id} object={arc.lineObj} />
      ))}
    </group>
  );
};

const Globe3D: React.FC = () => {
  return (
    <div className="h-[320px] w-full" aria-label="Interactive 3D Human Chain Globe">
      <Canvas camera={{ position: [0, 0, 4.1], fov: 44 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.85} />
        <directionalLight position={[4, 3, 5]} intensity={1.3} color="#38bdf8" />
        <HumanChainGlobeMesh />
      </Canvas>
    </div>
  );
};

export default Globe3D;
