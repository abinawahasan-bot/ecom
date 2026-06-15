import { Controller, Get, Injectable } from '@nestjs/common';

import { checkConnection } from '@ecom/db';
import { config } from '@ecom/config';

type HealthReport = {
  readonly status: 'ok' | 'degraded' | 'down';
  readonly version: string;
  readonly uptimeSeconds: number;
  readonly checks: ReadonlyArray<{
    readonly name: string;
    readonly status: 'up' | 'down';
    readonly latencyMs?: number;
    readonly error?: string;
  }>;
};

@Injectable()
export class HealthService {
  public async liveness(): Promise<HealthReport> {
    return {
      status: 'ok',
      version: config.app.version,
      uptimeSeconds: Math.round(process.uptime()),
      checks: [],
    };
  }

  public async readiness(): Promise<HealthReport> {
    const db = await checkConnection();
    const checks: HealthReport['checks'] = [
      {
        name: 'postgres',
        status: db.ok ? 'up' : 'down',
        ...(db.ok ? { latencyMs: db.latencyMs } : { error: db.error }),
      },
    ];

    const allUp = checks.every((c) => c.status === 'up');
    return {
      status: allUp ? 'ok' : 'degraded',
      version: config.app.version,
      uptimeSeconds: Math.round(process.uptime()),
      checks,
    };
  }
}

@Controller()
export class HealthController {
  public constructor(private readonly health: HealthService) {}

  @Get('healthz')
  public liveness(): Promise<HealthReport> {
    return this.health.liveness();
  }

  @Get('readyz')
  public readiness(): Promise<HealthReport> {
    return this.health.readiness();
  }
}
