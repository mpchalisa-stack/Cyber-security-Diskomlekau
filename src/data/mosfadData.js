export const DEFAULT_DEVICES = [
  {
    id: "dev-ghost-01",
    callsign: "GHOST-01",
    model: "Rugged Tab S9",
    lastSync: "20/15:29 ARD",
    backgroundDataMb: 42,
    riskLevel: "SECURE",
    unitCode: "SAT-SIBER-01",
    osVersion: "Android 15 Hardened",
    isIsolated: false,
    defaultLog:
      "SELinux=Enforcing; VPN=Diskomlekau-IPSec UP; bg_upload=42MB; sms_otp_perm=NONE; cert_chain=VALID"
  },
  {
    id: "dev-viper-03",
    callsign: "VIPER-03",
    model: "XCover7 Tactical",
    lastSync: "20/16:29 ARD",
    backgroundDataMb: 894,
    riskLevel: "CRITICAL",
    unitCode: "KOOPSUD-03",
    osVersion: "Android 14 Rugged",
    isIsolated: false,
    defaultLog:
      "proc=com.sys.tactical.bridge uid=10294 outbound_socket=185.220.101.4:8443; bg_upload=894MB; perm_req=READ_SMS,RECEIVE_SMS(OTP); sig=UNVERIFIED"
  },
  {
    id: "dev-shadow-09",
    callsign: "SHADOW-09",
    model: "Sonim XP10",
    lastSync: "20/15:29 ARD",
    backgroundDataMb: 318,
    riskLevel: "WATCH",
    unitCode: "DISK-OPS-09",
    osVersion: "Android 14 Mil",
    isIsolated: false,
    defaultLog:
      "proc=svc.telemetri.relay udp_burst=318MB port=51822; cert_pinning=MISMATCH; sms_otp=NONE"
  },
  {
    id: "dev-elang-04",
    callsign: "ELANG-04",
    model: "Pixel 9 Pro Mil",
    lastSync: "20/15:41 ARD",
    backgroundDataMb: 245,
    riskLevel: "WATCH",
    unitCode: "LANUD-HLM-04",
    osVersion: "Android 15 Graphene",
    isIsolated: false,
    defaultLog:
      "proc=audiodaemon_ext bg_data=245MB; notif_listener=OTP_INTERCEPT_ATTEMPT off_hours=02:14"
  },
  {
    id: "dev-rajawali-02",
    callsign: "RAJAWALI-02",
    model: "CAT S75 Sat",
    lastSync: "20/15:18 ARD",
    backgroundDataMb: 64,
    riskLevel: "SECURE",
    unitCode: "SATKOM-02",
    osVersion: "Android 14 Sat-Link",
    isIsolated: false,
    defaultLog:
      "ntn_sat_link=ENCRYPTED_AES256; bg_data=64MB; integrity=VERIFIED"
  },
  {
    id: "dev-garuda-07",
    callsign: "GARUDA-07",
    model: "Toughbook FZ-N1",
    lastSync: "20/14:55 ARD",
    backgroundDataMb: 51,
    riskLevel: "SECURE",
    unitCode: "DISKOM-HQ-07",
    osVersion: "Android 14 Rugged",
    isIsolated: false,
    defaultLog:
      "bootloader=LOCKED; selinux=ENFORCING; bg_data=51MB; zero_touch=ACTIVE"
  },
  {
    id: "dev-cakra-05",
    callsign: "CAKRA-05",
    model: "Armor 24 Tactical",
    lastSync: "20/15:10 ARD",
    backgroundDataMb: 88,
    riskLevel: "SECURE",
    unitCode: "RADAR-05",
    osVersion: "Android 14 Hardened",
    isIsolated: false,
    defaultLog: "vpn_diskomlekau=STABLE; bg_data=88MB; anomalies=0"
  }
];

export const DEFAULT_ALERTS = [
  {
    id: "alt-init-viper-03",
    timestamp: "16:29:14",
    title: "EXFILTRASI C2 & AKSES OTP ILEGAL",
    callsign: "VIPER-03",
    severity: "CRITICAL",
    detail:
      "Terdeteksi koneksi outbound tak dikenal ke 185.220.101.4:8443 (894 MB) disertai permintaan izin READ_SMS/OTP."
  },
  {
    id: "alt-init-shadow-09",
    timestamp: "15:44:02",
    title: "ANOMALI CERT PINNING & BURST UDP",
    callsign: "SHADOW-09",
    severity: "WATCH",
    detail:
      "Lonjakan trafik latar belakang UDP 318 MB pada port 51822 dengan status cert_pinning=MISMATCH."
  },
  {
    id: "alt-init-elang-04",
    timestamp: "15:41:37",
    title: "INTERSEPSI NOTIFIKASI DI LUAR JAM OPERASIONAL",
    callsign: "ELANG-04",
    severity: "WATCH",
    detail:
      "Layanan audiodaemon_ext mencoba membaca NotificationListener (OTP_INTERCEPT_ATTEMPT) pukul 02:14."
  }
];

export const SIMULATED_EVENT_TEMPLATES = [
  {
    title: "ROGUE IMSI CATCHER / DOWNGRADE 2G",
    severity: "CRITICAL",
    targetCallsign: "RAJAWALI-02",
    backgroundDataMbDelta: 410,
    logAppend: "baseband=GSM_DOWNGRADE_2G lac_mismatch=TRUE cipher=A5_0_DISABLED",
    detail:
      "Deteksi pemaksaan downgrade sinyal ke 2G tanpa enkripsi (indikasi Stingray/IMSI Catcher di sekitar sektor operasi)."
  },
  {
    title: "AKTIVASI ADB OVER WI-FI TIDAK SAH",
    severity: "CRITICAL",
    targetCallsign: "CAKRA-05",
    backgroundDataMbDelta: 520,
    logAppend: "adbd_tcp=5555 shell_uid=2000 remote_ip=103.145.12.88",
    detail:
      "Port debugging ADB TCP 5555 terbuka pada antarmuka nirkabel dengan sesi shell jarak jauh mencurigakan."
  },
  {
    title: "DNS TUNNELING BEACON TERDETEKSI",
    severity: "WATCH",
    targetCallsign: "GARUDA-07",
    backgroundDataMbDelta: 190,
    logAppend: "dns_txt_queries=482/min domain=c2-relay.dnstunnel.internal",
    detail:
      "Frekuensi kueri DNS TXT meningkat 482/menit pada latar belakang di luar kanal VPN Diskomlekau."
  },
  {
    title: "MODIFIKASI INTEGRITAS BOOTLOADER",
    severity: "CRITICAL",
    targetCallsign: "GHOST-01",
    backgroundDataMbDelta: 360,
    logAppend: "verified_boot=ORANGE magisk_mount=/sbin/.magisk selinux=PERMISSIVE",
    detail:
      "Status SELinux berubah menjadi PERMISSIVE dan terdeteksi mounting biner root di partisi sistem."
  }
];

export function analyzeDeviceLogLocal(device, rawLogInput) {
  const log = String(rawLogInput || device.defaultLog || "").trim();
  const lower = log.toLowerCase();

  const hasBackdoor =
    /outbound_socket|unverified|adbd_tcp|magisk|selinux=permissive|rootkit|backdoor|185\.220/.test(
      lower
    );
  const hasOtpRisk =
    /read_sms|receive_sms|otp|notif_listener|sms_otp_perm=allow|2g|imsi/.test(lower) &&
    !/sms_otp_perm=none|sms_otp=none/.test(lower);
  const hasTrafficAnomaly =
    device.backgroundDataMb >= 240 ||
    /udp_burst|dns_txt|mismatch|bg_upload=894|bg_data=245|482\/min/.test(lower);

  let riskLevel = "SECURE";
  let threatScore = 12;

  if (device.isIsolated) {
    riskLevel = "ISOLATED";
    threatScore = 15;
  } else if (hasBackdoor || (hasOtpRisk && device.backgroundDataMb >= 300)) {
    riskLevel = "CRITICAL";
    threatScore = 91;
  } else if (hasOtpRisk || hasTrafficAnomaly) {
    riskLevel = "WATCH";
    threatScore = 62;
  }

  const wiretapBackdoorStatus = hasBackdoor
    ? `TERDETEKSI INDIKASI PENYADAPAN / BACKDOOR: Ditemukan proses atau soket outbound tidak terverifikasi (${device.callsign}) yang berpotensi membuka kanal C2 atau eskalasi hak akses.`
    : "BERSIH: Tidak ditemukan biner backdoor, rootkit, maupun koneksi soket C2 tersembunyi pada integritas kernel.";

  const trafficOtpAnomalyStatus = hasOtpRisk
    ? `ANOMALI KRITIS OTP & TRAFIK: Terindikasi percobaan pembacaan SMS/Notifikasi OTP serta lonjakan unggahan latar belakang sebesar ${device.backgroundDataMb} MB.`
    : hasTrafficAnomaly
      ? `PERINGATAN TRAFIK LATAR BELAKANG: Volume data latar belakang mencapai ${device.backgroundDataMb} MB dengan anomali verifikasi sertifikat/UDP.`
      : `NORMAL: Trafik terenkripsi melalui tunnel IPSec Diskomlekau (${device.backgroundDataMb} MB) tanpa akses izin SMS/OTP.`;

  const privacyFilterStatus =
    "AKTIF (COMPLIANT): Filter privasi Diskomlekau menyaring seluruh isi pesan pribadi personel dan hanya mengaudit metadata keamanan serta izin sistem.";

  let irtRecommendation =
    "Pertahankan pemantauan berkala Zero-Touch MDM dan lakukan sinkronisasi sertifikat rutin.";
  if (device.isIsolated) {
    irtRecommendation =
      "Perangkat dalam status KARANTINA PENUH. Lakukan akuisisi citra forensik oleh Tim IRT Diskomlekau sebelum re-enrollment.";
  } else if (riskLevel === "CRITICAL") {
    irtRecommendation =
      "SEGERA klik 'Isolasi Perangkat / Kirim IRT', putus akses VPN/MDM, cabut token sesi personel, dan lakukan dump forensik RAM/Logcat.";
  } else if (riskLevel === "WATCH") {
    irtRecommendation =
      "Lakukan audit paket aplikasi latar belakang, aktifkan pembatasan izin notifikasi/SMS, dan pantau 15 menit ke depan.";
  }

  return {
    deviceId: device.id,
    callsign: device.callsign,
    generatedAt: new Date().toTimeString().slice(0, 8),
    aiModel: "MOSFAD-Local-Forensic-v2",
    wiretapBackdoorStatus,
    trafficOtpAnomalyStatus,
    privacyFilterStatus,
    irtRecommendation,
    riskLevel,
    threatScore,
    alertTitle:
      riskLevel === "CRITICAL"
        ? "INDIKASI BACKDOOR & EKSFILTRASI"
        : riskLevel === "WATCH"
          ? "ANOMALI TRAFIK / IZIN OTP"
          : "AUDIT FORENSIK BERSIH",
    alertDetail:
      riskLevel === "CRITICAL"
        ? `${device.callsign} menunjukkan aktivitas C2/backdoor berisiko tinggi (${device.backgroundDataMb} MB).`
        : riskLevel === "WATCH"
          ? `${device.callsign} memerlukan verifikasi anomali trafik latar belakang (${device.backgroundDataMb} MB).`
          : `${device.callsign} terverifikasi aman dan patuh kebijakan MDM Diskomlekau.`
  };
}
