import React, { useEffect, useMemo, useRef, useState } from "react";
import TopBar from "./components/TopBar.jsx";
import KpiCards from "./components/KpiCards.jsx";
import ClientEnrollmentPanel from "./components/ClientEnrollmentPanel.jsx";
import DeviceCommandPanel from "./components/DeviceCommandPanel.jsx";
import CriticalAlertFeedPanel from "./components/CriticalAlertFeedPanel.jsx";
import {
  DEFAULT_ALERTS,
  DEFAULT_DEVICES,
  SIMULATED_EVENT_TEMPLATES,
  analyzeDeviceLogLocal
} from "./data/mosfadData.js";

const STORAGE_KEY = "mosfad_diskomlekau_react_v1";

function buildInitialReports(devices) {
  const map = {};
  devices.forEach((dev) => {
    map[dev.id] = analyzeDeviceLogLocal(dev, dev.defaultLog);
  });
  return map;
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const devices =
        Array.isArray(parsed.devices) && parsed.devices.length > 0
          ? parsed.devices
          : DEFAULT_DEVICES;
      return {
        offlineCache: Boolean(parsed.offlineCache),
        devices,
        alerts: Array.isArray(parsed.alerts) ? parsed.alerts : DEFAULT_ALERTS,
        selectedDeviceId: parsed.selectedDeviceId || devices[1]?.id || devices[0].id,
        settings: parsed.settings || {
          enrollment: true,
          allowMgmt: true,
          autoJoin: true
        },
        reportsByDevice: parsed.reportsByDevice || buildInitialReports(devices)
      };
    }
  } catch (_) {}

  return {
    offlineCache: typeof navigator !== "undefined" ? !navigator.onLine : false,
    devices: DEFAULT_DEVICES,
    alerts: DEFAULT_ALERTS,
    selectedDeviceId: DEFAULT_DEVICES[1].id,
    settings: { enrollment: true, allowMgmt: true, autoJoin: true },
    reportsByDevice: buildInitialReports(DEFAULT_DEVICES)
  };
}

function clockNow() {
  return new Date().toTimeString().slice(0, 8);
}

function syncStampNow() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${dd}/${hh}:${mm} ARD`;
}

export default function App() {
  const [state, setState] = useState(() => loadPersistedState());
  const [selectedFilter, setSelectedFilter] = useState(null);
  const [checkedDeviceIds, setCheckedDeviceIds] = useState(() => new Set());
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [newCallsign, setNewCallsign] = useState("FALCON-08");
  const [newModel, setNewModel] = useState("XCover7 Tactical");
  const [newUnit, setNewUnit] = useState("DISKOMLEKAU-OPS");

  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  });

  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);
  const simCursorRef = useRef(0);

  const notify = (msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 3800);
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }, [state]);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandalone(true);
      notify("MOSFAD Diskomlekau berhasil diinstal ke perangkat sebagai PWA.");
    };
    const onOnline = () => {
      setState((prev) => ({ ...prev, offlineCache: false }));
      notify("Koneksi aktif — Tactical Link kembali ONLINE.");
    };
    const onOffline = () => {
      setState((prev) => ({ ...prev, offlineCache: true }));
      notify("Koneksi terputus — Beralih ke mode Offline Cache.");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const selectedDevice = useMemo(
    () =>
      state.devices.find((d) => d.id === state.selectedDeviceId) ||
      state.devices[0] ||
      null,
    [state.devices, state.selectedDeviceId]
  );

  const activeReport = useMemo(() => {
    if (!selectedDevice) return null;
    return (
      state.reportsByDevice[selectedDevice.id] ||
      analyzeDeviceLogLocal(selectedDevice, selectedDevice.defaultLog)
    );
  }, [selectedDevice, state.reportsByDevice]);

  const handleToggleTacticalLink = () => {
    setState((prev) => {
      const nextOffline = !prev.offlineCache;
      notify(
        nextOffline
          ? "Mode OFFLINE CACHE aktif — Menggunakan cache lokal & mesin forensik internal."
          : "TACTICAL LINK: ACTIVE — Siap sinkronisasi telemetri."
      );
      return { ...prev, offlineCache: nextOffline };
    });
  };

  const handleInstallClick = async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const result = await deferredInstallPrompt.userChoice;
      setDeferredInstallPrompt(null);
      if (result?.outcome === "accepted") {
        notify("Menginstal MOSFAD ke layar utama...");
      }
      return;
    }
    setShowInstallGuide(true);
  };

  const handleDownloadProfile = (format) => {
    const isJson = format === "json";
    const content = isJson
      ? JSON.stringify(
          {
            profileName: "MOSFAD-DISKOMLEKAU-MDM-TACTICAL",
            organization: "Diskomlekau Cyber & Forensic Command",
            zeroTouch: state.settings,
            generatedAt: new Date().toISOString()
          },
          null,
          2
        )
      : `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n  <key>PayloadDisplayName</key>\n  <string>MOSFAD Diskomlekau Tactical MDM</string>\n  <key>ZeroTouchEnrollment</key>\n  <${state.settings.enrollment}/>\n  <key>AllowDeviceManagement</key>\n  <${state.settings.allowMgmt}/>\n  <key>AutomaticJoin</key>\n  <${state.settings.autoJoin}/>\n</dict>\n</plist>`;

    const blob = new Blob([content], {
      type: isJson ? "application/json" : "application/x-apple-aspen-config"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mosfad-diskomlekau-mdm.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Profil MDM (.${format}) berhasil diunduh.`);
  };

  const handleEnrollSubmit = (e) => {
    e.preventDefault();
    const callsign = newCallsign.trim().toUpperCase() || "FALCON-08";
    const model = newModel.trim() || "XCover7 Tactical";
    const unitCode = newUnit.trim() || "DISKOMLEKAU-OPS";

    const newDev = {
      id: `dev-${Date.now()}`,
      callsign,
      model,
      lastSync: syncStampNow(),
      backgroundDataMb: 0,
      riskLevel: "SECURE",
      unitCode,
      osVersion: "Android 15 Hardened",
      isIsolated: false,
      defaultLog: `enrollment=ZERO_TOUCH unit=${unitCode} selinux=ENFORCING`
    };
    const report = analyzeDeviceLogLocal(newDev, newDev.defaultLog);
    const newAlert = {
      id: `alt-${Date.now()}`,
      timestamp: clockNow(),
      title: "CLIENT ENROLLED",
      callsign,
      severity: "OPERATIONAL",
      detail: `Perangkat ${model} berhasil didaftarkan via Zero-Touch MDM.`
    };

    setState((prev) => ({
      ...prev,
      devices: [newDev, ...prev.devices],
      alerts: [newAlert, ...prev.alerts],
      selectedDeviceId: newDev.id,
      reportsByDevice: { ...prev.reportsByDevice, [newDev.id]: report }
    }));
    setShowEnrollModal(false);
    notify(`Perangkat ${callsign} berhasil di-enroll ke MOSFAD.`);
  };

  const handleRunAnalysis = async (device, rawLog) => {
    const cleanLog = (rawLog || "").trim();
    if (!cleanLog) {
      notify("Masukkan log telemetri perangkat terlebih dahulu.");
      return;
    }

    setIsAnalyzing(true);
    let report = null;

    if (!state.offlineCache) {
      try {
        const res = await fetch("/api/analyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            callsign: device.callsign,
            model: device.model,
            backgroundDataMb: device.backgroundDataMb,
            lastSync: device.lastSync,
            unitCode: device.unitCode,
            osVersion: device.osVersion,
            rawLog: cleanLog
          })
        });
        if (res.ok) {
          const data = await res.json();
          report = {
            ...data,
            deviceId: device.id,
            generatedAt: clockNow()
          };
        }
      } catch (_) {
        // Fallback smoothly to built-in Indonesian forensic engine
      }
    }

    if (!report) {
      report = analyzeDeviceLogLocal(device, cleanLog);
    }

    const stamp = syncStampNow();
    setState((prev) => {
      const updatedDevices = prev.devices.map((d) =>
        d.id === device.id
          ? {
              ...d,
              lastSync: stamp,
              lastAnalyzedLog: cleanLog,
              riskLevel: d.isIsolated ? "ISOLATED" : report.riskLevel
            }
          : d
      );
      const shouldLog = report.riskLevel === "CRITICAL" || report.riskLevel === "WATCH";
      const nextAlerts = shouldLog
        ? [
            {
              id: `alt-${Date.now()}`,
              timestamp: clockNow(),
              title: report.alertTitle || "FORENSIC ALERT",
              callsign: device.callsign,
              severity: report.riskLevel,
              detail: report.alertDetail || report.irtRecommendation
            },
            ...prev.alerts
          ]
        : prev.alerts;

      return {
        ...prev,
        devices: updatedDevices,
        alerts: nextAlerts,
        reportsByDevice: { ...prev.reportsByDevice, [device.id]: report }
      };
    });

    setIsAnalyzing(false);
    notify(`Laporan forensik ${device.callsign} (${report.aiModel}) diperbarui.`);
  };

  const handleToggleIsolateSelected = () => {
    if (!selectedDevice) return;
    const willIsolate = !selectedDevice.isIsolated;
    const stamp = syncStampNow();

    setState((prev) => {
      const updatedDevices = prev.devices.map((d) => {
        if (d.id !== selectedDevice.id) return d;
        const nextDev = willIsolate
          ? { ...d, isIsolated: true, riskLevel: "ISOLATED", lastSync: stamp }
          : {
              ...d,
              isIsolated: false,
              riskLevel: "SECURE",
              backgroundDataMb: 36,
              lastSync: stamp
            };
        return nextDev;
      });
      const updatedTarget = updatedDevices.find((d) => d.id === selectedDevice.id);
      const nextReport = analyzeDeviceLogLocal(
        updatedTarget,
        updatedTarget.lastAnalyzedLog || updatedTarget.defaultLog
      );
      const newAlert = {
        id: `alt-${Date.now()}`,
        timestamp: clockNow(),
        title: willIsolate ? "IRT ISOLATION SENT" : "DEVICE RESTORED",
        callsign: selectedDevice.callsign,
        severity: "OPERATIONAL",
        detail: willIsolate
          ? "Tim IRT Diskomlekau dikirim; jaringan perangkat diisolasi penuh."
          : "Karantina perangkat dicabut setelah verifikasi MDM bersih."
      };
      return {
        ...prev,
        devices: updatedDevices,
        alerts: [newAlert, ...prev.alerts],
        reportsByDevice: { ...prev.reportsByDevice, [selectedDevice.id]: nextReport }
      };
    });

    notify(
      willIsolate
        ? `Perintah isolasi & pengiriman Tim IRT untuk ${selectedDevice.callsign} aktif.`
        : `Koneksi ${selectedDevice.callsign} dipulihkan ke status SECURE.`
    );
  };

  const handleToggleChecked = (deviceId) => {
    setCheckedDeviceIds((prev) => {
      const next = new Set(prev);
      if (next.has(deviceId)) next.delete(deviceId);
      else next.add(deviceId);
      return next;
    });
  };

  const handleToggleSelectAllVisible = (visibleIds) => {
    if (visibleIds.length === 0) return;
    setCheckedDeviceIds((prev) => {
      const next = new Set(prev);
      const allSelected = visibleIds.every((id) => next.has(id));
      if (allSelected) {
        visibleIds.forEach((id) => next.delete(id));
      } else {
        visibleIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const handleBatchIsolate = () => {
    const targets = state.devices.filter((d) => checkedDeviceIds.has(d.id));
    if (targets.length === 0) return;

    const stamp = syncStampNow();
    const nowTime = clockNow();
    const newlyIsolated = targets.filter((d) => !d.isIsolated);

    setState((prev) => {
      const nextReports = { ...prev.reportsByDevice };
      const updatedDevices = prev.devices.map((d) => {
        if (!checkedDeviceIds.has(d.id)) return d;
        const nextDev = { ...d, isIsolated: true, riskLevel: "ISOLATED", lastSync: stamp };
        nextReports[d.id] = analyzeDeviceLogLocal(
          nextDev,
          nextDev.lastAnalyzedLog || nextDev.defaultLog
        );
        return nextDev;
      });
      const newAlerts = newlyIsolated.map((d, idx) => ({
        id: `alt-${Date.now()}-${idx}`,
        timestamp: nowTime,
        title: "BATCH IRT ISOLATION",
        callsign: d.callsign,
        severity: "OPERATIONAL",
        detail: "Isolasi massal aktif; Tim IRT Diskomlekau dikirim dan akses jaringan diputus."
      }));
      return {
        ...prev,
        devices: updatedDevices,
        alerts: [...newAlerts, ...prev.alerts],
        reportsByDevice: nextReports
      };
    });

    setCheckedDeviceIds(new Set());
    notify(
      newlyIsolated.length > 0
        ? `${newlyIsolated.length} perangkat diisolasi massal & Tim IRT dikirim.`
        : `${targets.length} perangkat terpilih sudah dalam status ISOLATED.`
    );
  };

  const handleBatchReEnroll = () => {
    const targets = state.devices.filter((d) => checkedDeviceIds.has(d.id));
    if (targets.length === 0) return;

    const stamp = syncStampNow();
    const nowTime = clockNow();

    setState((prev) => {
      const nextReports = { ...prev.reportsByDevice };
      const updatedDevices = prev.devices.map((d) => {
        if (!checkedDeviceIds.has(d.id)) return d;
        const nextDev = {
          ...d,
          isIsolated: false,
          riskLevel: "SECURE",
          backgroundDataMb: 0,
          lastSync: stamp,
          lastAnalyzedLog: "",
          defaultLog: `enrollment=ZERO_TOUCH_REENROLLED unit=${d.unitCode} selinux=ENFORCING`
        };
        nextReports[d.id] = analyzeDeviceLogLocal(nextDev, nextDev.defaultLog);
        return nextDev;
      });
      const newAlerts = targets.map((d, idx) => ({
        id: `alt-${Date.now()}-${idx}`,
        timestamp: nowTime,
        title: "BATCH RE-ENROLLED",
        callsign: d.callsign,
        severity: "OPERATIONAL",
        detail: `Re-enrollment MDM Zero-Touch (${d.model}) selesai; status dipulihkan ke SECURE.`
      }));
      return {
        ...prev,
        devices: updatedDevices,
        alerts: [...newAlerts, ...prev.alerts],
        reportsByDevice: nextReports
      };
    });

    setCheckedDeviceIds(new Set());
    notify(`${targets.length} perangkat berhasil di-re-enroll ke MDM Zero-Touch.`);
  };

  const handleSimulateEvent = () => {
    const template =
      SIMULATED_EVENT_TEMPLATES[simCursorRef.current % SIMULATED_EVENT_TEMPLATES.length];
    simCursorRef.current += 1;

    const stamp = syncStampNow();
    const nowTime = clockNow();

    setState((prev) => {
      const target =
        prev.devices.find((d) => d.callsign === template.targetCallsign) || prev.devices[0];
      const nextReports = { ...prev.reportsByDevice };

      const updatedDevices = prev.devices.map((d) => {
        if (d.id !== target.id) return d;
        const nextLog = `${d.defaultLog}; ${template.logAppend}`;
        const nextDev = {
          ...d,
          isIsolated: false,
          riskLevel: template.severity,
          backgroundDataMb: d.backgroundDataMb + template.backgroundDataMbDelta,
          lastSync: stamp,
          lastAnalyzedLog: nextLog
        };
        nextReports[d.id] = analyzeDeviceLogLocal(nextDev, nextLog);
        return nextDev;
      });

      const newAlert = {
        id: `alt-sim-${Date.now()}`,
        timestamp: nowTime,
        title: template.title,
        callsign: target.callsign,
        severity: template.severity,
        detail: template.detail
      };

      return {
        ...prev,
        devices: updatedDevices,
        alerts: [newAlert, ...prev.alerts],
        selectedDeviceId: target.id,
        reportsByDevice: nextReports
      };
    });

    notify(`Simulasi event [${template.severity}] pada ${template.targetCallsign} ditambahkan.`);
  };

  const handleAlertClick = (callsign) => {
    const matched = state.devices.find(
      (d) => d.callsign.toLowerCase() === callsign.toLowerCase()
    );
    if (matched) {
      setState((prev) => ({ ...prev, selectedDeviceId: matched.id }));
    }
  };

  return (
    <>
      <TopBar
        offlineCache={state.offlineCache}
        onToggleTacticalLink={handleToggleTacticalLink}
        isStandalone={isStandalone}
        canPromptInstall={Boolean(deferredInstallPrompt)}
        onInstallClick={handleInstallClick}
      />

      <main className="dashboard">
        <KpiCards devices={state.devices} offlineCache={state.offlineCache} />

        <section className="command-layout">
          <ClientEnrollmentPanel
            settings={state.settings}
            onUpdateSettings={(next) =>
              setState((prev) => ({ ...prev, settings: next }))
            }
            onDownloadProfile={handleDownloadProfile}
            onOpenEnrollModal={() => setShowEnrollModal(true)}
            onQrSimulated={(token) =>
              notify(`Token Zero-Touch QR (${token}) siap dipindai perangkat.`)
            }
          />

          <DeviceCommandPanel
            devices={state.devices}
            selectedDevice={selectedDevice}
            checkedDeviceIds={checkedDeviceIds}
            selectedFilter={selectedFilter}
            activeReport={activeReport}
            isAnalyzing={isAnalyzing}
            onFilterChange={setSelectedFilter}
            onSelectDevice={(id) =>
              setState((prev) => ({ ...prev, selectedDeviceId: id }))
            }
            onToggleChecked={handleToggleChecked}
            onToggleSelectAllVisible={handleToggleSelectAllVisible}
            onClearChecked={() => setCheckedDeviceIds(new Set())}
            onBatchIsolate={handleBatchIsolate}
            onBatchReEnroll={handleBatchReEnroll}
            onRunAnalysis={handleRunAnalysis}
            onToggleIsolateSelected={handleToggleIsolateSelected}
          />

          <CriticalAlertFeedPanel
            alerts={state.alerts}
            onAlertClick={handleAlertClick}
            onSimulateEvent={handleSimulateEvent}
          />
        </section>
      </main>

      {showEnrollModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Enroll Perangkat Baru"
        >
          <form className="modal-card" onSubmit={handleEnrollSubmit}>
            <h3>ENROLL PERANGKAT TAKTIS BARU</h3>
            <label className="form-field">
              Callsign Unit
              <input
                className="tactical-input mono"
                required
                value={newCallsign}
                onChange={(e) => setNewCallsign(e.target.value)}
                placeholder="FALCON-08"
              />
            </label>
            <label className="form-field">
              Model Perangkat Rugged
              <input
                className="tactical-input"
                required
                value={newModel}
                onChange={(e) => setNewModel(e.target.value)}
                placeholder="XCover7 Tactical"
              />
            </label>
            <label className="form-field">
              Unit / Kesatuan
              <input
                className="tactical-input mono"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                placeholder="DISKOMLEKAU-OPS"
              />
            </label>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-tactical"
                onClick={() => setShowEnrollModal(false)}
              >
                BATAL
              </button>
              <button type="submit" className="btn-tactical green">
                ENROLL
              </button>
            </div>
          </form>
        </div>
      )}

      {showInstallGuide && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Instalasi PWA"
        >
          <div className="modal-card">
            <h3>INSTAL MOSFAD KE LAYAR UTAMA (PWA)</h3>
            <p className="text-muted" style={{ margin: 0, fontSize: "0.82rem" }}>
              Jika prompt instalasi otomatis belum muncul di browser Anda, ikuti langkah berikut:
            </p>
            <ul className="install-steps">
              <li>
                <strong>Android (Chrome):</strong> Ketuk menu <strong>⋮</strong> di kanan atas, lalu pilih{" "}
                <em>Instal aplikasi</em> atau <em>Tambahkan ke layar utama</em>.
              </li>
              <li>
                <strong>Desktop (Chrome / Edge):</strong> Klik ikon <em>Install</em> di bilah alamat browser.
              </li>
              <li>
                <strong>iPhone / iPad (Safari):</strong> Ketuk ikon <em>Bagikan (Share)</em> lalu pilih{" "}
                <em>Tambah ke Layar Utama</em>.
              </li>
            </ul>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-tactical blue"
                onClick={() => setShowInstallGuide(false)}
              >
                MENGERTI
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </>
  );
}
