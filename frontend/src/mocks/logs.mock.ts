export type MockLogLevel = "INFO" | "WARN" | "ERROR";

export interface MockLog {
  id: string;
  timestamp: string;
  level: MockLogLevel;
  message: string;
}

export const mockLogs: MockLog[] = [
  {
    id: "log-1",
    timestamp: "14:30:01",
    level: "INFO",
    message: "Server started on port 3000",
  },
  {
    id: "log-2",
    timestamp: "14:30:02",
    level: "INFO",
    message: "Connected to database at postgres:5432",
  },
  {
    id: "log-3",
    timestamp: "14:30:05",
    level: "INFO",
    message: "Migrations applied successfully (5 tables)",
  },
  {
    id: "log-4",
    timestamp: "14:31:10",
    level: "WARN",
    message: "Slow query detected (1240ms): SELECT * FROM deployments",
  },
  {
    id: "log-5",
    timestamp: "14:32:45",
    level: "INFO",
    message: "GET /health 200 3ms",
  },
  {
    id: "log-6",
    timestamp: "14:33:12",
    level: "ERROR",
    message: "Failed to connect to external webhook endpoint: timeout",
  },
  {
    id: "log-7",
    timestamp: "14:34:00",
    level: "INFO",
    message: "GET /api/apps 200 18ms",
  },
  {
    id: "log-8",
    timestamp: "14:35:22",
    level: "INFO",
    message: "POST /api/apps/1/deploy 202 45ms",
  },
];