import * as THREE from 'three';

export interface GPSData {
  latitude: number;
  longitude: number;
  altitude: number;
  localPosition: { x: number; y: number; z: number };
  heading: number;
  speed: number;
  timestamp: number;
}

export class VehicleController {
  position = new THREE.Vector3(0, 2, 0);
  velocity = new THREE.Vector3();
  speed = 5; // m/s
  heading = 0; // degrees
  
  // Movement pattern
  private time = 0;
  private movementPattern: 'circle' | 'figure8' | 'manual' = 'circle';
  private radius = 30; // radius for circular/figure8 movement
  
  update(deltaTime: number): GPSData {
    this.time += deltaTime;
    
    switch (this.movementPattern) {
      case 'circle':
        this.updateCircularMovement(deltaTime);
        break;
      case 'figure8':
        this.updateFigure8Movement(deltaTime);
        break;
      case 'manual':
        // Keyboard control would go here
        break;
    }
    
    // Keep vehicle at constant height above ground
    this.position.y = 2; // 2m above ground
    
    return this.getGPSData();
  }
  
  private updateCircularMovement(deltaTime: number) {
    // Simple circular path
    this.heading += 15 * deltaTime; // degrees per second
    if (this.heading > 360) this.heading -= 360;
    
    const angle = this.time * 0.5; // radians
    this.position.x = Math.cos(angle) * this.radius;
    this.position.z = Math.sin(angle) * this.radius;
    
    // Update velocity for smoother animation
    const nextAngle = (this.time + deltaTime) * 0.5;
    this.velocity.x = (Math.cos(nextAngle) * this.radius - this.position.x) / deltaTime;
    this.velocity.z = (Math.sin(nextAngle) * this.radius - this.position.z) / deltaTime;
  }
  
  private updateFigure8Movement(deltaTime: number) {
    // Figure-8 pattern
    const t = this.time * 0.5;
    this.position.x = Math.sin(t) * this.radius;
    this.position.z = Math.sin(t * 2) * this.radius * 0.5;
    
    // Calculate heading from velocity
    if (this.velocity.x !== 0 || this.velocity.z !== 0) {
      this.heading = Math.atan2(this.velocity.x, this.velocity.z) * 180 / Math.PI;
    }
    
    // Update velocity
    const dt = deltaTime * 0.5;
    this.velocity.x = Math.cos(t + dt) * this.radius * 0.5;
    this.velocity.z = Math.cos((t + dt) * 2) * this.radius;
  }
  
  getGPSData(): GPSData {
    return {
      latitude: 30.2672 + (this.position.z / 111000),  // Convert to GPS
      longitude: -97.7431 + (this.position.x / 111000),
      altitude: this.position.y,
      localPosition: {
        x: this.position.x,
        y: this.position.y,
        z: this.position.z
      },
      heading: this.heading,
      speed: this.speed,
      timestamp: Date.now()
    };
  }
  
  setMovementPattern(pattern: 'circle' | 'figure8' | 'manual') {
    this.movementPattern = pattern;
    this.time = 0; // Reset time when changing pattern
  }
  
  setSpeed(speed: number) {
    this.speed = Math.max(0, Math.min(20, speed)); // Clamp between 0-20 m/s
  }
}