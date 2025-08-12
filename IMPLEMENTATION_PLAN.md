## **Implementation Plan: LiDAR Terrain Visualization Demo**

### **Phase 1: Backend Server Setup (Day 1-2)**

#### **Task 1.1: Create Node.js/Express Server**
```javascript
// server/index.js structure
```
- [ ] Initialize Node.js project with Express
- [ ] Set up CORS for browser access
- [ ] Create basic health check endpoint
- [ ] Configure port 3001 for backend

#### **Task 1.2: Terrain Generation System**
```javascript
// server/terrain/TerrainGenerator.js
class TerrainGenerator {
  constructor(width = 200, height = 200, resolution = 1) {
    this.width = width;
    this.height = height;
    this.resolution = resolution;
    this.heightMap = this.generateHeightMap();
  }
  
  generateHeightMap() {
    // Use Perlin noise or simple sine waves for terrain
    const heights = [];
    for (let x = 0; x < this.width; x++) {
      heights[x] = [];
      for (let y = 0; y < this.height; y++) {
        // Multi-octave noise for realistic terrain
        heights[x][y] = 
          Math.sin(x * 0.05) * 10 +                    // Large hills
          Math.sin(x * 0.1) * Math.cos(y * 0.1) * 5 +  // Medium features
          Math.random() * 2;                           // Small noise
      }
    }
    return heights;
  }
  
  getHeightAt(x, y) {
    // Bilinear interpolation for smooth height queries
    const gridX = Math.floor(x / this.resolution);
    const gridY = Math.floor(y / this.resolution);
    // ... interpolation logic
    return interpolatedHeight;
  }
}
```
- [ ] Implement height map generation using Perlin noise
- [ ] Add height query method with interpolation
- [ ] Create method to get surface normal at any point
- [ ] Add configurable terrain parameters (roughness, scale)

#### **Task 1.3: LiDAR Simulation**
```javascript
// server/lidar/LiDARSimulator.js
class LiDARSimulator {
  constructor(terrain) {
    this.terrain = terrain;
    this.position = { x: 100, y: 100, z: 0 };
    this.config = {
      range: 50,              // meters
      horizontalFOV: 360,     // degrees
      verticalFOV: 30,        // degrees  
      horizontalRes: 0.5,     // degrees between rays
      verticalRes: 1,         // degrees between rays
      noiseLevel: 0.1        // meters of random noise
    };
  }
  
  generatePointCloud() {
    const points = [];
    
    // Cast rays in spherical pattern
    for (let azimuth = 0; azimuth < this.config.horizontalFOV; azimuth += this.config.horizontalRes) {
      for (let elevation = -15; elevation < 15; elevation += this.config.verticalRes) {
        const point = this.castRay(azimuth, elevation);
        if (point) points.push(point);
      }
    }
    
    return points;
  }
  
  castRay(azimuth, elevation) {
    // Convert angles to direction vector
    const dir = {
      x: Math.cos(elevation * Math.PI/180) * Math.cos(azimuth * Math.PI/180),
      y: Math.cos(elevation * Math.PI/180) * Math.sin(azimuth * Math.PI/180),
      z: Math.sin(elevation * Math.PI/180)
    };
    
    // Raycast against terrain
    const intersection = this.terrain.raycast(this.position, dir, this.config.range);
    
    if (intersection) {
      // Add noise
      return {
        x: intersection.x + (Math.random() - 0.5) * this.config.noiseLevel,
        y: intersection.y + (Math.random() - 0.5) * this.config.noiseLevel,
        z: intersection.z + (Math.random() - 0.5) * this.config.noiseLevel,
        intensity: Math.random() * 255
      };
    }
    return null;
  }
}
```
- [ ] Implement spherical ray casting pattern
- [ ] Add ray-terrain intersection logic
- [ ] Implement configurable noise addition
- [ ] Add intensity value simulation

#### **Task 1.4: Vehicle Movement Simulation**
```javascript
// server/vehicle/VehicleController.js
class VehicleController {
  constructor(terrain) {
    this.terrain = terrain;
    this.position = { x: 100, y: 100, z: 0 };
    this.velocity = { x: 0, y: 0 };
    this.speed = 2; // m/s
    this.heading = 0; // degrees
  }
  
  update(deltaTime) {
    // Simple movement pattern (circle, figure-8, or keyboard control)
    this.heading += 10 * deltaTime; // Circular path
    
    this.velocity.x = Math.cos(this.heading * Math.PI/180) * this.speed;
    this.velocity.y = Math.sin(this.heading * Math.PI/180) * this.speed;
    
    this.position.x += this.velocity.x * deltaTime;
    this.position.y += this.velocity.y * deltaTime;
    
    // Constrain to 2m above terrain
    const groundHeight = this.terrain.getHeightAt(this.position.x, this.position.y);
    this.position.z = groundHeight + 2;
    
    return this.getGPSData();
  }
  
  getGPSData() {
    return {
      latitude: 30.2672 + (this.position.y / 111000),  // Convert to GPS
      longitude: -97.7431 + (this.position.x / 111000),
      altitude: this.position.z,
      localPosition: { ...this.position },
      heading: this.heading,
      speed: this.speed,
      timestamp: Date.now()
    };
  }
}
```
- [ ] Implement basic movement patterns (circle, random walk)
- [ ] Add terrain following (maintain 2m height)
- [ ] Create GPS coordinate conversion
- [ ] Add keyboard control endpoint (stretch goal)

#### **Task 1.5: Data API Endpoint**
```javascript
// server/routes/lidar.js
app.get('/api/lidar/current', (req, res) => {
  const pointCloud = lidarSimulator.generatePointCloud();
  const gpsData = vehicleController.getGPSData();
  
  res.json({
    timestamp: Date.now(),
    gps: gpsData,
    pointCloud: {
      points: pointCloud,  // Array of {x, y, z, intensity}
      pointCount: pointCloud.length
    },
    config: {
      maxRange: lidarSimulator.config.range,
      position: lidarSimulator.position
    }
  });
});
```
- [ ] Create `/api/lidar/current` endpoint
- [ ] Create `/api/terrain/mesh` endpoint (for ground truth view)
- [ ] Add data compression (optional)
- [ ] Implement polling rate limiter

---

### **Phase 2: Frontend Foundation (Day 2-3)**

#### **Task 2.1: React App Setup**
```javascript
// frontend/src/App.js structure
```
- [ ] Create React app with Create-React-App or Vite
- [ ] Install dependencies: three, @react-three/fiber, @react-three/drei
- [ ] Set up basic layout with view containers
- [ ] Create navigation/control panel component

#### **Task 2.2: Data Management**
```javascript
// frontend/src/services/LiDARDataService.js
class LiDARDataService {
  constructor() {
    this.worldMap = new Map(); // Accumulated point cloud data
    this.currentFrame = null;
    this.trajectory = [];
  }
  
  async fetchCurrentData() {
    const response = await fetch('http://localhost:3001/api/lidar/current');
    const data = await response.json();
    
    this.currentFrame = data;
    this.integrateIntoWorldMap(data);
    
    return data;
  }
  
  integrateIntoWorldMap(data) {
    // Convert points to world coordinates using GPS position
    const worldPoints = this.transformToWorld(data.pointCloud.points, data.gps);
    
    // Simple grid-based accumulation
    const gridKey = `${Math.floor(data.gps.localPosition.x/10)}_${Math.floor(data.gps.localPosition.y/10)}`;
    
    if (!this.worldMap.has(gridKey)) {
      this.worldMap.set(gridKey, []);
    }
    
    this.worldMap.get(gridKey).push(...worldPoints);
    this.trajectory.push(data.gps.localPosition);
  }
}
```
- [ ] Implement polling mechanism (setInterval)
- [ ] Create point cloud accumulation logic
- [ ] Add coordinate transformation methods
- [ ] Implement trajectory tracking

#### **Task 2.3: Three.js Scene Manager**
```javascript
// frontend/src/components/SceneManager.js
class SceneManager {
  constructor(container) {
    this.scene = new THREE.Scene();
    this.renderer = new THREE.WebGLRenderer();
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);
    
    // Add lighting
    this.scene.add(new THREE.AmbientLight(0x404040));
    this.scene.add(new THREE.DirectionalLight(0xffffff, 0.5));
    
    // Add grid helper
    this.scene.add(new THREE.GridHelper(200, 20));
  }
  
  createHeightColorMaterial() {
    return new THREE.ShaderMaterial({
      vertexShader: `
        varying float vHeight;
        void main() {
          vHeight = position.z;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying float vHeight;
        void main() {
          // Blue to red gradient based on height
          float normalized = (vHeight + 10.0) / 30.0; // Assume -10 to +20 range
          vec3 color = mix(
            vec3(0.0, 0.0, 1.0),  // Blue (low)
            vec3(1.0, 0.0, 0.0),  // Red (high)
            normalized
          );
          gl_FragColor = vec4(color, 1.0);
        }
      `
    });
  }
}
```
- [ ] Create base Three.js scene setup
- [ ] Implement height-based color shader
- [ ] Add scene lighting and helpers
- [ ] Create render loop

---

### **Phase 3: View Components (Day 3-4)**

#### **Task 3.1: First-Person View**
```javascript
// frontend/src/components/FirstPersonView.js
function FirstPersonView({ currentData }) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  
  useEffect(() => {
    // Initialize scene
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(75, width/height, 0.1, 100);
    const renderer = new THREE.WebGLRenderer();
    
    // Create point cloud geometry
    const geometry = new THREE.BufferGeometry();
    const material = new THREE.PointsMaterial({
      size: 0.1,
      vertexColors: true
    });
    
    const pointCloud = new THREE.Points(geometry, material);
    scene.add(pointCloud);
    
    sceneRef.current = { scene, camera, renderer, pointCloud };
  }, []);
  
  useEffect(() => {
    if (!currentData || !sceneRef.current) return;
    
    // Update point cloud
    const positions = [];
    const colors = [];
    
    currentData.pointCloud.points.forEach(point => {
      positions.push(point.x, point.y, point.z);
      
      // Color by height
      const normalizedHeight = (point.z + 10) / 30;
      colors.push(
        normalizedHeight,      // R
        0,                     // G  
        1 - normalizedHeight   // B
      );
    });
    
    const geometry = sceneRef.current.pointCloud.geometry;
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    
    // Update camera position to vehicle location
    const pos = currentData.gps.localPosition;
    sceneRef.current.camera.position.set(pos.x, pos.y, pos.z);
    sceneRef.current.camera.rotation.y = currentData.gps.heading * Math.PI / 180;
  }, [currentData]);
  
  return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />;
}
```
- [ ] Create first-person camera setup
- [ ] Implement point cloud rendering
- [ ] Add camera position updates from GPS
- [ ] Implement height-based coloring

#### **Task 3.2: Third-Person World View**
```javascript
// frontend/src/components/ThirdPersonView.js
function ThirdPersonView({ worldMap, trajectory }) {
  // Similar setup but with OrbitControls
  
  useEffect(() => {
    // Add orbit controls for fly camera
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    
    // Render accumulated world map
    worldMap.forEach((points, gridKey) => {
      const pointCloud = createPointCloudFromData(points);
      scene.add(pointCloud);
    });
    
    // Add trajectory line
    const lineGeometry = new THREE.BufferGeometry().setFromPoints(
      trajectory.map(pos => new THREE.Vector3(pos.x, pos.y, pos.z))
    );
    const line = new THREE.Line(
      lineGeometry,
      new THREE.LineBasicMaterial({ color: 0x00ff00 })
    );
    scene.add(line);
  }, [worldMap, trajectory]);
}
```
- [ ] Implement OrbitControls for fly camera
- [ ] Render accumulated point clouds by grid
- [ ] Add vehicle trajectory visualization
- [ ] Implement LOD for distant chunks

#### **Task 3.3: Ground Truth View**
```javascript
// frontend/src/components/GroundTruthView.js
function GroundTruthView() {
  useEffect(() => {
    fetch('http://localhost:3001/api/terrain/mesh')
      .then(res => res.json())
      .then(data => {
        const geometry = new THREE.PlaneGeometry(
          data.width,
          data.height,
          data.width - 1,
          data.height - 1
        );
        
        // Apply height map to vertices
        const positions = geometry.attributes.position.array;
        for (let i = 0; i < data.heights.length; i++) {
          positions[i * 3 + 2] = data.heights[i];
        }
        
        geometry.computeVertexNormals();
        const mesh = new THREE.Mesh(geometry, heightColorMaterial);
        scene.add(mesh);
      });
  }, []);
}
```
- [ ] Fetch and render actual terrain mesh
- [ ] Apply height-based coloring
- [ ] Add camera controls
- [ ] Show current vehicle position

---

### **Phase 4: UI Controls & Polish (Day 4-5)**

#### **Task 4.1: Control Panel**
```javascript
// frontend/src/components/ControlPanel.js
function ControlPanel({ onViewChange, stats }) {
  return (
    <div className="control-panel">
      <div className="view-toggles">
        <button onClick={() => onViewChange('first-person')}>First Person</button>
        <button onClick={() => onViewChange('world')}>World Map</button>
        <button onClick={() => onViewChange('ground-truth')}>Ground Truth</button>
      </div>
      
      <div className="stats">
        <div>Points: {stats.pointCount}</div>
        <div>Position: ({stats.position.x.toFixed(1)}, {stats.position.y.toFixed(1)})</div>
        <div>FPS: {stats.fps}</div>
      </div>
      
      <div className="controls">
        <label>
          Noise Level:
          <input type="range" min="0" max="1" step="0.1" />
        </label>
        <label>
          Vehicle Speed:
          <input type="range" min="0" max="10" step="0.5" />
        </label>
      </div>
    </div>
  );
}
```
- [ ] Create view toggle buttons
- [ ] Add statistics display
- [ ] Implement noise/speed controls
- [ ] Add pause/play functionality

#### **Task 4.2: Layout & Styling**
```css
/* frontend/src/App.css */
.app-container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 100px;
  height: 100vh;
}

.view-container {
  position: relative;
  border: 1px solid #333;
}

.control-panel {
  grid-column: 1 / -1;
  background: #222;
  color: white;
  padding: 10px;
  display: flex;
  justify-content: space-between;
}
```
- [ ] Create responsive layout
- [ ] Style control panel
- [ ] Add loading states
- [ ] Implement error handling

#### **Task 4.3: Performance Optimization**
- [ ] Implement point cloud decimation for large datasets
- [ ] Add frustum culling for world view
- [ ] Use BufferGeometry for efficiency
- [ ] Add FPS counter and performance stats

---

### **Phase 5: Testing & Documentation (Day 5)**

#### **Task 5.1: Testing**
- [ ] Test different movement patterns
- [ ] Verify coordinate transformations
- [ ] Test performance with large point clouds
- [ ] Test view switching and controls

#### **Task 5.2: Documentation**
- [ ] Write README with setup instructions
- [ ] Document API endpoints
- [ ] Create architecture diagram
- [ ] Add code comments

#### **Task 5.3: Demo Preparation**
- [ ] Create interesting terrain features
- [ ] Record demo video
- [ ] Prepare talking points about extensibility
- [ ] Deploy to GitHub Pages (frontend) and Heroku/Railway (backend)

---

## **File Structure**
```
project/
├── backend/
│   ├── server.js
│   ├── terrain/
│   │   └── TerrainGenerator.js
│   ├── lidar/
│   │   └── LiDARSimulator.js
│   ├── vehicle/
│   │   └── VehicleController.js
│   └── routes/
│       └── api.js
│
└── frontend/
    ├── src/
    │   ├── App.js
    │   ├── components/
    │   │   ├── FirstPersonView.js
    │   │   ├── ThirdPersonView.js
    │   │   ├── GroundTruthView.js
    │   │   └── ControlPanel.js
    │   ├── services/
    │   │   └── LiDARDataService.js
    │   └── utils/
    │       └── SceneManager.js
    └── public/
```

## **Quick Start Commands**
```bash
# Backend
cd backend
npm init -y
npm install express cors
npm install -D nodemon
npm start

# Frontend
cd frontend
npx create-react-app . # or npm create vite@latest
npm install three @react-three/fiber @react-three/drei
npm start
```
