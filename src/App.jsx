import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Bell, Cpu, Database, MonitorSmartphone } from "lucide-react";
import TopBar from "./components/TopBar.jsx";
import KpiCards from "./components/KpiCards.jsx";
import DataSourceAndEnrollmentPanel from "./components/DataSourceAndEnrollmentPanel.jsx";
import DeviceCommandPanel from "./components/DeviceCommandPanel.jsx";
import CriticalAlertFeedPanel from "./components/CriticalAlertFeedPanel.jsx";
import {
  INITIAL_STATE,
  clearPersistedWorkspace,
  loadPersistedWorkspace,
  savePersistedWorkspace
} from "./utils/storage.js";
import {
  inspectRealDeviceLog,
  normalizeIncomingPayload,
  parseUploadedFileContent
} from "./utils/dataIngestion.js";

function clockNow() {
  return new Date().toTimeString().slice(0, 8);
}

function syncStampNow() {
  return new Date().toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

export default function App() {
  const [state, setState] = useState(INITIAL_STATE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const [selectedFilter, setSelectedFilter] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [checkedDeviceIds, setCheckedDeviceIds] = useState(() => new Set());
  const [mobileSection, setMobileSection] = useState("command");

  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [regCallsign, setRegCallsign] = useState("");
  const [regModel, setRegModel] = useState("");
  const [regUnit, setRegUnit] = useState("");
  const [regOs, setRegOs] = useState("");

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
  const endpointInputRef = useRef(null);
  const hiddenFileInputRef = useRef(null);

  const notify = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(""), 4000);
  }, []);

  // Hydrate from IndexedDB / localStorage on startup
  useEffect(() => {
    let active = true;
    loadPersistedWorkspace().then((loaded) => {
      if (!active) return;
      const derivedStatus =
        loaded.offlineCacheMode
          ? "OFFLINE_CACHE"
          : loaded.endpointUrl && loaded.devices.length > 0
            ? loaded.connectionStatus || "DISCONNECTED"
            : "DISCONNECTED";
      setState({ ...loaded, connectionStatus: derivedStatus });
      setIsHydrated(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist changes to IndexedDB + localStorage
  useEffect(() => {
    if (!isHydrated) return;
    savePersistedWorkspace(state);
  }, [state, isHydrated]);

  // PWA install & network listeners
  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    const onAppInstalled = () => {
      setDeferredInstallPrompt(null);
      setIsStandalone(true);
      notify("MOSFAD Diskomlekau berhasil diinstal ke perangkat.");
    };
    const onOffline = () => {
      setState((prev) => ({
        ...prev,
        offlineCacheMode: true,
        connectionStatus: "OFFLINE_CACHE"
      }));
      notify("Perangkat offline — beralih ke mode Offline Cache.");
    };
    const onOnline = () => {
      setState((prev) => ({
        ...prev,
        offlineCacheMode: false,
        connectionStatus: prev.endpointUrl && prev.lastSyncAt ? "LIVE" : "DISCONNECTED"
      }));
      notify("Koneksi jaringan kembali tersedia.");
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, [notify]);

  const handleSyncEndpoint = useCallback(async () => {
    const url = state.endpointUrl.trim();
    if (!url) {
      notify("Masukkan URL Endpoint API/JSON terlebih dahulu.");
      endpointInputRef.current?.focus();
      return;
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setState((prev) => ({
        ...prev,
        offlineCacheMode: true,
        connectionStatus: "OFFLINE_CACHE"
      }));
      notify("Tidak ada koneksi internet. Menampilkan data Offline Cache.");
      return;
    }

    setIsFetching(true);
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json" }
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = await response.json();
      const normalized = normalizeIncomingPayload(json, url);
      const stamp = syncStampNow();

      setState((prev) => {
        // Preserve any local isolation flags if matching IDs exist
        const prevMap = new Map(prev.devices.map((d) => [d.id, d]));
        const mergedDevices = normalized.devices.map((d) => {
          const existing = prevMap.get(d.id);
          if (existing?.isIsolated) {
            return { ...d, isIsolated: true, riskLevel: "ISOLATED" };
          }
          return d;
        });

        return {
          ...prev,
          offlineCacheMode: false,
          connectionStatus: "LIVE",
          lastSyncAt: stamp,
          sourceLabel: `Endpoint (${new URL(url).host})`,
          devices: mergedDevices,
          alerts: normalized.alerts,
          reportsByDevice: { ...prev.reportsByDevice, ...normalized.reportsByDevice },
          mdmServerUrl: normalized.mdmServerUrl || prev.mdmServerUrl,
          mdmToken: normalized.mdmToken || prev.mdmToken,
          selectedDeviceId:
            mergedDevices.find((d) => d.id === prev.selectedDeviceId)?.id ||
            mergedDevices[0]?.id ||
            ""
        };
      });
      notify(`Sinkronisasi berhasil: ${normalized.devices.length} perangkat dimuat.`);
    } catch (err) {
      setState((prev) => ({
        ...prev,
        connectionStatus: prev.devices.length > 0 && prev.offlineCacheMode ? "OFFLINE_CACHE" : "DISCONNECTED"
      }));
      notify(`Gagal mengambil data dari endpoint: ${err.message}`);
    } finally {
      setIsFetching(false);
    }
  }, [state.endpointUrl, notify]);

  // Optional auto-poll when configured and online
  useEffect(() => {
    if (!state.autoPollSec || state.autoPollSec <= 0 || !state.endpointUrl.trim() || state.offlineCacheMode) {
      return undefined;
    }
    const timer = setInterval(() => {
      handleSyncEndpoint();
    }, state.autoPollSec * 1000);
    return () => clearInterval(timer);
  }, [state.autoPollSec, state.endpointUrl, state.offlineCacheMode, handleSyncEndpoint]);

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    let totalLoadedDevices = [];
    let totalLoadedAlerts = [];
    let mergedReports = {};
    let loadedMdmServer = "";
    let loadedMdmToken = "";
    const fileNames = [];

    for (const file of files) {
      try {
        const text = await file.text();
        const parsed = parseUploadedFileContent(file.name, text);
        totalLoadedDevices = [...totalLoadedDevices, ...parsed.devices];
        totalLoadedAlerts = [...totalLoadedAlerts, ...parsed.alerts];
        mergedReports = { ...mergedReports, ...parsed.reportsByDevice };
        if (parsed.mdmServerUrl) loadedMdmServer = parsed.mdmServerUrl;
        if (parsed.mdmToken) loadedMdmToken = parsed.mdmToken;
        fileNames.push(file.name);
      } catch (err) {
        notify(`Gagal membaca '${file.name}': ${err.message}`);
      }
    }

    if (totalLoadedDevices.length === 0) return;

    const stamp = syncStampNow();
    setState((prev) => {
      const existingById = new Map(prev.devices.map((d) => [d.id, d]));
      totalLoadedDevices.forEach((d) => existingById.set(d.id, d));
      const combinedDevices = Array.from(existingById.values());

      return {
        ...prev,
        connectionStatus: prev.offlineCacheMode ? "OFFLINE_CACHE" : "LIVE",
        lastSyncAt: stamp,
        sourceLabel: `Berkas: ${fileNames.join(", ")}`,
        devices: combinedDevices,
        alerts: [...totalLoadedAlerts, ...prev.alerts],
        reportsByDevice: { ...prev.reportsByDevice, ...mergedReports },
        mdmServerUrl: loadedMdmServer || prev.mdmServerUrl,
        mdmToken: loadedMdmToken || prev.mdmToken,
        selectedDeviceId: totalLoadedDevices[0]?.id || prev.selectedDeviceId
      };
    });

    notify(`Berhasil memuat ${totalLoadedDevices.length} record dari ${fileNames.join(", ")}.`);
  };

  const handleToggleOfflineMode = () => {
    setState((prev) => {
      const nextOffline = !prev.offlineCacheMode;
      const nextStatus = nextOffline
        ? "OFFLINE_CACHE"
        : prev.endpointUrl && prev.lastSyncAt
          ? "LIVE"
          : "DISCONNECTED";
      notify(
        nextOffline
          ? "Mode OFFLINE CACHE diaktifkan — membaca dari cache lokal IndexedDB."
          : "Mode Offline Cache dinonaktifkan."
      );
      return {
        ...prev,
        offlineCacheMode: nextOffline,
        connectionStatus: nextStatus
      };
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

  const handleExportWorkspaceJson = () => {
    if (state.devices.length === 0) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      sourceLabel: state.sourceLabel,
      mdmServerUrl: state.mdmServerUrl,
      enrollmentSettings: state.enrollmentSettings,
      devices: state.devices,
      alerts: state.alerts
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mosfad-diskomlekau-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Data perangkat & alert berhasil diekspor ke JSON.");
  };

  const handleClearLocalCache = async () => {
    await clearPersistedWorkspace();
    setCheckedDeviceIds(new Set());
    setSelectedFilter(null);
    setSearchQuery("");
    setState({ ...INITIAL_STATE });
    notify("Cache lokal dibersihkan. Menunggu sumber data nyata.");
  };

  const handleRegisterRealUnit = (e) => {
    e.preventDefault();
    const callsign = regCallsign.trim().toUpperCase();
    const model = regModel.trim();
    if (!callsign || !model) return;

    const unitCode = regUnit.trim() || "-";
    const osVersion = regOs.trim() || "Android";
    const stamp = syncStampNow();

    const newDev = {
      id: `unit-${callsign.toLowerCase().replace(/[^a-z0-9_-]/g, "")}-${Date.now()}`,
      callsign,
      model,
      lastSync: stamp,
      backgroundDataMb: 0,
      riskLevel: "SECURE",
      unitCode,
      osVersion,
      isIsolated: false,
      rawLog: ""
    };

    const report = inspectRealDeviceLog(newDev, "");
    const regAlert = {
      id: `alt-reg-${Date.now()}`,
      timestamp: clockNow(),
      title: "UNIT TERDAFTAR",
      callsign,
      severity: "OPERATIONAL",
      detail: `Registrasi unit ${model} (${unitCode}) dicatat ke inventaris MDM.`
    };

    setState((prev) => ({
      ...prev,
      lastSyncAt: stamp,
      sourceLabel: prev.sourceLabel || "Input Registrasi Unit",
      devices: [newDev, ...prev.devices],
      alerts: [regAlert, ...prev.alerts],
      reportsByDevice: { ...prev.reportsByDevice, [newDev.id]: report },
      selectedDeviceId: newDev.id
    }));

    setRegCallsign("");
    setRegModel("");
    setRegUnit("");
    setRegOs("");
    setShowEnrollModal(false);
    notify(`Unit ${callsign} berhasil didaftarkan.`);
  };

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
      inspectRealDeviceLog(selectedDevice, selectedDevice.rawLog)
    );
  }, [selectedDevice, state.reportsByDevice]);

  const handleRunAnalysis = async (device, rawLogInput) => {
    const cleanLog = String(rawLogInput || "").trim();
    if (!cleanLog) {
      notify("Tempel atau muat log telemetri nyata terlebih dahulu.");
      return;
    }

    setIsAnalyzing(true);
    let report = null;

    if (!state.offlineCacheMode && typeof navigator !== "undefined" && navigator.onLine) {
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
          report = { ...data, deviceId: device.id, generatedAt: clockNow() };
        }
      } catch (_) {
        // Fallback to deterministic real-log inspector
      }
    }

    if (!report) {
      report = inspectRealDeviceLog(device, cleanLog);
    }

    const stamp = syncStampNow();
    setState((prev) => {
      const updatedDevices = prev.devices.map((d) =>
        d.id === device.id
          ? {
              ...d,
              rawLog: cleanLog,
              lastSync: stamp,
              riskLevel: d.isIsolated ? "ISOLATED" : report.riskLevel
            }
          : d
      );

      const newAlerts =
        report.riskLevel === "CRITICAL" || report.riskLevel === "WATCH"
          ? [
              {
                id: `alt-log-${Date.now()}`,
                timestamp: clockNow(),
                title: report.alertTitle,
                callsign: device.callsign,
                severity: report.riskLevel,
                detail: report.alertDetail
              },
              ...prev.alerts
            ]
          : prev.alerts;

      return {
        ...prev,
        devices: updatedDevices,
        alerts: newAlerts,
        reportsByDevice: { ...prev.reportsByDevice, [device.id]: report }
      };
    });

    setIsAnalyzing(false);
    notify(`Inspeksi log ${device.callsign} selesai (${report.aiModel}).`);
  };

  const handleToggleIsolateSelected = () => {
    if (!selectedDevice) return;
    const willIsolate = !selectedDevice.isIsolated;
    const stamp = syncStampNow();

    setState((prev) => {
      const updatedDevices = prev.devices.map((d) => {
        if (d.id !== selectedDevice.id) return d;
        return willIsolate
          ? { ...d, isIsolated: true, riskLevel: "ISOLATED", lastSync: stamp }
          : { ...d, isIsolated: false, riskLevel: "SECURE", lastSync: stamp };
      });
      const updatedTarget = updatedDevices.find((d) => d.id === selectedDevice.id);
      const nextReport = inspectRealDeviceLog(updatedTarget, updatedTarget.rawLog);
      const irtAlert = {
        id: `alt-irt-${Date.now()}`,
        timestamp: clockNow(),
        title: willIsolate ? "IRT ISOLATION SENT" : "DEVICE RESTORED",
        callsign: selectedDevice.callsign,
        severity: "OPERATIONAL",
        detail: willIsolate
          ? "Status perangkat diperbarui menjadi ISOLATED dan pencatatan pengiriman IRT Diskomlekau tersimpan."
          : "Karantina perangkat dicabut; status dipulihkan ke SECURE."
      };
      return {
        ...prev,
        devices: updatedDevices,
        alerts: [irtAlert, ...prev.alerts],
        reportsByDevice: { ...prev.reportsByDevice, [selectedDevice.id]: nextReport }
      };
    });

    notify(
      willIsolate
        ? `Perangkat ${selectedDevice.callsign} ditandai ISOLATED & log IRT dicatat.`
        : `Koneksi ${selectedDevice.callsign} dipulihkan ke SECURE.`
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
        nextReports[d.id] = inspectRealDeviceLog(nextDev, nextDev.rawLog);
        return nextDev;
      });
      const newAlerts = newlyIsolated.map((d, idx) => ({
        id: `alt-batch-iso-${Date.now()}-${idx}`,
        timestamp: nowTime,
        title: "BATCH IRT ISOLATION",
        callsign: d.callsign,
        severity: "OPERATIONAL",
        detail: "Isolasi massal dicatat dan pengiriman Tim IRT Diskomlekau diaktifkan."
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
        ? `${newlyIsolated.length} perangkat diisolasi massal.`
        : `${targets.length} perangkat terpilih sudah berstatus ISOLATED.`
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
          lastSync: stamp
        };
        nextReports[d.id] = inspectRealDeviceLog(nextDev, nextDev.rawLog);
        return nextDev;
      });
      const newAlerts = targets.map((d, idx) => ({
        id: `alt-batch-reenroll-${Date.now()}-${idx}`,
        timestamp: nowTime,
        title: "BATCH RE-ENROLLED",
        callsign: d.callsign,
        severity: "OPERATIONAL",
        detail: `Re-enrollment MDM (${d.model}) dicatat; status dipulihkan ke SECURE.`
      }));
      return {
        ...prev,
        devices: updatedDevices,
        alerts: [...newAlerts, ...prev.alerts],
        reportsByDevice: nextReports
      };
    });

    setCheckedDeviceIds(new Set());
    notify(`${targets.length} perangkat berhasil di-re-enroll.`);
  };

  const scrollToSection = (sectionKey, elementId) => {
    setMobileSection(sectionKey);
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleAlertClick = (callsign) => {
    const matched = state.devices.find(
      (d) => d.callsign.toLowerCase() === callsign.toLowerCase()
    );
    if (matched) {
      setState((prev) => ({ ...prev, selectedDeviceId: matched.id }));
      scrollToSection("forensic", "section-forensic");
    }
  };

  return (
    <>
      <TopBar
        connectionStatus={state.connectionStatus}
        isFetching={isFetching}
        isStandalone={isStandalone}
        canPromptInstall={Boolean(deferredInstallPrompt)}
        onInstallClick={handleInstallClick}
        onToggleOfflineMode={handleToggleOfflineMode}
        onOpenSourceSettings={() => {
          scrollToSection("source", "section-source");
          setTimeout(() => endpointInputRef.current?.focus(), 250);
        }}
      />

      <main className="dashboard">
        <KpiCards devices={state.devices} connectionStatus={state.connectionStatus} />

        <section className="command-layout">
          <DataSourceAndEnrollmentPanel
            endpointUrl={state.endpointUrl}
            autoPollSec={state.autoPollSec}
            isFetching={isFetching}
            lastSyncAt={state.lastSyncAt}
            sourceLabel={state.sourceLabel}
            mdmServerUrl={state.mdmServerUrl}
            mdmToken={state.mdmToken}
            devicesCount={state.devices.length}
            settings={state.enrollmentSettings}
            endpointInputRef={endpointInputRef}
            onEndpointUrlChange={(val) =>
              setState((prev) => ({ ...prev, endpointUrl: val }))
            }
            onAutoPollChange={(sec) =>
              setState((prev) => ({ ...prev, autoPollSec: sec }))
            }
            onSyncEndpoint={handleSyncEndpoint}
            onFilesSelected={handleFilesSelected}
            onMdmConfigChange={({ mdmServerUrl, mdmToken }) =>
              setState((prev) => ({ ...prev, mdmServerUrl, mdmToken }))
            }
            onUpdateSettings={(next) =>
              setState((prev) => ({ ...prev, enrollmentSettings: next }))
            }
            onExportWorkspaceJson={handleExportWorkspaceJson}
            onClearLocalCache={handleClearLocalCache}
            onOpenEnrollModal={() => setShowEnrollModal(true)}
          />

          <DeviceCommandPanel
            devices={state.devices}
            selectedDevice={selectedDevice}
            checkedDeviceIds={checkedDeviceIds}
            selectedFilter={selectedFilter}
            searchQuery={searchQuery}
            activeReport={activeReport}
            isAnalyzing={isAnalyzing}
            onSearchChange={setSearchQuery}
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
            onRequestLoadFile={() => hiddenFileInputRef.current?.click()}
            onRequestConfigEndpoint={() => {
              scrollToSection("source", "section-source");
              setTimeout(() => endpointInputRef.current?.focus(), 250);
            }}
          />

          <CriticalAlertFeedPanel
            alerts={state.alerts}
            onAlertClick={handleAlertClick}
          />
        </section>
      </main>

      <input
        ref={hiddenFileInputRef}
        type="file"
        accept=".json,.ndjson,.log,.txt,application/json,text/plain"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files?.length) {
            handleFilesSelected(e.target.files);
            e.target.value = "";
          }
        }}
      />

      {/* MOBILE BOTTOM QUICK NAVIGATION (< 768px) */}
      <nav className="mobile-quick-nav" aria-label="Navigasi Cepat Mobile">
        <button
          type="button"
          className={`mobile-nav-btn mono ${mobileSection === "command" ? "active" : ""}`}
          onClick={() => scrollToSection("command", "section-command")}
        >
          <MonitorSmartphone size={18} />
          PERANGKAT
        </button>
        <button
          type="button"
          className={`mobile-nav-btn mono ${mobileSection === "forensic" ? "active" : ""}`}
          onClick={() => scrollToSection("forensic", "section-forensic")}
        >
          <Cpu size={18} />
          FORENSIK
        </button>
        <button
          type="button"
          className={`mobile-nav-btn mono ${mobileSection === "source" ? "active" : ""}`}
          onClick={() => scrollToSection("source", "section-source")}
        >
          <Database size={18} />
          SUMBER
        </button>
        <button
          type="button"
          className={`mobile-nav-btn mono ${mobileSection === "alerts" ? "active" : ""}`}
          onClick={() => scrollToSection("alerts", "section-alerts")}
        >
          <Bell size={18} />
          ALERT ({state.alerts.length})
        </button>
      </nav>

      {showEnrollModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Daftarkan Unit Perangkat Nyata"
        >
          <form className="modal-card" onSubmit={handleRegisterRealUnit}>
            <h3>DAFTARKAN UNIT PERANGKAT</h3>
            <div className="field-group">
              <label className="field-label mono" htmlFor="regCallsignInput">
                CALLSIGN UNIT (WAJIB)
              </label>
              <input
                id="regCallsignInput"
                className="tactical-input mono"
                required
                value={regCallsign}
                onChange={(e) => setRegCallsign(e.target.value)}
                placeholder="Masukkan callsign resmi unit"
              />
            </div>
            <div className="field-group">
              <label className="field-label mono" htmlFor="regModelInput">
                MODEL PERANGKAT (WAJIB)
              </label>
              <input
                id="regModelInput"
                className="tactical-input"
                required
                value={regModel}
                onChange={(e) => setRegModel(e.target.value)}
                placeholder="Masukkan model perangkat"
              />
            </div>
            <div className="field-group">
              <label className="field-label mono" htmlFor="regUnitInput">
                KODE UNIT / KESATUAN
              </label>
              <input
                id="regUnitInput"
                className="tactical-input mono"
                value={regUnit}
                onChange={(e) => setRegUnit(e.target.value)}
                placeholder="Opsional"
              />
            </div>
            <div className="field-group">
              <label className="field-label mono" htmlFor="regOsInput">
                VERSI OS
              </label>
              <input
                id="regOsInput"
                className="tactical-input"
                value={regOs}
                onChange={(e) => setRegOs(e.target.value)}
                placeholder="Contoh: Android 15"
              />
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-tactical"
                onClick={() => setShowEnrollModal(false)}
              >
                BATAL
              </button>
              <button type="submit" className="btn-tactical green">
                SIMPAN UNIT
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
              Ikuti langkah berikut apabila prompt instalasi browser belum muncul otomatis:
            </p>
            <ul className="install-steps">
              <li>
                <strong>Android (Chrome):</strong> Ketuk menu <strong>⋮</strong> lalu pilih{" "}
                <em>Instal aplikasi</em> atau <em>Tambahkan ke layar utama</em>.
              </li>
              <li>
                <strong>Desktop (Chrome / Edge):</strong> Klik ikon <em>Install</em> pada bilah alamat browser.
              </li>
              <li>
                <strong>iOS (Safari):</strong> Ketuk tombol <em>Bagikan (Share)</em> lalu pilih{" "}
                <em>Tambah ke Layar Utama</em>.
              </li>
            </ul>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-tactical blue"
                onClick={() => setShowInstallGuide(false)}
              >
                TUTUP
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
