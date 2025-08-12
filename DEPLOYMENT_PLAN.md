# Deployment Strategy - Simplified Architecture

## Recommended: Next.js with Vercel (Single Deployment)

### Architecture Changes

Instead of separate frontend/backend, use **Next.js** with:
- **Frontend**: React components with Three.js visualization
- **API Routes**: Built-in backend functionality at `/api/*`
- **Single deployment** to Vercel (free tier works fine)

### Benefits
1. **Zero configuration deployment** - just `vercel` command
2. **No CORS issues** - frontend and API in same domain
3. **Automatic HTTPS** and CDN
4. **Environment variables** handled by Vercel
5. **Preview deployments** for each git branch

### Project Structure
```
terra-firma-lidar/
├── app/                      # Next.js 13+ app directory
│   ├── page.tsx             # Main visualization page
│   ├── layout.tsx           # Root layout
│   └── api/                 # API routes (backend)
│       ├── lidar/
│       │   └── current/route.ts    # GET /api/lidar/current
│       └── terrain/
│           └── mesh/route.ts       # GET /api/terrain/mesh
├── components/
│   ├── FirstPersonView.tsx
│   ├── ThirdPersonView.tsx
│   ├── GroundTruthView.tsx
│   └── ControlPanel.tsx
├── lib/
│   ├── terrain/
│   │   └── TerrainGenerator.ts
│   ├── lidar/
│   │   └── LiDARSimulator.ts
│   └── vehicle/
│       └── VehicleController.ts
├── public/                  # Static assets
├── package.json
└── vercel.json             # Optional Vercel config
```

### How the Data Flow Works

1. **Terrain & LiDAR simulation runs in API routes** (`/api/lidar/current`)
   - Stateless computation on each request
   - Or use in-memory cache for performance

2. **Frontend polls the API** (same domain, no CORS)
   - `fetch('/api/lidar/current')` - no absolute URLs needed
   - Accumulates point cloud data client-side

3. **Three.js renders** in React components
   - All heavy graphics computation on client
   - Server just provides data

### Quick Start Commands
```bash
# Create Next.js app with TypeScript
npx create-next-app@latest terra-firma-lidar --typescript --tailwind --app

# Install dependencies
cd terra-firma-lidar
npm install three @react-three/fiber @react-three/drei
npm install simplex-noise  # For terrain generation

# Development
npm run dev  # Runs on http://localhost:3000

# Deploy to Vercel
npm i -g vercel
vercel  # Follow prompts, deploys instantly
```

### Example API Route
```typescript
// app/api/lidar/current/route.ts
import { NextResponse } from 'next/server';
import { TerrainGenerator } from '@/lib/terrain/TerrainGenerator';
import { LiDARSimulator } from '@/lib/lidar/LiDARSimulator';
import { VehicleController } from '@/lib/vehicle/VehicleController';

// Singleton instances (or use proper state management)
let terrain: TerrainGenerator;
let lidar: LiDARSimulator;
let vehicle: VehicleController;

function initSimulation() {
  if (!terrain) {
    terrain = new TerrainGenerator(200, 200, 1);
    vehicle = new VehicleController(terrain);
    lidar = new LiDARSimulator(terrain);
  }
}

export async function GET() {
  initSimulation();
  
  // Update vehicle position (simple circular path)
  vehicle.update(0.016); // ~60fps equivalent
  lidar.position = vehicle.position;
  
  // Generate point cloud
  const pointCloud = lidar.generatePointCloud();
  const gpsData = vehicle.getGPSData();
  
  return NextResponse.json({
    timestamp: Date.now(),
    gps: gpsData,
    pointCloud: {
      points: pointCloud,
      pointCount: pointCloud.length
    },
    config: {
      maxRange: lidar.config.range,
      position: lidar.position
    }
  });
}
```

### Alternative: Docker (if you prefer self-hosting)

If Vercel doesn't work for your needs, the Next.js app can also be dockerized:

```dockerfile
# Dockerfile
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:18-alpine AS runner
WORKDIR /app
ENV NODE_ENV production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./
RUN npm ci --only=production
EXPOSE 3000
CMD ["npm", "start"]
```

Then deploy to any container service (Railway, Fly.io, AWS ECS, etc).

## Performance Considerations

Since the LiDAR simulation runs server-side in API routes:

1. **Keep simulation lightweight** - basic math only
2. **Cache terrain data** - don't regenerate every request
3. **Limit point cloud size** - 5000-10000 points max
4. **Use Edge Runtime** for API routes if needed (faster)

The frontend handles all heavy rendering, so the server stays responsive.

## Why This Approach?

1. **Single deployment URL** - e.g., `https://your-app.vercel.app`
2. **No backend infrastructure** to manage
3. **Automatic scaling** with Vercel
4. **Free for demo/prototype** usage
5. **Easy to share** - just send one link
6. **Local development** matches production exactly