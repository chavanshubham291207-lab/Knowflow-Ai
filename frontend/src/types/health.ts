export interface HealthStatus {
  status: 'ok' | 'degraded' | string;
  app_name: string;
  environment: string;
  database: 'connected' | 'disconnected' | string;
}
