import React from "react";
import { AlertTriangle, ShieldAlert, ShieldCheck, Smartphone } from "lucide-react";

export default function KpiCards({ devices, connectionStatus }) {
  const totalCount = devices.length;
  const watchCount = devices.filter((d) => d.riskLevel === "WATCH").length;
  const criticalCount = devices.filter(
    (d) => d.riskLevel === "CRITICAL" && !d.isIsolated
  ).length;

  const hasData = totalCount > 0;
  const isSiaga = criticalCount > 1;

  let statusValue = "AWAITING";
  let statusSub = "NO LIVE DATA";
  let statusTone = "amber";

  if (hasData) {
    if (isSiaga) {
      statusValue = "SIAGA";
      statusSub = "ACTION REQUIRED";
      statusTone = "red";
    } else if (connectionStatus === "OFFLINE_CACHE") {
      statusValue = "CACHED";
      statusSub = "OFFLINE CACHE";
      statusTone = "amber";
    } else {
      statusValue = "SECURE";
      statusSub = connectionStatus === "LIVE" ? "LIVE OPERATIONAL" : "LOCAL DATASET";
      statusTone = "green";
    }
  }

  return (
    <section className="kpi-grid" aria-label="Ringkasan KPI Taktis">
      <article className={`kpi-card ${hasData ? "accent-blue" : ""}`}>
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
            <div className="kpi-sub mono text-muted">
              {hasData ? "TERDAFTAR AKTIF" : "NO LIVE DATA"}
            </div>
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

      <article className={`kpi-card ${watchCount > 0 ? "accent-amber" : ""}`}>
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
            <div className="kpi-sub mono text-amber">
              {hasData ? (watchCount > 0 ? "WARNING" : "CLEAR") : "AWAITING SOURCE"}
            </div>
          </div>
        </div>
      </article>

      <article className={`kpi-card accent-${criticalCount > 0 ? "red" : hasData ? "green" : "blue"}`}>
        <div className="kpi-top">
          <span className="kpi-tag mono">RUGGED</span>
          <span
            className={`mono text-${criticalCount > 0 ? "red" : hasData ? "green" : "muted"}`}
          >
            //
          </span>
        </div>
        <div className="kpi-body">
          <div
            className={`kpi-icon-box ${criticalCount > 0 ? "red" : hasData ? "green" : "blue"}`}
          >
            <ShieldAlert size={20} />
          </div>
          <div>
            <div className="kpi-title">CRITICAL THREATS</div>
            <div
              className={`kpi-value text-${criticalCount > 0 ? "red" : hasData ? "green" : "muted"}`}
            >
              {criticalCount}
            </div>
            <div
              className={`kpi-sub mono text-${criticalCount > 0 ? "red" : hasData ? "green" : "muted"}`}
            >
              {!hasData
                ? "AWAITING SOURCE"
                : criticalCount > 0
                  ? "IMMEDIATE ACTION REQUIRED"
                  : "CONTAINED"}
            </div>
          </div>
        </div>
      </article>
    </section>
  );
}
