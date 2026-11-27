import React from "react";
import { AlertTriangle, BellPlus, ShieldAlert } from "lucide-react";

export default function CriticalAlertFeedPanel({
  alerts,
  onAlertClick,
  onSimulateEvent
}) {
  return (
    <aside className="col-stack">
      <div className="panel">
        <div className="panel-header">
          <span className="panel-bar red" />
          <h2>CRITICAL ALERT FEED</h2>
          <span className="panel-meta mono">{alerts.length} LOG</span>
        </div>

        <div className="panel-body">
          <button
            type="button"
            className="btn-tactical amber full"
            onClick={onSimulateEvent}
          >
            <BellPlus size={15} />
            + SIMULASI EVENT BARU
          </button>

          <p className="text-muted" style={{ margin: 0, fontSize: "0.75rem" }}>
            Klik kartu peringatan untuk memeriksa laporan forensik perangkat terkait.
          </p>

          <div className="alert-list">
            {alerts.length === 0 ? (
              <p className="text-muted" style={{ fontSize: "0.8rem" }}>
                Belum ada alert tercatat. Klik tombol simulasi atau jalankan analisis AI.
              </p>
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
