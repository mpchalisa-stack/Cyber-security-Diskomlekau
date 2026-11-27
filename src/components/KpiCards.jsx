import React from "react";
import { AlertTriangle, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";

export default function KpiCards({ devices, offlineCache }) {
  const totalCount = devices.length;
  const watchCount = devices.filter((d) => d.riskLevel === "WATCH").length;
  const criticalCount = devices.filter(
    (d) => d.riskLevel === "CRITICAL" && !d.isIsolated
  ).length;

  const isSiaga = criticalCount > 1;
  const statusValue = isSiaga ? "SIAGA" : "SECURE";
  const statusSub = offlineCache
    ? "OFFLINE CACHE"
    : isSiaga
      ? "ACTION REQUIRED"
      : "OPERATIONAL";
  const statusTone = isSiaga ? "red" : offlineCache ? "amber" : "green";

  return (
    <section className="kpi-grid" aria-label="Ringkasan KPI Taktis">
      <article className="kpi-card accent-blue">
        <div className="kpi-top">
          <span className="kpi-tag mono">RUGGED</span>
          <span className="mono text-blue">//</span>
        </div>
        <div className="kpi-body">
          <div className="kpi-icon-box blue">
            <Smartphone size={20} />
          </div>
          <div>
            <div className="kpi-title">TOTAL DEVICES</div>
            <div className="kpi-value text-blue">{totalCount}</div>
            <div className="kpi-sub mono text-muted">DEPLOYED - RUGGED</div>
          </div>
        </div>
      </article>

      <article className={`kpi-card accent-${statusTone}`}>
        <div className="kpi-top">
          <span className="kpi-tag mono">RUGGED</span>
          <span className={`mono text-${statusTone}`}>//</span>
        </div>
        <div className="kpi-body">
          <div className={`kpi-icon-box ${statusTone}`}>
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="kpi-title">SYSTEM STATUS</div>
            <div className={`kpi-value text-${statusTone}`}>{statusValue}</div>
            <div className={`kpi-sub mono text-${statusTone}`}>{statusSub}</div>
          </div>
        </div>
      </article>

      <article className="kpi-card accent-amber">
        <div className="kpi-top">
          <span className="kpi-tag mono">RUGGED</span>
          <span className="mono text-amber">//</span>
        </div>
        <div className="kpi-body">
          <div className="kpi-icon-box amber">
            <AlertTriangle size={20} />
          </div>
          <div>
            <div className="kpi-title">ANOMALY ALERTS</div>
            <div className="kpi-value text-amber">{watchCount}</div>
            <div className="kpi-sub mono text-amber">WARNING</div>
          </div>
        </div>
      </article>

      <article className={`kpi-card accent-${criticalCount > 0 ? "red" : "green"}`}>
        <div className="kpi-top">
          <span className="kpi-tag mono">RUGGED</span>
          <span className={`mono text-${criticalCount > 0 ? "red" : "green"}`}>//</span>
        </div>
        <div className="kpi-body">
          <div className={`kpi-icon-box ${criticalCount > 0 ? "red" : "green"}`}>
            <ShieldAlert size={20} />
          </div>
          <div>
            <div className="kpi-title">CRITICAL THREATS</div>
            <div className={`kpi-value text-${criticalCount > 0 ? "red" : "green"}`}>
              {criticalCount}
            </div>
            <div
              className={`kpi-sub mono text-${criticalCount > 0 ? "red" : "green"}`}
            >
              {criticalCount > 0 ? "IMMEDIATE ACTION REQUIRED" : "CONTAINED"}
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
