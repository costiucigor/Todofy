export interface Spring {
  value: number;
  velocity: number;
  target: number;
}

export interface SpringConfig {
  stiffness: number;
  damping: number;
}

export const createSpring = (value: number, velocity = 0): Spring => ({ value, velocity, target: value });

// Semi-implicit Euler; `dt` in seconds, split into small steps so long frames stay stable
export const stepSpring = (spring: Spring, dt: number, { stiffness, damping }: SpringConfig) => {
  const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
  const h = dt / steps;
  for (let i = 0; i < steps; i++) {
    const force = -stiffness * (spring.value - spring.target) - damping * spring.velocity;
    spring.velocity += force * h;
    spring.value += spring.velocity * h;
  }
};

export const isSettled = (spring: Spring, epsilon = 0.001) =>
  Math.abs(spring.value - spring.target) < epsilon && Math.abs(spring.velocity) < epsilon;
