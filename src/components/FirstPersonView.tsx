import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { VehicleController } from '../simulation/VehicleController';
import { PointCloud } from '../simulation/LiDARSimulator';

interface FirstPersonViewProps {
  vehicle: VehicleController;
  currentPointCloud?: PointCloud;
}

export function FirstPersonView({ vehicle, currentPointCloud }: FirstPersonViewProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    pointCloudMesh: THREE.Points;
  }>();

  useEffect(() => {
    if (!mountRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000); // Black background for LiDAR view
    scene.fog = new THREE.Fog(0x000000, 10, 50);

    // Camera setup - First person perspective
    const camera = new THREE.PerspectiveCamera(
      90, // Wide FOV for LiDAR
      mountRef.current.clientWidth / mountRef.current.clientHeight,
      0.1,
      100
    );

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(mountRef.current.clientWidth, mountRef.current.clientHeight);
    mountRef.current.appendChild(renderer.domElement);

    // Create point cloud mesh
    const pointCloudGeometry = new THREE.BufferGeometry();
    const pointCloudMaterial = new THREE.PointsMaterial({
      size: 0.3,
      vertexColors: true,
      sizeAttenuation: true,
      opacity: 0.9,
      transparent: true
    });
    const pointCloudMesh = new THREE.Points(pointCloudGeometry, pointCloudMaterial);
    scene.add(pointCloudMesh);

    // Add minimal ambient light so we can see something
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.1);
    scene.add(ambientLight);

    // Store references
    sceneRef.current = { scene, camera, renderer, pointCloudMesh };

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);

      // Update camera position to follow vehicle
      if (vehicle && sceneRef.current) {
        const { camera } = sceneRef.current;
        
        // Position camera at vehicle location
        camera.position.copy(vehicle.position);
        camera.position.y += 0.5; // Slightly above vehicle
        
        // Look in the direction the vehicle is heading
        const lookAtDistance = 10;
        const headingRad = vehicle.heading * Math.PI / 180;
        camera.lookAt(
          vehicle.position.x + Math.sin(headingRad) * lookAtDistance,
          vehicle.position.y,
          vehicle.position.z + Math.cos(headingRad) * lookAtDistance
        );
      }

      // Update point cloud
      if (currentPointCloud && sceneRef.current) {
        const { pointCloudMesh } = sceneRef.current;
        
        // Transform points to vehicle-relative coordinates
        const positions = new Float32Array(currentPointCloud.points.length * 3);
        const colors = new Float32Array(currentPointCloud.colors.length);
        
        currentPointCloud.points.forEach((point, i) => {
          // Convert to vehicle-relative coordinates
          const relativePoint = point.clone().sub(vehicle.position);
          positions[i * 3] = relativePoint.x;
          positions[i * 3 + 1] = relativePoint.y;
          positions[i * 3 + 2] = relativePoint.z;
        });
        
        currentPointCloud.colors.forEach((color, i) => {
          colors[i] = color;
        });
        
        pointCloudMesh.geometry.setAttribute(
          'position', 
          new THREE.BufferAttribute(positions, 3)
        );
        pointCloudMesh.geometry.setAttribute(
          'color', 
          new THREE.BufferAttribute(colors, 3)
        );
        pointCloudMesh.geometry.computeBoundingSphere();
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
  }, [vehicle, currentPointCloud]);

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
        background: 'rgba(0, 255, 0, 0.1)',
        border: '1px solid #00ff00',
        color: '#00ff00',
        padding: '10px',
        borderRadius: '5px',
        fontFamily: 'monospace',
        fontSize: '14px'
      }}>
        LiDAR First-Person View<br/>
        <span style={{ fontSize: '12px', opacity: 0.8 }}>
          Points: {currentPointCloud?.points.length || 0} | 
          Range: 50m
        </span>
      </div>
    </div>
  );
}