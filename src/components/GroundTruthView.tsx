import { useEffect, useRef } from 'react';
import * as THREE from 'three';
// @ts-ignore - OrbitControls types may be missing
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TerrainGenerator } from '../simulation/TerrainGenerator';
import { VehicleController } from '../simulation/VehicleController';
import { PointCloud } from '../simulation/LiDARSimulator';

interface GroundTruthViewProps {
  terrain: TerrainGenerator;
  vehicle?: VehicleController;
  currentPointCloud?: PointCloud;
}

export function GroundTruthView({ terrain, vehicle, currentPointCloud }: GroundTruthViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    vehicleMesh?: THREE.Mesh;
    pointCloudMesh?: THREE.Points;
  }>();

  useEffect(() => {
    if (!mountRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB); // Sky blue
    scene.fog = new THREE.Fog(0x87CEEB, 100, 500);

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(50, 50, 50);
    camera.lookAt(0, 0, 0);

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mountRef.current.appendChild(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 10;
    controls.maxDistance = 200;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 100, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    directionalLight.shadow.camera.near = 0.1;
    directionalLight.shadow.camera.far = 200;
    scene.add(directionalLight);

    // Add terrain
    scene.add(terrain.mesh);

    // Add grid helper for reference
    const gridHelper = new THREE.GridHelper(200, 20, 0x444444, 0x888888);
    gridHelper.position.y = -10;
    scene.add(gridHelper);

    // Add vehicle mesh if vehicle exists
    let vehicleMesh: THREE.Mesh | undefined;
    if (vehicle) {
      const vehicleGeometry = new THREE.BoxGeometry(2, 1, 4);
      vehicleMesh = new THREE.Mesh(
        vehicleGeometry,
        new THREE.MeshStandardMaterial({ 
          color: 0x00ff00,
          emissive: 0x00ff00,
          emissiveIntensity: 0.2
        })
      );
      vehicleMesh.castShadow = true;
      scene.add(vehicleMesh);
    }

    // Add point cloud visualization
    const pointCloudGeometry = new THREE.BufferGeometry();
    const pointCloudMaterial = new THREE.PointsMaterial({
      size: 0.2,
      vertexColors: true,
      opacity: 0.8,
      transparent: true
    });
    const pointCloudMesh = new THREE.Points(pointCloudGeometry, pointCloudMaterial);
    scene.add(pointCloudMesh);

    // Store references
    sceneRef.current = { scene, camera, renderer, controls, vehicleMesh, pointCloudMesh };

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      controls.update();

      // Update vehicle position
      if (vehicle && sceneRef.current?.vehicleMesh) {
        sceneRef.current.vehicleMesh.position.copy(vehicle.position);
        sceneRef.current.vehicleMesh.rotation.y = vehicle.heading * Math.PI / 180;
      }

      // Update point cloud
      if (currentPointCloud && sceneRef.current?.pointCloudMesh) {
        const positions = new Float32Array(currentPointCloud.points.length * 3);
        const colors = new Float32Array(currentPointCloud.colors.length);
        
        currentPointCloud.points.forEach((point, i) => {
          positions[i * 3] = point.x;
          positions[i * 3 + 1] = point.y;
          positions[i * 3 + 2] = point.z;
        });
        
        currentPointCloud.colors.forEach((color, i) => {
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
  }, [terrain, vehicle, currentPointCloud]);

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
        background: 'rgba(0, 0, 0, 0.7)',
        color: 'white',
        padding: '10px',
        borderRadius: '5px',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        Ground Truth View<br/>
        <span style={{ fontSize: '12px', opacity: 0.8 }}>
          Orbit: Left Mouse | Zoom: Scroll | Pan: Right Mouse
        </span>
      </div>
    </div>
  );
}