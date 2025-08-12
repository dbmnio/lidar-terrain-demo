import * as THREE from 'three';
import { createNoise2D } from 'simplex-noise';

export class TerrainGenerator {
  mesh: THREE.Mesh;
  size: number;
  resolution: number;

  constructor(size = 200, resolution = 100) {
    this.size = size;
    this.resolution = resolution;

    // Create plane geometry
    const geometry = new THREE.PlaneGeometry(size, size, resolution, resolution);
    
    // Initialize noise function
    const noise = createNoise2D();
    
    // Generate height map directly on mesh vertices
    const positions = geometry.attributes.position.array;
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      
      // Multi-octave noise for realistic terrain
      const height = 
        noise(x * 0.01, y * 0.01) * 10 +    // Large features (hills)
        noise(x * 0.05, y * 0.05) * 3 +     // Medium details
        noise(x * 0.2, y * 0.2) * 0.5;      // Fine details
      
      positions[i + 2] = height;
    }
    
    // Recompute normals for proper lighting
    geometry.computeVertexNormals();
    
    // Add vertex colors based on height
    const colors = new Float32Array(positions.length);
    for (let i = 0; i < positions.length; i += 3) {
      const height = positions[i + 2];
      const normalized = (height + 10) / 20; // Normalize to 0-1 range
      
      // Create a gradient from blue (low) to green (mid) to brown (high)
      if (normalized < 0.5) {
        // Blue to green
        colors[i] = 0;                        // R
        colors[i + 1] = normalized * 2;       // G
        colors[i + 2] = 1 - normalized * 2;   // B
      } else {
        // Green to brown
        colors[i] = (normalized - 0.5) * 2;   // R
        colors[i + 1] = 1 - (normalized - 0.5) * 2; // G
        colors[i + 2] = 0;                    // B
      }
    }
    
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    // Create mesh with vertex colors and lighting
    const material = new THREE.MeshStandardMaterial({ 
      vertexColors: true,
      wireframe: false,
      roughness: 0.8,
      metalness: 0.2
    });
    
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.rotation.x = -Math.PI / 2; // Rotate to XZ plane
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
  }
}