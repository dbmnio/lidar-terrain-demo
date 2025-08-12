# Frontend-Only Architecture (Recommended)

## Overview
Run the entire LiDAR simulation directly in the browser using Three.js. No backend required!

## Why This Is Better

1. **Deployment Simplicity**: Deploy as static files to GitHub Pages, Netlify, Vercel, or any CDN
2. **Zero Latency**: No network calls for point cloud data
3. **Single Source of Truth**: The terrain mesh used for ground truth is the same one we raycast against
4. **Better Performance**: Three.js Raycaster uses GPU acceleration
5. **Easier Development**: Everything runs in one place with hot reload

## Architecture

```
terra-firma-lidar/
├── src/
│   ├── App.tsx                    # Main app component
│   ├── components/
│   │   ├── FirstPersonView.tsx    # LiDAR point cloud view
│   │   ├── ThirdPersonView.tsx    # Accumulated world map
│   │   ├── GroundTruthView.tsx    # Full terrain mesh
│   │   └── ControlPanel.tsx       # UI controls
│   ├── simulation/
│   │   ├── TerrainGenerator.ts    # Creates THREE.Mesh terrain
│   │   ├── LiDARSimulator.ts      # Raycasts against mesh
│   │   └── VehicleController.ts   # Handles movement
│   └── utils/
│       └── SceneManager.ts        # Three.js setup
├── public/
├── package.json
└── vite.config.ts                 # Using Vite for fast builds
```

## Key Implementation

### TerrainGenerator.ts
```typescript
import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

export class TerrainGenerator {
  mesh: THREE.Mesh;
  
  constructor(size = 200, resolution = 100) {
    const geometry = new THREE.PlaneGeometry(size, size, resolution, resolution);
    const noise = createNoise2D();
    
    // Generate height map
    const positions = geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      
      // Multi-octave noise for realistic terrain
      const height = 
        noise(x * 0.01, y * 0.01) * 10 +    // Large features
        noise(x * 0.05, y * 0.05) * 3 +     // Medium details
        noise(x * 0.2, y * 0.2) * 0.5;      // Fine details
      
      positions[i + 2] = height;
    }
    
    geometry.computeVertexNormals();
    
    // Height-based coloring
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      wireframe: false
    });
    
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.rotation.x = -Math.PI / 2; // Rotate to XZ plane
    this.addHeightColors();
  }
  
  private addHeightColors() {
    // Color vertices based on height
    const positions = this.mesh.geometry.attributes.position.array;
    const colors = new Float32Array(positions.length);
    
    for (let i = 0; i < positions.length; i += 3) {
      const height = positions[i + 2];
      const normalized = (height + 10) / 20; // Normalize to 0-1
      
      colors[i] = normalized;        // R
      colors[i + 1] = 0.3;           // G
      colors[i + 2] = 1 - normalized; // B
    }
    
    this.mesh.geometry.setAttribute('color', 
      new THREE.BufferAttribute(colors, 3));
  }
}
```

### LiDARSimulator.ts
```typescript
import * as THREE from 'three';

export class LiDARSimulator {
  private raycaster = new THREE.Raycaster();
  private terrain: THREE.Mesh;
  
  config = {
    range: 50,
    horizontalFOV: 360,
    verticalFOV: 30,
    horizontalRes: 0.5,  // degrees between rays
    verticalRes: 1,
    noiseLevel: 0.1
  };
  
  constructor(terrain: THREE.Mesh) {
    this.terrain = terrain;
    this.raycaster.far = this.config.range;
  }
  
  generatePointCloud(position: THREE.Vector3, heading: number) {
    const points: THREE.Vector3[] = [];
    const colors: number[] = [];
    
    for (let az = 0; az < this.config.horizontalFOV; az += this.config.horizontalRes) {
      for (let el = -15; el < 15; el += this.config.verticalRes) {
        const direction = this.getDirection(az + heading, el);
        this.raycaster.set(position, direction);
        
        const intersects = this.raycaster.intersectObject(this.terrain);
        
        if (intersects.length > 0) {
          const point = intersects[0].point;
          
          // Add noise
          point.x += (Math.random() - 0.5) * this.config.noiseLevel;
          point.y += (Math.random() - 0.5) * this.config.noiseLevel;
          point.z += (Math.random() - 0.5) * this.config.noiseLevel;
          
          points.push(point.clone());
          
          // Color by height
          const normalized = (point.y + 10) / 20;
          colors.push(normalized, 0.3, 1 - normalized);
        }
      }
    }
    
    return { points, colors };
  }
  
  private getDirection(azimuth: number, elevation: number): THREE.Vector3 {
    const azRad = THREE.MathUtils.degToRad(azimuth);
    const elRad = THREE.MathUtils.degToRad(elevation);
    
    return new THREE.Vector3(
      Math.cos(elRad) * Math.cos(azRad),
      Math.sin(elRad),
      Math.cos(elRad) * Math.sin(azRad)
    ).normalize();
  }
}
```

### Main App Flow
```typescript
function App() {
  const [terrain] = useState(() => new TerrainGenerator());
  const [lidar] = useState(() => new LiDARSimulator(terrain.mesh));
  const [vehicle] = useState(() => new VehicleController());
  const [worldMap] = useState(() => new Map<string, PointCloud>());
  
  useAnimationFrame((deltaTime) => {
    // Update vehicle position
    vehicle.update(deltaTime);
    
    // Generate new point cloud at vehicle position
    const pointCloud = lidar.generatePointCloud(
      vehicle.position,
      vehicle.heading
    );
    
    // Accumulate in world map
    const gridKey = getGridKey(vehicle.position);
    worldMap.set(gridKey, pointCloud);
    
    // Update views
    updateFirstPersonView(pointCloud);
    updateWorldView(worldMap);
  });
  
  return (
    <div className="grid grid-cols-2 grid-rows-2 h-screen">
      <FirstPersonView pointCloud={currentPointCloud} />
      <ThirdPersonView worldMap={worldMap} trajectory={trajectory} />
      <GroundTruthView terrain={terrain.mesh} vehicle={vehicle} />
      <ControlPanel stats={stats} />
    </div>
  );
}
```

## Deployment

### Option 1: GitHub Pages (Easiest)
```bash
# Build and deploy to GitHub Pages
npm run build
npx gh-pages -d dist
# Live at: https://[username].github.io/terra-firma-lidar
```

### Option 2: Vercel (Automatic deploys)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel
# Live at: https://terra-firma-lidar.vercel.app
```

### Option 3: Netlify (Drag & drop)
1. Run `npm run build`
2. Drag the `dist` folder to netlify.app
3. Instant deployment!

## Performance Optimizations

1. **Instanced Meshes** for point clouds (render 100k+ points)
2. **Octree spatial indexing** for accumulated points
3. **LOD (Level of Detail)** for distant chunks
4. **Web Workers** for heavy computations (optional)
5. **GPU picking** for terrain intersection

## Quick Start

```bash
# Create Vite + React + TypeScript app
npm create vite@latest terra-firma-lidar -- --template react-ts
cd terra-firma-lidar

# Install dependencies
npm install three @react-three/fiber @react-three/drei
npm install simplex-noise
npm install -D @types/three

# Start development
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Why Not Backend?

- **No actual sensor data**: Since we're simulating, there's no real hardware to interface with
- **No persistence needed**: Point clouds are generated on-the-fly
- **No multi-user**: This is a single-user demo
- **No heavy computation**: Three.js raycasting is fast enough
- **Deployment simplicity**: Static hosting is free and instant

The frontend-only approach is perfect for this demo use case!