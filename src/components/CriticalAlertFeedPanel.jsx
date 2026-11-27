import React from "react";
import { AlertTriangle, BellOff, ShieldAlert } from "lucide-react";

export default function CriticalAlertFeedPanel({ alerts, onAlertClick }) {
  return (
    <aside id="section-alerts" className="col-stack col-right">
      <div className="panel">
        <div className="panel-header">
          <span className="panel-bar red" />
          <h2>CRITICAL ALERT FEED</h2>
          <span className="panel-meta mono">{alerts.length} LOG</span>
        </div>

        <div className="panel-body">
          <p className="text-muted" style={{ margin: 0, fontSize: "0.75rem" }}>
            Log peringatan aktual dari sumber data terhubung, analisis log, dan catatan tindakan IRT Diskomlekau.
          </p>

          <div className="alert-list">
            {alerts.length === 0 ? (
              <div className="empty-source-box" style={{ padding: "18px 12px" }}>
                <BellOff size={20} className="text-muted" />
                <span className="mono text-muted" style={{ fontSize: "0.74rem" }}>
                  TIDAK ADA PERINGATAN AKTIF — MENUNGGU SUMBER DATA
                </span>
              </div>
            ) : (
              alerts.map((item) => {
                const tagText =
                  item.severity === "CRITICAL"
                    ? "// CRITICAL"
                    : item.severity === "WATCH"
                      ? "// WATCH"
                      : "// IRT-OPS";
                const toneClass =
                  item.severity === "CRITICAL"
                    ? "text-red"
                    : item.severity === "WATCH"
                      ? "text-amber"
                      : "text-green";

                return (
                  <div
                    key={item.id}
                    className={`alert-card ${item.severity}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => onAlertClick(item.callsign)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onAlertClick(item.callsign);
                      }
                    }}
                  >
                    <div className="alert-top mono">
                      <span>{item.timestamp}</span>
                      {item.severity === "CRITICAL" ? (
                        <ShieldAlert size={14} className="text-red" />
                      ) : item.severity === "WATCH" ? (
                        <AlertTriangle size={14} className="text-amber" />
                      ) : null}
                    </div>
                    <div className="alert-title">{item.title}</div>
                    <div className={`alert-tag mono ${toneClass}`}>
                      {item.callsign} {tagText}
                    </div>
                    <div className="alert-detail">{item.detail}</div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
