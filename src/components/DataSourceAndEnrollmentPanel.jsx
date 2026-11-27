import React, { useRef, useState } from "react";
import {
  Database,
  Download,
  FileUp,
  PlusCircle,
  RefreshCw,
  Trash2
} from "lucide-react";

export default function DataSourceAndEnrollmentPanel({
  endpointUrl,
  autoPollSec,
  isFetching,
  lastSyncAt,
  sourceLabel,
  mdmServerUrl,
  mdmToken,
  devicesCount,
  settings,
  endpointInputRef,
  onEndpointUrlChange,
  onAutoPollChange,
  onSyncEndpoint,
  onFilesSelected,
  onMdmConfigChange,
  onUpdateSettings,
  onExportWorkspaceJson,
  onClearLocalCache,
  onOpenEnrollModal
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      onFilesSelected(e.dataTransfer.files);
    }
  };

  return (
    <aside id="section-source" className="col-stack col-left">
      <div className="panel">
        <div className="panel-header">
          <span className="panel-bar blue" />
          <h2>DATA SOURCE &amp; INGESTION</h2>
          <span className="panel-meta mono">REAL DATA</span>
        </div>

        <div className="panel-body">
          <div className="field-group">
            <label className="field-label mono" htmlFor="endpointUrlInput">
              URL ENDPOINT API / FEED JSON
            </label>
            <input
              ref={endpointInputRef}
              id="endpointUrlInput"
              type="url"
              className="tactical-input mono"
              value={endpointUrl}
              onChange={(e) => onEndpointUrlChange(e.target.value)}
              placeholder="https://domain-anda/api/devices.json"
            />
          </div>

          <div className="field-group">
            <label className="field-label mono" htmlFor="autoPollSelect">
              INTERVAL SINKRONISASI OTOMATIS
            </label>
            <select
              id="autoPollSelect"
              className="tactical-select mono"
              value={autoPollSec}
              onChange={(e) => onAutoPollChange(Number(e.target.value))}
            >
              <option value={0}>Manual (On-Demand)</option>
              <option value={15}>Setiap 15 detik</option>
              <option value={30}>Setiap 30 detik</option>
              <option value={60}>Setiap 60 detik</option>
            </select>
          </div>

          <button
            type="button"
            className="btn-tactical blue full"
            onClick={onSyncEndpoint}
            disabled={isFetching || !endpointUrl.trim()}
          >
            <RefreshCw size={15} />
            {isFetching ? "MENGAMBIL DATA..." : "HUBUNGKAN & SINKRONISASI"}
          </button>

          <div
            className={`dropzone ${isDragging ? "dragging" : ""}`}
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <FileUp size={20} className="text-blue" />
            <span style={{ fontSize: "0.78rem", fontWeight: 700 }}>
              UNGGAH / MUAT FILE JSON ATAU LOG NYATA
            </span>
            <span className="mono text-muted" style={{ fontSize: "0.68rem" }}>
              Mendukung .json, .ndjson, .log, .txt
            </span>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.ndjson,.log,.txt,application/json,text/plain"
              multiple
              hidden
              onChange={(e) => {
                if (e.target.files?.length) {
                  onFilesSelected(e.target.files);
                  e.target.value = "";
                }
              }}
            />
          </div>

          <div className="status-kv mono">
            <span className="text-muted">SUMBER AKTIF:</span>
            <span className={sourceLabel ? "text-green" : "text-amber"}>
              {sourceLabel || "BELUM ADA"}
            </span>
          </div>
          <div className="status-kv mono">
            <span className="text-muted">SINKRON TERAKHIR:</span>
            <span>{lastSyncAt || "-"}</span>
          </div>

          <div className="btn-row">
            <button
              type="button"
              className="btn-tactical green"
              onClick={onExportWorkspaceJson}
              disabled={devicesCount === 0}
            >
              <Download size={14} />
              EKSPOR .JSON
            </button>
            <button
              type="button"
              className="btn-tactical red"
              onClick={onClearLocalCache}
              disabled={devicesCount === 0 && !sourceLabel}
            >
              <Trash2 size={14} />
              HAPUS CACHE
            </button>
          </div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-bar green" />
          <h2>CLIENT ENROLLMENT &amp; MDM</h2>
          <span className="panel-meta mono">{devicesCount} UNIT</span>
        </div>

        <div className="panel-body">
          <div className="field-group">
            <label className="field-label mono" htmlFor="mdmServerInput">
              URL SERVER MDM AKTUAL
            </label>
            <input
              id="mdmServerInput"
              type="url"
              className="tactical-input mono"
              value={mdmServerUrl}
              onChange={(e) => onMdmConfigChange({ mdmServerUrl: e.target.value, mdmToken })}
              placeholder="https://mdm.diskomlekau.internal"
            />
          </div>

          <div className="field-group">
            <label className="field-label mono" htmlFor="mdmTokenInput">
              TOKEN PROFIL MDM AKTUAL
            </label>
            <input
              id="mdmTokenInput"
              type="text"
              className="tactical-input mono"
              value={mdmToken}
              onChange={(e) => onMdmConfigChange({ mdmServerUrl, mdmToken: e.target.value })}
              placeholder="Belum ada token MDM aktif"
            />
          </div>

          <div className="status-kv mono">
            <span className="text-muted">STATUS TOKEN MDM:</span>
            <span className={mdmToken ? "text-green" : "text-muted"}>
              {mdmToken ? "TERKONFIGURASI" : "MENUNGGU SUMBER"}
            </span>
          </div>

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
            <span className="toggle-label">ZERO-TOUCH ENROLLMENT</span>
            <span className={`tactical-switch ${settings.enrollment ? "on" : ""}`} />
          </div>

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
            <PlusCircle size={15} />
            DAFTARKAN UNIT NYATA
          </button>

          <div className="status-kv mono" style={{ fontSize: "0.68rem" }}>
            <Database size={13} className="text-blue" />
            <span className="text-muted">Cache Offline: IndexedDB + LocalStorage</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
