import * as THREE from 'three';
import { PointCloud } from '../simulation/LiDARSimulator';

export interface GridCell {
  points: THREE.Vector3[];
  colors: number[];
  lastUpdated: number;
}

export class WorldMapManager {
  private worldMap = new Map<string, GridCell>();
  private trajectory: THREE.Vector3[] = [];
  private gridSize = 10; // Size of each grid cell in meters
  private maxPointsPerCell = 5000; // Limit points per cell for performance
  
  addPointCloud(position: THREE.Vector3, pointCloud: PointCloud) {
    // Add to trajectory
    this.trajectory.push(position.clone());
    
    // Group points by grid cells
    const cellGroups = new Map<string, { points: THREE.Vector3[], colors: number[] }>();
    
    pointCloud.points.forEach((point, index) => {
      const gridKey = this.getGridKey(point);
      
      if (!cellGroups.has(gridKey)) {
        cellGroups.set(gridKey, { points: [], colors: [] });
      }
      
      const group = cellGroups.get(gridKey)!;
      group.points.push(point.clone());
      
      // Add corresponding colors (3 values per point)
      const colorIndex = index * 3;
      group.colors.push(
        pointCloud.colors[colorIndex],
        pointCloud.colors[colorIndex + 1],
        pointCloud.colors[colorIndex + 2]
      );
    });
    
    // Merge with existing world map
    cellGroups.forEach((group, gridKey) => {
      if (!this.worldMap.has(gridKey)) {
        this.worldMap.set(gridKey, {
          points: group.points,
          colors: group.colors,
          lastUpdated: Date.now()
        });
      } else {
        // Merge with existing cell
        const existing = this.worldMap.get(gridKey)!;
        this.mergeCell(existing, group.points, group.colors);
      }
    });
  }
  
  private mergeCell(cell: GridCell, newPoints: THREE.Vector3[], newColors: number[]) {
    // Add new points
    cell.points.push(...newPoints);
    cell.colors.push(...newColors);
    
    // Decimate if too many points
    if (cell.points.length > this.maxPointsPerCell) {
      this.decimateCell(cell);
    }
    
    cell.lastUpdated = Date.now();
  }
  
  private decimateCell(cell: GridCell) {
    // Simple decimation: keep every nth point
    const factor = Math.ceil(cell.points.length / this.maxPointsPerCell);
    const decimatedPoints: THREE.Vector3[] = [];
    const decimatedColors: number[] = [];
    
    for (let i = 0; i < cell.points.length; i += factor) {
      decimatedPoints.push(cell.points[i]);
      
      // Colors are stored as triplets
      const colorIndex = i * 3;
      if (colorIndex < cell.colors.length) {
        decimatedColors.push(
          cell.colors[colorIndex],
          cell.colors[colorIndex + 1],
          cell.colors[colorIndex + 2]
        );
      }
    }
    
    cell.points = decimatedPoints;
    cell.colors = decimatedColors;
  }
  
  private getGridKey(position: THREE.Vector3): string {
    const gridX = Math.floor(position.x / this.gridSize);
    const gridZ = Math.floor(position.z / this.gridSize);
    return `${gridX}_${gridZ}`;
  }
  
  getWorldMap(): Map<string, GridCell> {
    return this.worldMap;
  }
  
  getTrajectory(): THREE.Vector3[] {
    return this.trajectory;
  }
  
  getAllPoints(): { points: THREE.Vector3[], colors: number[] } {
    const allPoints: THREE.Vector3[] = [];
    const allColors: number[] = [];
    
    this.worldMap.forEach(cell => {
      allPoints.push(...cell.points);
      allColors.push(...cell.colors);
    });
    
    return { points: allPoints, colors: allColors };
  }
  
  getPointCount(): number {
    let count = 0;
    this.worldMap.forEach(cell => {
      count += cell.points.length;
    });
    return count;
  }
  
  clear() {
    this.worldMap.clear();
    this.trajectory = [];
  }
}