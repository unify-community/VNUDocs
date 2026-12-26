import type { MockRole } from "@/lib/data/mock/session-users";

const STORAGE_KEY = "vnudocs:mock-role";
const listeners = new Set<() => void>();

// undefined là chưa đọc localStorage.
let currentRole: MockRole | undefined;

export function parseMockRole(value: string | null): MockRole {
  return value === "student" || value === "locked" || value === "admin"
    ? value
    : "guest";
}

function readStoredRole(): MockRole {
  try {
    return parseMockRole(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    // Trình duyệt chặn localStorage thì coi như khách.
    return "guest";
  }
}

export function getMockRole(): MockRole {
  currentRole ??= readStoredRole();
  return currentRole;
}

/** Server và lần render đầu ở client đều là khách, nên không lệch hydration. */
export function getServerMockRole(): MockRole {
  return "guest";
}

export function setMockRole(role: MockRole): void {
  currentRole = role;
  try {
    window.localStorage.setItem(STORAGE_KEY, role);
  } catch {
    // Không lưu được thì vai chỉ giữ đến khi tải lại trang.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeMockRole(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    // key là null khi tab khác gọi localStorage.clear().
    if (event.key !== null && event.key !== STORAGE_KEY) return;
    currentRole = parseMockRole(event.newValue);
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
