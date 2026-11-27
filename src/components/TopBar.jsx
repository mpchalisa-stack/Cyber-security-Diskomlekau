import React from "react";
import { Download, Smartphone, Wifi, WifiOff } from "lucide-react";

export default function TopBar({
  offlineCache,
  onToggleTacticalLink,
  isStandalone,
  canPromptInstall,
  onInstallClick
}) {
  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="brand-emblem">
          <img src="/icons/icon-192.png" alt="Logo Diskomlekau MOSFAD" />
        </div>
        <div className="brand-copy">
          <h1>MOSFAD: Mobile Security and Forensic Analyzer Diskomlekau</h1>
          <span className="brand-sub mono">
            TACTICAL MDM COMMAND &amp; INDONESIAN AI FORENSIC ANALYZER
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
            {canPromptInstall ? "INSTAL KE ANDROID / PWA" : "INSTAL PWA"}
          </button>
        )}

        <button
          type="button"
          className={`link-pill mono ${offlineCache ? "offline" : "active"}`}
          onClick={onToggleTacticalLink}
          title="Klik untuk beralih antara mode Online dan Offline Cache"
        >
          <span className="pulse-dot" />
          {offlineCache ? <WifiOff size={15} /> : <Wifi size={15} />}
          <span>
            {offlineCache ? "TACTICAL LINK: OFFLINE CACHE" : "TACTICAL LINK: ACTIVE"}
          </span>
        </button>
      </div>
    </header>
  );
}
