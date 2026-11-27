import React, { useEffect, useRef, useState } from "react";
import { Download, PlusCircle, QrCode, RefreshCw } from "lucide-react";

function buildQrMatrix(seedStr) {
  const size = 15;
  const fixed = [
    "11111110",
    "10000010",
    "10111010",
    "10111010",
    "10111010",
    "10000010",
    "11111110"
  ];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  const rows = [];
  for (let r = 0; r < size; r += 1) {
    let row = "";
    for (let c = 0; c < size; c += 1) {
      if (r < 7 && c < 8) {
        row += fixed[r][c];
      } else if (r < 7 && c >= size - 7) {
        row += fixed[r][c - (size - 7)];
      } else if (r >= size - 7 && c < 7) {
        row += fixed[r - (size - 7)][c];
      } else {
        hash ^= (r * 31 + c * 17) & 0xff;
        hash = Math.imul(hash, 16777619);
        row += (hash >>> 0) % 2 === 0 ? "1" : "0";
      }
    }
    rows.push(row);
  }
  return rows;
}

export default function ClientEnrollmentPanel({
  settings,
  onUpdateSettings,
  onDownloadProfile,
  onOpenEnrollModal,
  onQrSimulated
}) {
  const canvasRef = useRef(null);
  const [qrSeed, setQrSeed] = useState("DKM-MOSFAD-AES256-01");
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const matrix = buildQrMatrix(qrSeed);
    const cell = canvas.width / matrix.length;
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#0f172a";
    matrix.forEach((row, r) => {
      [...row].forEach((bit, c) => {
        if (bit === "1") {
          ctx.fillRect(c * cell, r * cell, Math.ceil(cell), Math.ceil(cell));
        }
      });
    });
  }, [qrSeed]);

  const handleTriggerQrScan = () => {
    setIsScanning(true);
    const nextToken = `DKM-MOSFAD-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setTimeout(() => {
      setQrSeed(nextToken);
      setIsScanning(false);
      onQrSimulated(nextToken);
    }, 950);
  };

  return (
    <aside className="col-stack">
      <div className="panel">
        <div className="panel-header">
          <span className="panel-bar green" />
          <h2>CLIENT ENROLLMENT</h2>
          <span className="panel-meta mono">MDM</span>
        </div>

        <div className="panel-body">
          <p className="text-muted" style={{ margin: 0, fontSize: "0.82rem" }}>
            MDM management profile installation
          </p>

          <div className="btn-row">
            <button
              type="button"
              className="btn-tactical green"
              onClick={() => onDownloadProfile("json")}
            >
              <Download size={15} />
              DOWNLOAD PROFILE (.JSON)
            </button>
            <button
              type="button"
              className="btn-tactical blue"
              onClick={() => onDownloadProfile("mobileconfig")}
            >
              <Download size={15} />
              .MOBILECONFIG
            </button>
          </div>

          <div className="qr-header">
            <span>ZERO-TOUCH QR TOKEN</span>
            <span className="mono text-green">AES-256</span>
          </div>

          <div className="qr-frame">
            <canvas
              ref={canvasRef}
              width={176}
              height={176}
              aria-label="QR Code Enrollment Diskomlekau"
            />
            {isScanning && <div className="qr-laser" />}
          </div>

          <div className="qr-token-pill mono">TOKEN: {qrSeed}</div>

          <button
            type="button"
            className="btn-tactical blue full"
            onClick={handleTriggerQrScan}
            disabled={isScanning}
          >
            {isScanning ? <RefreshCw size={15} /> : <QrCode size={15} />}
            {isScanning ? "MEMINDAI TOKEN QR..." : "SIMULASI SCAN QR CODE"}
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-bar blue" />
          <h2>ZERO-TOUCH / AUTOMATIC</h2>
        </div>

        <div className="panel-body">
          <div
            role="switch"
            aria-checked={settings.enrollment}
            tabIndex={0}
            className="toggle-row"
            onClick={() =>
              onUpdateSettings({ ...settings, enrollment: !settings.enrollment })
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onUpdateSettings({ ...settings, enrollment: !settings.enrollment });
              }
            }}
          >
            <span className="toggle-label">ENROLLMENT</span>
            <span className={`tactical-switch ${settings.enrollment ? "on" : ""}`} />
          </div>
          <p className="caption mono">
            AUTOMATIC ENROLLMENT TO GRANT SYSTEM MANAGEMENT PERMISSIONS
          </p>

          <div
            role="switch"
            aria-checked={settings.allowMgmt}
            tabIndex={0}
            className="toggle-row"
            onClick={() =>
              onUpdateSettings({ ...settings, allowMgmt: !settings.allowMgmt })
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onUpdateSettings({ ...settings, allowMgmt: !settings.allowMgmt });
              }
            }}
          >
            <span className="toggle-label">ALLOW DEVICE MGMT</span>
            <span className={`tactical-switch ${settings.allowMgmt ? "on" : ""}`} />
          </div>

          <div
            role="switch"
            aria-checked={settings.autoJoin}
            tabIndex={0}
            className="toggle-row"
            onClick={() =>
              onUpdateSettings({ ...settings, autoJoin: !settings.autoJoin })
            }
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onUpdateSettings({ ...settings, autoJoin: !settings.autoJoin });
              }
            }}
          >
            <span className="toggle-label">AUTOMATIC JOIN</span>
            <span className={`tactical-switch ${settings.autoJoin ? "on" : ""}`} />
          </div>

          <button
            type="button"
            className="btn-tactical green full"
            onClick={onOpenEnrollModal}
          >
            <PlusCircle size={16} />
            ENROLL NEW CLIENT
          </button>
        </div>
      </div>
    </aside>
  );
}
