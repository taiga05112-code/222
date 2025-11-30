export interface Vector {
  x: number;
  y: number;
}

export interface Ball {
  id: number;
  position: Vector;
  velocity: Vector;
  active: boolean; // If false, it's waiting at the bottom
  delay: number; // Frames to wait before launching
}

export interface Brick {
  id: number;
  col: number;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
  health: number;
  color: string;
}

export interface Item {
  id: number;
  x: number;
  y: number;
  radius: number;
  type: 'ADD_BALL';
}

export interface GameConfig {
  ballRadius: number;
  brickHeight: number;
  brickGutter: number;
  cols: number;
  speed: number;
}
