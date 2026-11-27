import React from "react";
import { Database, Download, Radio, Smartphone, Wifi, WifiOff } from "lucide-react";

export default function TopBar({
  connectionStatus,
  isFetching,
  isStandalone,
  canPromptInstall,
  onInstallClick,
  onToggleOfflineMode,
  onOpenSourceSettings
}) {
  const pillClass =
    connectionStatus === "LIVE"
      ? "live"
      : connectionStatus === "OFFLINE_CACHE"
        ? "offline"
        : "disconnected";

  const pillLabel =
    connectionStatus === "LIVE"
      ? "TACTICAL LINK: LIVE"
      : connectionStatus === "OFFLINE_CACHE"
        ? "OFFLINE CACHE"
        : "DISCONNECTED";

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="brand-emblem">
          <img src="/icons/icon-192.png" alt="Logo Diskomlekau MOSFAD" />
        </div>
        <div className="brand-copy">
          <h1>MOSFAD: Mobile Security and Forensic Analyzer Diskomlekau</h1>
          <span className="brand-sub mono">
            REAL-DATA TACTICAL MDM &amp; INDONESIAN AI FORENSIC ANALYZER
          </span>
        </div>
      </div>

      <div className="topbar-actions">
        {isStandalone ? (
          <span className="pwa-standalone-pill mono">
            <Smartphone size={15} />
            PWA: STANDALONE
          </span>
        ) : (
          <button
            type="button"
            className="btn-install mono"
            onClick={onInstallClick}
            title="Instal MOSFAD ke layar utama Android atau Desktop"
          >
            <Download size={15} />
            INSTAL KE ANDROID / PWA
            {canPromptInstall ? " • READY" : ""}
          </button>
        )}

        <button
          type="button"
          className={`link-pill mono ${pillClass}`}
          onClick={onToggleOfflineMode}
          title="Klik untuk beralih ke mode Offline Cache atau kembali sinkronisasi"
        >
          <span className="pulse-dot" />
          {connectionStatus === "LIVE" ? (
            <Wifi size={15} />
          ) : connectionStatus === "OFFLINE_CACHE" ? (
            <WifiOff size={15} />
          ) : (
            <Radio size={15} />
          )}
          <span>{isFetching ? "SYNCING..." : pillLabel}</span>
        </button>

        <button
          type="button"
          className="btn-source-nav mono"
          onClick={onOpenSourceSettings}
          title="Pengaturan Sumber Data Endpoint & Upload File Log"
        >
          <Database size={15} />
          SUMBER DATA
        </button>
      </div>
    </header>
  );
}
