import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Database,
  FileUp,
  Lock,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  X
} from "lucide-react";

const RISK_FILTERS = ["SECURE", "WATCH", "CRITICAL", "ISOLATED"];

export default function DeviceCommandPanel({
  devices,
  selectedDevice,
  checkedDeviceIds,
  selectedFilter,
  searchQuery,
  activeReport,
  isAnalyzing,
  onSearchChange,
  onFilterChange,
  onSelectDevice,
  onToggleChecked,
  onToggleSelectAllVisible,
  onClearChecked,
  onBatchIsolate,
  onBatchReEnroll,
  onRunAnalysis,
  onToggleIsolateSelected,
  onRequestLoadFile,
  onRequestConfigEndpoint
}) {
  const [rawLog, setRawLog] = useState("");
  const selectAllRef = useRef(null);

  useEffect(() => {
    setRawLog(selectedDevice?.rawLog || "");
  }, [selectedDevice?.id, selectedDevice?.rawLog]);

  const query = searchQuery.trim().toLowerCase();
  const visibleDevices = devices.filter((d) => {
    const matchesRisk = !selectedFilter || d.riskLevel === selectedFilter;
    const matchesSearch =
      !query ||
      d.callsign.toLowerCase().includes(query) ||
      d.model.toLowerCase().includes(query) ||
      d.unitCode.toLowerCase().includes(query);
    return matchesRisk && matchesSearch;
  });

  const visibleIds = visibleDevices.map((d) => d.id);
  const checkedVisibleCount = visibleIds.filter((id) => checkedDeviceIds.has(id)).length;
  const totalCheckedCount = devices.filter((d) => checkedDeviceIds.has(d.id)).length;

  useEffect(() => {
    if (!selectAllRef.current) return;
    selectAllRef.current.indeterminate =
      checkedVisibleCount > 0 && checkedVisibleCount < visibleDevices.length;
  }, [checkedVisibleCount, visibleDevices.length]);

  const accentTone =
    selectedDevice?.riskLevel === "CRITICAL"
      ? "red"
      : selectedDevice?.riskLevel === "WATCH"
        ? "amber"
        : selectedDevice?.riskLevel === "ISOLATED"
          ? "blue"
          : "green";

  return (
    <section id="section-command" className="col-stack col-center">
      <div className="panel">
        <div className="panel-header">
          <span className="panel-bar blue" />
          <h2>DEVICE COMMAND CENTER</h2>
          <span className="panel-meta mono">
            {visibleDevices.length}/{devices.length} UNIT
          </span>
        </div>

        <div className="panel-body">
          <div className="toolbar-row">
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="search"
                className="tactical-input search-input"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Cari callsign, model, atau unit..."
                aria-label="Cari callsign, model, atau unit"
              />
            </div>
          </div>

          <div className="filter-bar" role="group" aria-label="Filter Tingkat Risiko">
            <button
              type="button"
              className={`filter-chip mono ${selectedFilter === null ? "active" : ""}`}
              onClick={() => onFilterChange(null)}
            >
              SEMUA ({devices.length})
            </button>
            {RISK_FILTERS.map((level) => {
              const count = devices.filter((d) => d.riskLevel === level).length;
              return (
                <button
                  key={level}
                  type="button"
                  className={`filter-chip mono ${selectedFilter === level ? "active" : ""}`}
                  onClick={() => onFilterChange(selectedFilter === level ? null : level)}
                >
                  {level} ({count})
                </button>
              );
            })}
          </div>

          {totalCheckedCount > 0 && (
            <div className="batch-bar" role="region" aria-label="Aksi Massal Perangkat">
              <div className="batch-bar-head">
                <div className="batch-bar-title">
                  <span className="batch-badge mono">{totalCheckedCount} DIPILIH</span>
                  <span className="mono" style={{ fontSize: "0.72rem", fontWeight: 700 }}>
                    AKSI MASSAL PERANGKAT
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-clear"
                  onClick={onClearChecked}
                  aria-label="Batalkan pilihan perangkat"
                  title="Batalkan pilihan"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="btn-row">
                <button
                  type="button"
                  className="btn-tactical red"
                  onClick={onBatchIsolate}
                >
                  <Lock size={15} />
                  ISOLASI MASSAL ({totalCheckedCount})
                </button>
                <button
                  type="button"
                  className="btn-tactical green"
                  onClick={onBatchReEnroll}
                >
                  <RefreshCw size={15} />
                  RE-ENROLL MDM ({totalCheckedCount})
                </button>
              </div>
            </div>
          )}

          {devices.length === 0 ? (
            <div className="empty-source-box">
              <Database size={26} className="text-amber" />
              <div className="empty-source-title mono">
                NO LIVE DATA / AWAITING SOURCE
              </div>
              <p className="text-muted" style={{ margin: 0, fontSize: "0.82rem", maxWidth: "460px" }}>
                Belum ada sumber telemetri aktif. Hubungkan URL Endpoint API/JSON nyata atau muat berkas JSON/logcat perangkat untuk memulai pemantauan.
              </p>
              <div className="btn-row" style={{ marginTop: "4px" }}>
                <button
                  type="button"
                  className="btn-tactical blue"
                  onClick={onRequestConfigEndpoint}
                >
                  <Database size={15} />
                  ATUR URL ENDPOINT
                </button>
                <button
                  type="button"
                  className="btn-tactical green"
                  onClick={onRequestLoadFile}
                >
                  <FileUp size={15} />
                  MUAT FILE JSON / LOG
                </button>
              </div>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="device-table">
                <thead>
                  <tr>
                    <th className="col-check">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        className="tactical-checkbox"
                        checked={
                          visibleDevices.length > 0 &&
                          checkedVisibleCount === visibleDevices.length
                        }
                        disabled={visibleDevices.length === 0}
                        onChange={() => onToggleSelectAllVisible(visibleIds)}
                        aria-label="Pilih semua perangkat yang tampil"
                      />
                    </th>
                    <th className="mono">CALLSIGN</th>
                    <th className="mono">MODEL</th>
                    <th className="mono">LAST SYNC</th>
                    <th className="mono">BACKGROUND DATA (MB)</th>
                    <th className="mono">RISK LEVEL</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleDevices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-muted">
                        Tidak ada perangkat yang sesuai dengan filter atau pencarian saat ini.
                      </td>
                    </tr>
                  ) : (
                    visibleDevices.map((dev) => {
                      const isSelected = dev.id === selectedDevice?.id;
                      const isChecked = checkedDeviceIds.has(dev.id);
                      const callsignTone =
                        dev.riskLevel === "CRITICAL"
                          ? "text-red"
                          : dev.riskLevel === "WATCH"
                            ? "text-amber"
                            : dev.riskLevel === "ISOLATED"
                              ? "text-blue"
                              : "";
                      return (
                        <tr
                          key={dev.id}
                          className={`${isChecked ? "checked" : ""} ${isSelected ? "selected" : ""}`}
                          onClick={() => onSelectDevice(dev.id)}
                        >
                          <td
                            className="col-check"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleChecked(dev.id);
                            }}
                          >
                            <input
                              type="checkbox"
                              className="tactical-checkbox"
                              checked={isChecked}
                              onChange={() => {}}
                              aria-label={`Pilih ${dev.callsign}`}
                            />
                          </td>
                          <td>
                            <strong className={`mono ${callsignTone}`}>{dev.callsign}</strong>
                          </td>
                          <td>{dev.model}</td>
                          <td className="mono text-muted">{dev.lastSync}</td>
                          <td
                            className={`mono ${
                              dev.backgroundDataMb > 300 ? "text-amber" : ""
                            }`}
                          >
                            {dev.backgroundDataMb} MB
                          </td>
                          <td>
                            <span className={`risk-badge mono risk-${dev.riskLevel}`}>
                              {dev.riskLevel}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div id="section-forensic" className="panel">
        <div className="panel-header">
          <span className={`panel-bar ${accentTone === "amber" ? "amber" : accentTone}`} />
          <h2>AI FORENSIC REPORT (INDONESIAN)</h2>
          <span className="panel-meta mono">
            {activeReport ? activeReport.aiModel : "MENUNGGU DATA"}
          </span>
        </div>

        <div className="panel-body">
          {!selectedDevice ? (
            <div className="empty-source-box" style={{ padding: "18px 14px" }}>
              <span className="mono text-muted" style={{ fontSize: "0.78rem" }}>
                {devices.length === 0
                  ? "NO LIVE DATA — Muat sumber data terlebih dahulu lalu pilih perangkat untuk melihat laporan forensik."
                  : "Pilih salah satu perangkat pada tabel di atas untuk melihat laporan forensik AI."}
              </span>
            </div>
          ) : (
            <>
              <div className="selected-device-banner">
                <div>
                  <h3 className={`text-${accentTone}`}>
                    {selectedDevice.callsign} • {selectedDevice.model}
                  </h3>
                  <span className="mono text-muted" style={{ fontSize: "0.72rem" }}>
                    UNIT: {selectedDevice.unitCode} | OS: {selectedDevice.osVersion}
                  </span>
                </div>
                <span className={`score-pill mono text-${accentTone}`}>
                  SKOR ANCAMAN: {activeReport ? `${activeReport.threatScore}/100` : "-"}
                </span>
              </div>

              <div className="field-group">
                <label className="field-label mono" htmlFor="forensicLogInput">
                  LOG TELEMETRI / LOGCAT PERANGKAT AKTUAL
                </label>
                <textarea
                  id="forensicLogInput"
                  className="tactical-textarea mono"
                  rows={3}
                  value={rawLog}
                  onChange={(e) => setRawLog(e.target.value)}
                  placeholder="Tempel logcat / payload telemetri perangkat nyata untuk dianalisis..."
                />
              </div>

              <div className="btn-row">
                <button
                  type="button"
                  className="btn-tactical blue"
                  onClick={() => onRunAnalysis(selectedDevice, rawLog)}
                  disabled={isAnalyzing || !rawLog.trim()}
                >
                  <Cpu size={15} />
                  {isAnalyzing ? "MENGANALISIS LOG..." : "ANALISIS LOG PERANGKAT"}
                </button>
                <button
                  type="button"
                  className={`btn-tactical ${selectedDevice.isIsolated ? "green" : "red"}`}
                  onClick={onToggleIsolateSelected}
                >
                  {selectedDevice.isIsolated ? (
                    <CheckCircle2 size={15} />
                  ) : (
                    <Lock size={15} />
                  )}
                  {selectedDevice.isIsolated
                    ? "PULIHKAN KONEKSI"
                    : "ISOLASI PERANGKAT / KIRIM IRT"}
                </button>
              </div>

              {activeReport && (
                <div className="forensic-grid">
                  <div className="forensic-box">
                    <div className="forensic-box-title mono">
                      <Shield size={13} className="text-blue" />
                      DETEKSI PENYADAPAN &amp; BACKDOOR
                    </div>
                    <p>{activeReport.wiretapBackdoorStatus}</p>
                  </div>

                  <div className="forensic-box">
                    <div className="forensic-box-title mono">
                      <Shield size={13} className="text-amber" />
                      ANOMALI TRAFIK &amp; TRANSAKSI OTP
                    </div>
                    <p>{activeReport.trafficOtpAnomalyStatus}</p>
                  </div>

                  <div className="forensic-box">
                    <div className="forensic-box-title mono">
                      <Shield size={13} className="text-green" />
                      STATUS FILTER PRIVASI
                    </div>
                    <p>{activeReport.privacyFilterStatus}</p>
                  </div>

                  <div className="forensic-box highlight">
                    <div className="forensic-box-title mono">
                      <Sparkles size={13} className={`text-${accentTone}`} />
                      REKOMENDASI TINDAKAN IRT DISKOMLEKAU
                    </div>
                    <p>{activeReport.irtRecommendation}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
