const DB_NAME = "mosfad_diskomlekau_idb";
const DB_VERSION = 1;
const STORE_NAME = "workspace";
const STATE_KEY = "mosfad_real_state_v1";

export const INITIAL_STATE = {
  endpointUrl: "",
  autoPollSec: 0,
  offlineCacheMode: false,
  connectionStatus: "DISCONNECTED", // LIVE | OFFLINE_CACHE | DISCONNECTED
  lastSyncAt: null,
  sourceLabel: "",
  mdmServerUrl: "",
  mdmToken: "",
  enrollmentSettings: {
    enrollment: true,
    allowMgmt: true,
    autoJoin: true
  },
  devices: [],
  alerts: [],
  reportsByDevice: {},
  selectedDeviceId: ""
};

function openIdb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadPersistedWorkspace() {
  try {
    const db = await openIdb();
    const idbData = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(STATE_KEY);
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => reject(getReq.error);
    });
    db.close();
    if (idbData && typeof idbData === "object") {
      return { ...INITIAL_STATE, ...idbData };
    }
  } catch (_) {
    // Fallback to localStorage
  }

  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return { ...INITIAL_STATE, ...parsed };
      }
    }
  } catch (_) {}

  return { ...INITIAL_STATE };
}

export async function savePersistedWorkspace(state) {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch (_) {}

  try {
    const db = await openIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(state, STATE_KEY);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
    db.close();
  } catch (_) {
    // localStorage mirror already saved
  }
}

export async function clearPersistedWorkspace() {
  try {
    localStorage.removeItem(STATE_KEY);
  } catch (_) {}

  try {
    const db = await openIdb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const delReq = store.delete(STATE_KEY);
      delReq.onsuccess = () => resolve();
      delReq.onerror = () => reject(delReq.error);
    });
    db.close();
  } catch (_) {}
}
