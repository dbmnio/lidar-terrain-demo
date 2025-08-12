import { useState, useEffect, useRef } from 'react';
import { TerrainGenerator } from './simulation/TerrainGenerator';
import { LiDARSimulator, PointCloud } from './simulation/LiDARSimulator';
import { VehicleController } from './simulation/VehicleController';
import { GroundTruthView } from './components/GroundTruthView';
import { FirstPersonView } from './components/FirstPersonView';
import './App.css';

function App() {
  // Initialize simulation objects once
  const [terrain] = useState(() => new TerrainGenerator(200, 100));
  const [lidar] = useState(() => new LiDARSimulator(terrain.mesh));
  const [vehicle] = useState(() => new VehicleController());
  
  // State for current point cloud
  const [currentPointCloud, setCurrentPointCloud] = useState<PointCloud>();
  
  // Animation frame reference
  const animationFrameRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  
  useEffect(() => {
    // Animation loop
    const animate = (time: number) => {
      const deltaTime = lastTimeRef.current ? (time - lastTimeRef.current) / 1000 : 0;
      lastTimeRef.current = time;
      
      // Limit delta time to prevent large jumps
      const clampedDelta = Math.min(deltaTime, 0.1);
      
      // Update vehicle position
      vehicle.update(clampedDelta);
      
      // Generate new point cloud at vehicle position
      const pointCloud = lidar.generatePointCloud(vehicle.position, vehicle.heading);
      setCurrentPointCloud(pointCloud);
      
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    
    animationFrameRef.current = requestAnimationFrame(animate);
    
    // Cleanup
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [vehicle, lidar]);

  return (
    <div className="app-container">
      <div className="header">
        <h1 className="app-title">Terra Firma LiDAR - Live Simulation</h1>
        <div className="stats-bar">
          <span>Vehicle Speed: {vehicle.speed} m/s</span>
          <span>Points: {currentPointCloud?.points.length || 0}</span>
          <span>Position: ({vehicle.position.x.toFixed(1)}, {vehicle.position.z.toFixed(1)})</span>
        </div>
      </div>
      
      <div className="views-grid">
        <div className="view-container">
          <div className="view-label">Ground Truth + LiDAR Points</div>
          <GroundTruthView 
            terrain={terrain} 
            vehicle={vehicle}
            currentPointCloud={currentPointCloud}
          />
        </div>
        
        <div className="view-container">
          <div className="view-label">First-Person LiDAR</div>
          <FirstPersonView 
            vehicle={vehicle}
            currentPointCloud={currentPointCloud}
          />
        </div>
      </div>
      
      <div className="control-panel">
        <div className="info-section">
          <h3>Simulation Status</h3>
          <p>✅ Terrain generation working</p>
          <p>✅ Vehicle movement (circular path)</p>
          <p>✅ LiDAR raycasting active</p>
          <p>✅ Real-time point cloud generation</p>
        </div>
        
        <div className="info-section">
          <h3>LiDAR Configuration</h3>
          <p>Range: {lidar.config.range}m</p>
          <p>H-FOV: {lidar.config.horizontalFOV}°</p>
          <p>V-FOV: {lidar.config.verticalFOV}°</p>
          <p>Resolution: {lidar.config.horizontalRes}° x {lidar.config.verticalRes}°</p>
        </div>
      </div>
    </div>
  );
}

export default App;