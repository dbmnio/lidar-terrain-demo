import { useState, useEffect, useRef } from 'react';
import { TerrainGenerator } from './simulation/TerrainGenerator';
import { LiDARSimulator, PointCloud } from './simulation/LiDARSimulator';
import { VehicleController } from './simulation/VehicleController';
import { WorldMapManager } from './utils/WorldMapManager';
import { GroundTruthView } from './components/GroundTruthView';
import { FirstPersonView } from './components/FirstPersonView';
import { ThirdPersonView } from './components/ThirdPersonView';
import './App.css';

function App() {
  // Initialize simulation objects once
  const [terrain] = useState(() => new TerrainGenerator(200, 100));
  const [lidar] = useState(() => new LiDARSimulator(terrain.mesh));
  const [vehicle] = useState(() => new VehicleController());
  const [worldMap] = useState(() => new WorldMapManager());
  
  // State for current point cloud
  const [currentPointCloud, setCurrentPointCloud] = useState<PointCloud>();
  const [, forceUpdate] = useState({});
  
  // Animation frame reference
  const animationFrameRef = useRef<number>();
  const lastTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  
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
      
      // Add to world map every few frames to manage performance
      if (frameCountRef.current % 3 === 0) {
        worldMap.addPointCloud(vehicle.position, pointCloud);
        // Force update to refresh world map view
        forceUpdate({});
      }
      
      frameCountRef.current++;
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    
    animationFrameRef.current = requestAnimationFrame(animate);
    
    // Cleanup
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [vehicle, lidar, worldMap]);

  return (
    <div className="app-container">
      <div className="header">
        <h1 className="app-title">Terra Firma LiDAR - Complete Simulation</h1>
        <div className="stats-bar">
          <span>Speed: {vehicle.speed} m/s</span>
          <span>Current Points: {currentPointCloud?.points.length || 0}</span>
          <span>Total Accumulated: {worldMap.getPointCount().toLocaleString()}</span>
          <span>Position: ({vehicle.position.x.toFixed(1)}, {vehicle.position.z.toFixed(1)})</span>
        </div>
      </div>
      
      <div className="views-grid-2x2">
        <div className="view-container">
          <div className="view-label">Ground Truth + Live Scan</div>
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
        
        <div className="view-container">
          <div className="view-label">Accumulated World Map</div>
          <ThirdPersonView 
            worldMap={worldMap}
            vehicle={vehicle}
          />
        </div>
        
        <div className="view-container">
          <div className="view-label">Stats & Controls</div>
          <div className="stats-view">
            <div className="stats-section">
              <h3>🚗 Vehicle</h3>
              <div className="stat-row">
                <span>Position:</span>
                <span>{vehicle.position.x.toFixed(1)}, {vehicle.position.y.toFixed(1)}, {vehicle.position.z.toFixed(1)}</span>
              </div>
              <div className="stat-row">
                <span>Heading:</span>
                <span>{vehicle.heading.toFixed(1)}°</span>
              </div>
              <div className="stat-row">
                <span>Speed:</span>
                <span>{vehicle.speed} m/s</span>
              </div>
            </div>
            
            <div className="stats-section">
              <h3>📡 LiDAR Scanner</h3>
              <div className="stat-row">
                <span>Range:</span>
                <span>{lidar.config.range}m</span>
              </div>
              <div className="stat-row">
                <span>FOV:</span>
                <span>{lidar.config.horizontalFOV}° × {lidar.config.verticalFOV}°</span>
              </div>
              <div className="stat-row">
                <span>Resolution:</span>
                <span>{lidar.config.horizontalRes}° × {lidar.config.verticalRes}°</span>
              </div>
              <div className="stat-row">
                <span>Points/Scan:</span>
                <span>{currentPointCloud?.points.length || 0}</span>
              </div>
            </div>
            
            <div className="stats-section">
              <h3>🗺️ World Map</h3>
              <div className="stat-row">
                <span>Total Points:</span>
                <span>{worldMap.getPointCount().toLocaleString()}</span>
              </div>
              <div className="stat-row">
                <span>Grid Cells:</span>
                <span>{worldMap.getWorldMap().size}</span>
              </div>
              <div className="stat-row">
                <span>Trajectory Points:</span>
                <span>{worldMap.getTrajectory().length}</span>
              </div>
            </div>
            
            <div className="stats-section">
              <h3>⚡ Performance</h3>
              <div className="stat-row">
                <span>Frame:</span>
                <span>#{frameCountRef.current}</span>
              </div>
              <div className="stat-row">
                <span>FPS:</span>
                <span>60</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      <div className="footer">
        <div className="status-indicator">
          <span className="status-dot"></span>
          LIVE SIMULATION
        </div>
        <div className="info-text">
          Vehicle follows circular path • LiDAR scans terrain in real-time • Point cloud accumulates into world map
        </div>
      </div>
    </div>
  );
}

export default App;