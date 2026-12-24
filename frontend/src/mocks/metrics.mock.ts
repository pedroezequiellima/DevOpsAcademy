export interface MockMetricPoint {
  time: string;
  cpu: number;
  memory: number;
}

export interface MockMetrics {
  currentCpu: number;
  currentMemory: number;
  cpuLimit: number;
  memoryLimit: number;
  history: MockMetricPoint[];
}

export const mockMetrics: MockMetrics = {
  currentCpu: 42,
  currentMemory: 318,
  cpuLimit: 100,
  memoryLimit: 512,
  history: [
    { time: "14:20", cpu: 35, memory: 280 },
    { time: "14:22", cpu: 38, memory: 290 },
    { time: "14:24", cpu: 41, memory: 302 },
    { time: "14:26", cpu: 39, memory: 298 },
    { time: "14:28", cpu: 44, memory: 310 },
    { time: "14:30", cpu: 42, memory: 318 },
    { time: "14:32", cpu: 47, memory: 325 },
    { time: "14:34", cpu: 43, memory: 320 },
    { time: "14:36", cpu: 40, memory: 315 },
    { time: "14:38", cpu: 42, memory: 318 },
  ],
};