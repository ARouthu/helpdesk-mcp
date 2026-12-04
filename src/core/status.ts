import type { Db } from "./db.js";

export const SERVICES = ["email", "vpn", "wifi", "printers"] as const;
export type Service = (typeof SERVICES)[number];

export interface ServiceStatus {
  service: Service;
  name: string;
  state: "operational" | "degraded" | "partial_outage" | "major_outage";
  message: string;
  updatedAt: string;
}

export async function getSystemStatus(db: Db, service?: Service): Promise<ServiceStatus[]> {
  const stmt = service
    ? db.prepare(`SELECT * FROM system_status WHERE service = ?`).bind(service)
    : db.prepare(`SELECT * FROM system_status ORDER BY service`);
  const { results } = await stmt.all<{
    service: Service;
    name: string;
    state: ServiceStatus["state"];
    message: string;
    updated_at: string;
  }>();
  return results.map((r) => ({ service: r.service, name: r.name, state: r.state, message: r.message, updatedAt: r.updated_at }));
}
