import * as THREE from 'three';

export interface PointCloud {
  points: THREE.Vector3[];
  colors: number[];
}

export class LiDARSimulator {
  private raycaster = new THREE.Raycaster();
  private terrain: THREE.Mesh;
  
  config = {
    range: 50,              // meters
    horizontalFOV: 360,     // degrees
    verticalFOV: 30,        // degrees  
    horizontalRes: 2,       // degrees between rays (reduced for performance)
    verticalRes: 2,         // degrees between rays
    noiseLevel: 0.05        // meters of random noise
  };
  
  constructor(terrain: THREE.Mesh) {
    this.terrain = terrain;
    this.raycaster.far = this.config.range;
  }
  
  generatePointCloud(position: THREE.Vector3, heading: number): PointCloud {
    const points: THREE.Vector3[] = [];
    const colors: number[] = [];
    
    // Cast rays in spherical pattern
    for (let az = 0; az < this.config.horizontalFOV; az += this.config.horizontalRes) {
      for (let el = -15; el < 15; el += this.config.verticalRes) {
        const direction = this.getDirection(az + heading, el);
        this.raycaster.set(position, direction);
        
        // Use Three.js raycaster directly on the terrain mesh
        const intersects = this.raycaster.intersectObject(this.terrain);
        
        if (intersects.length > 0) {
          const point = intersects[0].point.clone();
          
          // Add noise to simulate sensor imperfection
          point.x += (Math.random() - 0.5) * this.config.noiseLevel;
          point.y += (Math.random() - 0.5) * this.config.noiseLevel;
          point.z += (Math.random() - 0.5) * this.config.noiseLevel;
          
          points.push(point);
          
          // Color by height (matching terrain colors)
          const height = point.y;
          const normalized = (height + 10) / 20;
          
          if (normalized < 0.5) {
            // Blue to green
            colors.push(
              0,                        // R
              normalized * 2,           // G
              1 - normalized * 2        // B
            );
          } else {
            // Green to brown
            colors.push(
              (normalized - 0.5) * 2,   // R
              1 - (normalized - 0.5) * 2, // G
              0                         // B
            );
          }
        }
      }
    }
    
    return { points, colors };
  }
  
  private getDirection(azimuth: number, elevation: number): THREE.Vector3 {
    const azRad = THREE.MathUtils.degToRad(azimuth);
    const elRad = THREE.MathUtils.degToRad(elevation);
    
    // Convert spherical to Cartesian coordinates
    return new THREE.Vector3(
      Math.cos(elRad) * Math.sin(azRad),  // x
      Math.sin(elRad),                     // y (up)
      Math.cos(elRad) * Math.cos(azRad)   // z
    ).normalize();
  }
  
  updateConfig(config: Partial<typeof this.config>) {
    this.config = { ...this.config, ...config };
    this.raycaster.far = this.config.range;
  }
}