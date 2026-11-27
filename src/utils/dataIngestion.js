const VALID_RISK_LEVELS = new Set(["SECURE", "WATCH", "CRITICAL", "ISOLATED"]);

function normalizeRiskLevel(rawRisk, isIsolated = false) {
  if (isIsolated) return "ISOLATED";
  const upper = String(rawRisk || "").trim().toUpperCase();
  if (VALID_RISK_LEVELS.has(upper)) return upper;
  if (upper === "HIGH" || upper === "DANGER" || upper === "SEVERE") return "CRITICAL";
  if (upper === "MEDIUM" || upper === "WARNING" || upper === "WARN") return "WATCH";
  if (upper === "LOW" || upper === "OK" || upper === "CLEAN" || upper === "SAFE") return "SECURE";
  return "SECURE";
}

function normalizeDeviceRecord(item, index = 0) {
  if (!item || typeof item !== "object") return null;

  const callsign = String(
    item.callsign || item.deviceName || item.name || item.hostname || item.device_id || ""
  ).trim();
  const id = String(item.id || item.deviceId || item.serial || callsign || `dev-${index + 1}`).trim();
  if (!callsign && !id) return null;

  const isIsolated = Boolean(item.isIsolated || String(item.riskLevel || "").toUpperCase() === "ISOLATED");
  const rawRisk = item.riskLevel || item.risk || item.severity || item.status;
  const bgData = Number(item.backgroundDataMb ?? item.bgDataMb ?? item.background_data_mb ?? 0);

  return {
    id,
    callsign: (callsign || id).toUpperCase(),
    model: String(item.model || item.deviceModel || item.hardware || "Tidak diketahui").trim(),
    lastSync: String(item.lastSync || item.last_sync || item.updatedAt || item.timestamp || "-").trim(),
    backgroundDataMb: Number.isFinite(bgData) && bgData >= 0 ? Math.round(bgData) : 0,
    riskLevel: normalizeRiskLevel(rawRisk, isIsolated),
    unitCode: String(item.unitCode || item.unit || item.kesatuan || "-").trim(),
    osVersion: String(item.osVersion || item.os || item.androidVersion || "-").trim(),
    isIsolated,
    rawLog: String(item.rawLog || item.log || item.telemetry || item.defaultLog || "").trim(),
    forensicReport:
      item.forensicReport && typeof item.forensicReport === "object"
        ? {
            wiretapBackdoorStatus: String(item.forensicReport.wiretapBackdoorStatus || ""),
            trafficOtpAnomalyStatus: String(item.forensicReport.trafficOtpAnomalyStatus || ""),
            privacyFilterStatus: String(item.forensicReport.privacyFilterStatus || ""),
            irtRecommendation: String(item.forensicReport.irtRecommendation || ""),
            threatScore: Number(item.forensicReport.threatScore ?? 0),
            aiModel: String(item.forensicReport.aiModel || "Sumber Eksternal"),
            generatedAt: String(item.forensicReport.generatedAt || "-")
          }
        : null
  };
}

function normalizeAlertRecord(item, index = 0) {
  if (!item || typeof item !== "object") return null;
  const severityRaw = String(item.severity || item.level || item.riskLevel || "WATCH")
    .trim()
    .toUpperCase();
  const severity =
    severityRaw === "CRITICAL"
      ? "CRITICAL"
      : severityRaw === "OPERATIONAL" || severityRaw === "IRT-OPS"
        ? "OPERATIONAL"
        : "WATCH";

  return {
    id: String(item.id || `alt-${Date.now()}-${index}`),
    timestamp: String(item.timestamp || item.time || new Date().toTimeString().slice(0, 8)),
    title: String(item.title || item.event || "TEMUAN KEAMANAN").trim(),
    callsign: String(item.callsign || item.device || "-").trim().toUpperCase(),
    severity,
    detail: String(item.detail || item.message || item.description || "-").trim()
  };
}

export function normalizeIncomingPayload(payload, sourceName = "Endpoint") {
  if (!payload || typeof payload !== "object") {
    throw new Error("Format payload JSON tidak valid.");
  }

  let rawDevices = [];
  let rawAlerts = [];

  if (Array.isArray(payload)) {
    rawDevices = payload;
  } else if (Array.isArray(payload.devices)) {
    rawDevices = payload.devices;
    if (Array.isArray(payload.alerts)) rawAlerts = payload.alerts;
  } else if (Array.isArray(payload.data)) {
    rawDevices = payload.data;
    if (Array.isArray(payload.alerts)) rawAlerts = payload.alerts;
  } else if (payload.callsign || payload.deviceName || payload.id) {
    rawDevices = [payload];
    if (Array.isArray(payload.alerts)) rawAlerts = payload.alerts;
  } else {
    throw new Error(
      "Struktur JSON tidak mengenali daftar perangkat (harapkan array atau objek dengan properti 'devices')."
    );
  }

  const devices = rawDevices.map((d, idx) => normalizeDeviceRecord(d, idx)).filter(Boolean);
  if (devices.length === 0) {
    throw new Error(`Sumber '${sourceName}' tidak memiliki record perangkat yang valid.`);
  }

  const alerts = rawAlerts.map((a, idx) => normalizeAlertRecord(a, idx)).filter(Boolean);
  const reportsByDevice = {};

  devices.forEach((dev) => {
    if (dev.forensicReport) {
      reportsByDevice[dev.id] = {
        deviceId: dev.id,
        callsign: dev.callsign,
        riskLevel: dev.riskLevel,
        ...dev.forensicReport
      };
    } else if (dev.rawLog) {
      reportsByDevice[dev.id] = inspectRealDeviceLog(dev, dev.rawLog);
    }
  });

  // Derive alerts automatically from CRITICAL / WATCH records if payload didn't include explicit alerts array
  const finalAlerts =
    alerts.length > 0
      ? alerts
      : devices
          .filter((d) => d.riskLevel === "CRITICAL" || d.riskLevel === "WATCH")
          .map((d, idx) => ({
            id: `alt-src-${Date.now()}-${idx}`,
            timestamp: d.lastSync !== "-" ? d.lastSync : new Date().toTimeString().slice(0, 8),
            title:
              d.riskLevel === "CRITICAL"
                ? "TEMUAN ANCAMAN KRITIS"
                : "PERINGATAN ANOMALI PERANGKAT",
            callsign: d.callsign,
            severity: d.riskLevel,
            detail:
              reportsByDevice[d.id]?.alertDetail ||
              `Status ${d.riskLevel} diterima dari sumber ${sourceName} (Data latar belakang: ${d.backgroundDataMb} MB).`
          }));

  return {
    devices,
    alerts: finalAlerts,
    reportsByDevice,
    mdmServerUrl: String(payload.mdmServerUrl || payload.mdm?.serverUrl || "").trim(),
    mdmToken: String(payload.mdmToken || payload.mdm?.token || "").trim()
  };
}

export function parseUploadedFileContent(fileName, contentText) {
  const trimmed = String(contentText || "").trim();
  if (!trimmed) {
    throw new Error(`Berkas '${fileName}' kosong.`);
  }

  // Try standard JSON first
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    const parsed = JSON.parse(trimmed);
    return normalizeIncomingPayload(parsed, fileName);
  }

  // Try NDJSON (one JSON object per line)
  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0);
  const ndjsonObjects = [];
  let isNdjson = lines.length > 0;
  for (const line of lines) {
    if (!line.trim().startsWith("{")) {
      isNdjson = false;
      break;
    }
    try {
      ndjsonObjects.push(JSON.parse(line));
    } catch (_) {
      isNdjson = false;
      break;
    }
  }
  if (isNdjson && ndjsonObjects.length > 0) {
    return normalizeIncomingPayload(ndjsonObjects, fileName);
  }

  // Parse raw Android logcat / telemetry text file into a real device record
  const baseName = fileName.replace(/\.[^.]+$/, "").toUpperCase().replace(/[^A-Z0-9_-]/g, "-");
  const callsignMatch = trimmed.match(/callsign\s*[=:]\s*([A-Za-z0-9_-]+)/i);
  const modelMatch = trimmed.match(/model\s*[=:]\s*([^\r\n;]+)/i);
  const unitMatch = trimmed.match(/unit(?:Code)?\s*[=:]\s*([^\r\n;]+)/i);
  const bgMatch = trimmed.match(/(?:bg_upload|bg_data|backgroundDataMb)\s*[=:]\s*(\d+)/i);

  const callsign = (callsignMatch?.[1] || baseName || "LOG-UNIT").toUpperCase();
  const device = normalizeDeviceRecord({
    id: `file-${callsign.toLowerCase()}-${Date.now()}`,
    callsign,
    model: modelMatch?.[1]?.trim() || `File Log (${fileName})`,
    lastSync: new Date().toLocaleString("id-ID", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    }),
    backgroundDataMb: bgMatch ? Number(bgMatch[1]) : 0,
    unitCode: unitMatch?.[1]?.trim() || "UPLOAD-BERKAS",
    osVersion: "Telemetry Log",
    rawLog: trimmed.slice(0, 12000)
  });

  const report = inspectRealDeviceLog(device, device.rawLog);
  device.riskLevel = report.riskLevel;

  const alerts =
    report.riskLevel === "CRITICAL" || report.riskLevel === "WATCH"
      ? [
          {
            id: `alt-file-${Date.now()}`,
            timestamp: new Date().toTimeString().slice(0, 8),
            title: report.alertTitle,
            callsign: device.callsign,
            severity: report.riskLevel,
            detail: report.alertDetail
          }
        ]
      : [];

  return {
    devices: [device],
    alerts,
    reportsByDevice: { [device.id]: report },
    mdmServerUrl: "",
    mdmToken: ""
  };
}

export function inspectRealDeviceLog(device, rawLogInput) {
  const log = String(rawLogInput ?? device?.rawLog ?? "").trim();

  if (!log) {
    return {
      deviceId: device.id,
      callsign: device.callsign,
      generatedAt: "-",
      aiModel: "Log Inspector",
      riskLevel: device.isIsolated ? "ISOLATED" : device.riskLevel,
      threatScore: device.riskLevel === "CRITICAL" ? 85 : device.riskLevel === "WATCH" ? 55 : 0,
      wiretapBackdoorStatus:
        "Belum ada payload log mentah pada record perangkat ini. Tempel logcat atau muat sumber data lengkap untuk inspeksi mendalam.",
      trafficOtpAnomalyStatus: `Volume data latar belakang tercatat: ${device.backgroundDataMb} MB (Sinkronisasi: ${device.lastSync}).`,
      privacyFilterStatus:
        "Filter privasi aktif: tidak ada konten pesan pribadi personel yang dimuat.",
      irtRecommendation:
        device.isIsolated
          ? "Perangkat dalam status ISOLATED. Verifikasi integritas perangkat sebelum memulihkan koneksi."
          : device.riskLevel === "CRITICAL"
            ? "Segera lakukan isolasi perangkat & kirim Tim IRT Diskomlekau berdasarkan klasifikasi CRITICAL dari sumber data."
            : device.riskLevel === "WATCH"
              ? "Pantau trafik perangkat dan unggah log telemetri rinci untuk verifikasi."
              : "Status perangkat SECURE sesuai record data terakhir.",
      alertTitle:
        device.riskLevel === "CRITICAL"
          ? "STATUS KRITIS DARI SUMBER DATA"
          : "PEMANTAUAN PERANGKAT",
      alertDetail: `${device.callsign} berstatus ${device.riskLevel} tanpa log mentah terlampir.`
    };
  }

  const lower = log.toLowerCase();
  const lines = log.split(/\r?\n/);

  const backdoorMatches = log.match(
    /(outbound_socket=[^\s;]+|adbd_tcp=[^\s;]+|selinux=permissive|sig=unverified|magisk[^\s;]*|rootkit|backdoor)/gi
  );
  const otpMatches = log.match(
    /(read_sms|receive_sms|otp_intercept[^\s;]*|notif_listener=[^\s;]+|imsi[^\s;]*|gsm_downgrade[^\s;]*)/gi
  );
  const trafficMatches = log.match(
    /(udp_burst=[^\s;]+|dns_txt_queries=[^\s;]+|cert_pinning=mismatch)/gi
  );

  const hasBackdoor = Boolean(backdoorMatches && backdoorMatches.length > 0);
  const hasOtp =
    Boolean(otpMatches && otpMatches.length > 0) &&
    !/sms_otp_perm=none|sms_otp=none/.test(lower);
  const hasTraffic =
    Boolean(trafficMatches && trafficMatches.length > 0) || device.backgroundDataMb >= 240;

  let riskLevel = device.isIsolated ? "ISOLATED" : "SECURE";
  let threatScore = 10;

  if (!device.isIsolated) {
    if (hasBackdoor || (hasOtp && device.backgroundDataMb >= 300)) {
      riskLevel = "CRITICAL";
      threatScore = 92;
    } else if (hasOtp || hasTraffic) {
      riskLevel = "WATCH";
      threatScore = 64;
    } else {
      riskLevel = device.riskLevel === "CRITICAL" || device.riskLevel === "WATCH" ? device.riskLevel : "SECURE";
      threatScore = riskLevel === "CRITICAL" ? 85 : riskLevel === "WATCH" ? 55 : 10;
    }
  } else {
    threatScore = 15;
  }

  const wiretapBackdoorStatus = hasBackdoor
    ? `Temuan aktual pada log (${lines.length} baris): indikator penyadapan/backdoor [${[...new Set(backdoorMatches)].join(", ")}].`
    : `Tidak ditemukan indikator backdoor, SELinux permissive, atau soket C2 pada ${lines.length} baris log yang diperiksa.`;

  const trafficOtpAnomalyStatus = hasOtp
    ? `Temuan akses OTP/sensitif [${[...new Set(otpMatches)].join(", ")}] dengan data latar belakang ${device.backgroundDataMb} MB.`
    : hasTraffic
      ? `Terdeteksi anomali trafik (${device.backgroundDataMb} MB)${trafficMatches ? `: [${[...new Set(trafficMatches)].join(", ")}]` : ""}.`
      : `Trafik normal (${device.backgroundDataMb} MB) dan tidak ada indikasi akses SMS/OTP ilegal pada log.`;

  const privacyFilterStatus =
    "Filter privasi aktif: hanya metadata keamanan, izin sistem, dan indikator soket pada log yang diproses.";

  const irtRecommendation = device.isIsolated
    ? "Perangkat berstatus ISOLATED. Pertahankan karantina jaringan hingga Tim IRT Diskomlekau menyelesaikan pemeriksaan forensik."
    : riskLevel === "CRITICAL"
      ? "TINDAKAN SEGERA: Klik 'Isolasi Perangkat / Kirim IRT', blokir soket keluar terkait, dan lakukan akuisisi forensik perangkat."
      : riskLevel === "WATCH"
        ? "TINDAKAN PEMANTAUAN: Audit proses latar belakang serta validasi sertifikat koneksi perangkat."
        : "PERTAHANKAN: Integritas log perangkat bersih dan sesuai kebijakan keamanan MDM Diskomlekau.";

  return {
    deviceId: device.id,
    callsign: device.callsign,
    generatedAt: new Date().toTimeString().slice(0, 8),
    aiModel: "MOSFAD-Log-Analyzer",
    riskLevel,
    threatScore,
    wiretapBackdoorStatus,
    trafficOtpAnomalyStatus,
    privacyFilterStatus,
    irtRecommendation,
    alertTitle:
      riskLevel === "CRITICAL"
        ? "TEMUAN KRITIS PADA LOG TELEMETRI"
        : riskLevel === "WATCH"
          ? "ANOMALI TRAFIK / IZIN PADA LOG"
          : "HASIL AUDIT LOG BERSIH",
    alertDetail:
      riskLevel === "CRITICAL"
        ? `${device.callsign}: ${wiretapBackdoorStatus}`
        : riskLevel === "WATCH"
          ? `${device.callsign}: ${trafficOtpAnomalyStatus}`
          : `${device.callsign}: Tidak ada temuan ancaman pada log.`
  };
}
