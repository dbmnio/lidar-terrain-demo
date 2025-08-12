import { useEffect, useRef } from 'react';
import * as THREE from 'three';
// @ts-ignore - OrbitControls types may be missing
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { WorldMapManager } from '../utils/WorldMapManager';
import { VehicleController } from '../simulation/VehicleController';

interface ThirdPersonViewProps {
  worldMap: WorldMapManager;
  vehicle: VehicleController;
}

export function ThirdPersonView({ worldMap, vehicle }: ThirdPersonViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    pointCloudMesh: THREE.Points;
    trajectoryLine?: THREE.Line;
    vehicleMesh: THREE.Mesh;
  }>();

  useEffect(() => {
    if (!mountRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);
    scene.fog = new THREE.Fog(0x0a0a0a, 50, 200);

    // Camera setup - elevated view
    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      500
    );
    camera.position.set(50, 50, 50);
    camera.lookAt(0, 0, 0);

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    mountRef.current.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 10;
    controls.maxDistance = 200;
    controls.maxPolarAngle = Math.PI / 2 - 0.1; // Prevent going below ground

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.5);
    directionalLight.position.set(50, 100, 50);
    scene.add(directionalLight);

    // Add grid for reference
    const gridHelper = new THREE.GridHelper(200, 20, 0x444444, 0x222222);
    scene.add(gridHelper);

    // Add axes helper
    const axesHelper = new THREE.AxesHelper(10);
    scene.add(axesHelper);

    // Create accumulated point cloud mesh
    const pointCloudGeometry = new THREE.BufferGeometry();
    const pointCloudMaterial = new THREE.PointsMaterial({
      size: 0.15,
      vertexColors: true,
      opacity: 0.9,
      transparent: true,
      sizeAttenuation: true
    });
    const pointCloudMesh = new THREE.Points(pointCloudGeometry, pointCloudMaterial);
    scene.add(pointCloudMesh);

    // Create vehicle mesh
    const vehicleGeometry = new THREE.ConeGeometry(1, 3, 4);
    const vehicleMesh = new THREE.Mesh(
      vehicleGeometry,
      new THREE.MeshBasicMaterial({ 
        color: 0x00ff00
      })
    );
    vehicleMesh.rotation.z = Math.PI / 2; // Point forward
    scene.add(vehicleMesh);

    // Store references
    sceneRef.current = { scene, camera, renderer, controls, pointCloudMesh, vehicleMesh };

    // Animation loop
    let frameCount = 0;
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();

      // Update accumulated point cloud every few frames for performance
      if (frameCount % 5 === 0 && sceneRef.current) {
        const allData = worldMap.getAllPoints();
        
        if (allData.points.length > 0) {
          const positions = new Float32Array(allData.points.length * 3);
          const colors = new Float32Array(allData.colors.length);
          
          allData.points.forEach((point, i) => {
            positions[i * 3] = point.x;
            positions[i * 3 + 1] = point.y;
            positions[i * 3 + 2] = point.z;
          });
          
          allData.colors.forEach((color, i) => {
            colors[i] = color;
          });
          
          sceneRef.current.pointCloudMesh.geometry.setAttribute(
            'position', 
            new THREE.BufferAttribute(positions, 3)
          );
          sceneRef.current.pointCloudMesh.geometry.setAttribute(
            'color', 
            new THREE.BufferAttribute(colors, 3)
          );
          sceneRef.current.pointCloudMesh.geometry.computeBoundingSphere();
        }

        // Update trajectory line
        const trajectory = worldMap.getTrajectory();
        if (trajectory.length > 1) {
          // Remove old trajectory line if exists
          if (sceneRef.current.trajectoryLine) {
            scene.remove(sceneRef.current.trajectoryLine);
            sceneRef.current.trajectoryLine.geometry.dispose();
          }

          // Create new trajectory line
          const lineGeometry = new THREE.BufferGeometry().setFromPoints(trajectory);
          const lineMaterial = new THREE.LineBasicMaterial({ 
            color: 0x00ffff,
            linewidth: 2,
            opacity: 0.7,
            transparent: true
          });
          const trajectoryLine = new THREE.Line(lineGeometry, lineMaterial);
          scene.add(trajectoryLine);
          sceneRef.current.trajectoryLine = trajectoryLine;
        }
      }

      // Update vehicle position every frame
      if (vehicle && sceneRef.current?.vehicleMesh) {
        sceneRef.current.vehicleMesh.position.copy(vehicle.position);
        sceneRef.current.vehicleMesh.rotation.y = -vehicle.heading * Math.PI / 180 + Math.PI / 2;
      }

      frameCount++;
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      if (!mountRef.current || !sceneRef.current) return;
      const { camera, renderer } = sceneRef.current;
      camera.aspect = mountRef.current.clientWidth / mountRef.current.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [worldMap, vehicle]);

  return (
    <div 
      ref={mountRef} 
      style={{ 
        width: '100%', 
        height: '100%',
        position: 'relative'
      }}
    >
      <div style={{
        position: 'absolute',
        top: '10px',
        left: '10px',
        background: 'rgba(0, 100, 200, 0.1)',
        border: '1px solid #0066cc',
        color: '#66ccff',
        padding: '10px',
        borderRadius: '5px',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        Accumulated World Map<br/>
        <span style={{ fontSize: '12px', opacity: 0.8 }}>
          Total Points: {worldMap.getPointCount().toLocaleString()} | 
          Trajectory: {worldMap.getTrajectory().length} pts
        </span>
      </div>
    </div>
  );
}