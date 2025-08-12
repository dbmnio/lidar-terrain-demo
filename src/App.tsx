import { useState } from 'react';
import { TerrainGenerator } from './simulation/TerrainGenerator';
import { GroundTruthView } from './components/GroundTruthView';
import './App.css';

function App() {
  // Initialize terrain once
  const [terrain] = useState(() => new TerrainGenerator(200, 100));

  return (
    <div className="app-container">
      <h1 className="app-title">Terra Firma LiDAR - Terrain Test</h1>
      <div className="view-container">
        <GroundTruthView terrain={terrain} />
      </div>
      <div className="info-panel">
        <p>✅ Terrain generation working!</p>
        <p>Terrain size: 200x200 units</p>
        <p>Resolution: 100x100 vertices</p>
        <p>Multi-octave noise for realistic features</p>
      </div>
    </div>
  );
}

export default App;