const STORAGE_KEY = 'veryable-operator-attendance-v1';

export type OperatorAttendance = {
  checkInAt?: string;
  checkOutAt?: string;
};

export function attendanceKey(opId: string, operatorId: string): string {
  return `${opId}::${operatorId}`;
}

export function readAllAttendance(): Record<string, OperatorAttendance> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, OperatorAttendance>;
  } catch {
    return {};
  }
}

export function getAttendance(key: string): OperatorAttendance {
  return readAllAttendance()[key] ?? {};
}

export function setAttendance(key: string, next: OperatorAttendance): void {
  const all = readAllAttendance();
  all[key] = next;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
}
