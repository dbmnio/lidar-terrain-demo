# Terra Firma LiDAR - Real-time Terrain Visualization Demo

A browser-based simulation demonstrating LiDAR (Light Detection and Ranging) technology for terrain mapping. Watch as a virtual vehicle equipped with a LiDAR sensor traverses procedurally generated terrain, building a point cloud map in real-time.

![LiDAR Simulation](https://img.shields.io/badge/Status-Live%20Demo-brightgreen)
![Three.js](https://img.shields.io/badge/Three.js-0.160-blue)
![React](https://img.shields.io/badge/React-18.2-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.2-3178c6)

## 🎯 Overview

This project simulates how autonomous vehicles use LiDAR sensors to perceive and map their environment. It demonstrates:
- Real-time point cloud generation through raycasting
- Progressive world map building from accumulated scans
- Multiple synchronized visualization perspectives
- Terrain generation using simplex noise

## 🚀 Live Demo

Visit the deployed application: https://lidar-terrain-demo-gkv7lm37b-davidbmatthewjr-5871s-projects.vercel.app/

## ✨ Features

### Core Simulation
- **Procedural Terrain Generation**: Realistic landscapes using multi-octave simplex noise
- **LiDAR Sensor Simulation**: 360° horizontal FOV with configurable resolution
- **Vehicle Movement**: Automated circular path traversal at 5 m/s
- **Real-time Raycasting**: Three.js-powered intersection detection
- **Point Cloud Accumulation**: Progressive map building with spatial grid organization

### Visualization Views (2x2 Grid)
1. **Ground Truth View**: Complete terrain mesh with vehicle position and live scan overlay
2. **First-Person LiDAR**: Vehicle's perspective showing current point cloud scan
3. **Accumulated World Map**: Progressive point cloud map with trajectory visualization
4. **Statistics Panel**: Real-time metrics and system information

### Technical Features
- **Frontend-only architecture**: No backend required, runs entirely in browser
- **WebGL rendering**: GPU-accelerated visualization
- **Efficient data management**: Grid-based spatial indexing with automatic decimation
- **Responsive design**: Adapts to different screen sizes

## 🛠️ Technology Stack

- **Frontend Framework**: React 18 with TypeScript
- **3D Graphics**: Three.js + React Three Fiber
- **Build Tool**: Vite
- **Terrain Generation**: simplex-noise
- **Styling**: CSS Grid Layout
- **Deployment**: Vercel/GitHub Pages/Netlify ready

## 📦 Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/terra-firma-lidar.git
cd terra-firma-lidar

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## 🏗️ Project Structure

```
terra-firma-lidar/
├── src/
│   ├── simulation/          # Core simulation logic
│   │   ├── TerrainGenerator.ts    # Procedural terrain mesh creation
│   │   ├── LiDARSimulator.ts      # Raycasting and point cloud generation
│   │   └── VehicleController.ts   # Vehicle movement and GPS simulation
│   ├── components/          # React view components
│   │   ├── GroundTruthView.tsx    # Terrain and vehicle visualization
│   │   ├── FirstPersonView.tsx    # Vehicle perspective
│   │   └── ThirdPersonView.tsx    # Accumulated world map
│   ├── utils/
│   │   └── WorldMapManager.ts     # Point cloud accumulation logic
│   └── App.tsx              # Main application component
├── public/
├── package.json
└── vite.config.ts
```

## 🎮 How It Works

1. **Terrain Generation**: A 200x200 unit terrain mesh is procedurally generated using simplex noise
2. **Vehicle Movement**: The vehicle follows a circular path at constant speed
3. **LiDAR Scanning**: Every frame, the simulator casts ~2,700 rays in a spherical pattern
4. **Point Detection**: Ray-terrain intersections generate 3D points with height-based coloring
5. **Map Building**: Points are accumulated into a spatial grid structure
6. **Visualization**: Four synchronized views ~~update in real-time at 60 FPS~~ (TODO: fix)

## 🔧 Configuration

The LiDAR simulator can be configured in `src/simulation/LiDARSimulator.ts`:

```typescript
config = {
  range: 50,              // Maximum detection range (meters)
  horizontalFOV: 360,     // Horizontal field of view (degrees)
  verticalFOV: 30,        // Vertical field of view (degrees)  
  horizontalRes: 2,       // Horizontal resolution (degrees between rays)
  verticalRes: 2,         // Vertical resolution (degrees between rays)
  noiseLevel: 0.05        // Sensor noise (meters)
}
```

## 🚢 Deployment

### Vercel (Recommended)
```bash
npm i -g vercel
vercel
```

### GitHub Pages
```bash
npm run build
npx gh-pages -d dist
```

### Netlify
1. Build: `npm run build`
2. Drag `dist` folder to [netlify.app](https://netlify.app)

## 📊 Performance

- **Point Generation**: ~2,700 points per frame
- **Frame Rate**: ~~60 FPS on modern hardware~~ See roadmap
- **Memory Management**: Automatic decimation prevents overflow

## 🔮 Roadmap

- [ ] Add keyboard controls for manual vehicle driving
- [ ] Add pause/play functionality
- [ ] Surface reconstruction from point clouds
- [ ] Performance Optimizations
- [ ] LiDAR configuration controls (range, resolution, FOV)
- [ ] Add time-based playback controls
- [ ] SLAM (Simultaneous Localization and Mapping) demonstration

## 📝 License

MIT License - feel free to use this project for learning and development.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 🙏 Acknowledgments

- Three.js community for excellent 3D graphics library
- React Three Fiber team for React integration

