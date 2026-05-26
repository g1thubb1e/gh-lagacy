
// Background Stars
export const BACKGROUND_STAR_COUNT = 3000;

// Warp Effect
export const WARP_STAR_COUNT = 400;
export const WARP_SPEED_MULTIPLIER = 90;
export const WARP_STRETCH_MULTIPLIER = 15;
export const WARP_OPACITY_MAX = 0.3;
export const WARP_RADIUS_MIN = 2;
export const WARP_RADIUS_MAX = 42;
export const WARP_Z_START = -20;
export const WARP_Z_END = -170;

// Planet Scaling
export const PLANET_BASE_SCALE = 0.5;
export const PLANET_POPULARITY_DIVIDER = 180000; // Increased sensitivity (was 500k)

// Asteroid Belts (PRs)
export const PR_BELT_RADIUS = 6;
export const PR_ASTEROIDS_MIN = 5;
export const PR_ASTEROIDS_MAX = 50;
export const PR_DIVIDER = 20;

// Issue Asteroids
export const ISSUE_BELT_RADIUS = 9; // PR_BELT_RADIUS + 3
export const ISSUE_ASTEROIDS_MIN = 10;
export const ISSUE_ASTEROIDS_MAX = 60;
export const ISSUE_DIVIDER = 20;
export const MAX_PLANET_SCALE = 2.2;

// Camera
export const CAMERA_INITIAL_POS: [number, number, number] = [0, 5, 25];
export const CAMERA_TARGET: [number, number, number] = [0, 0, 0];
