export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  density: number;
  pressure: number;
  fx: number;
  fy: number;
}

export interface BoundaryMaterial {
  restitution: number;
  adhesion: number;
}

export interface BoundaryMaterials {
  top: BoundaryMaterial;
  bottom: BoundaryMaterial;
  left: BoundaryMaterial;
  right: BoundaryMaterial;
}

export type BoundarySide = 'top' | 'bottom' | 'left' | 'right';

export interface SimParams {
  gravity: number;
  viscosity: number;
  restDensity: number;
  gasConstant: number;
  smoothingRadius: number;
  particleMass: number;
  dt: number;
  damping: number;
  boundaryStiffness: number;
  boundaries: BoundaryMaterials;
}

export interface Preset {
  name: string;
  label: string;
  description: string;
  params: Partial<SimParams>;
  particleCount: number;
  initialConfig: 'dam' | 'drop' | 'fountain' | 'wave';
}
