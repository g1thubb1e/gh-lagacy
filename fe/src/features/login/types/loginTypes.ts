// src/features/login/loginTypes.ts
export interface Star {
  x: number;
  y: number;
  r: number;
  o: number;
  phase: number;
  speed: number;
  color: string;
}

export interface Step {
  msg: string;
  done: string;
}
