import type { Op, Operator } from '@/types/ops';

function asRecord(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function pickString(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const rawValue = obj[key];
    if (rawValue === undefined || rawValue === null) continue;
    if (typeof rawValue === 'string' && rawValue.trim() !== '') return rawValue;
    if (typeof rawValue === 'number' && !Number.isNaN(rawValue)) return String(rawValue);
  }
  return '';
}

function pickNumber(obj: Record<string, unknown>, keys: string[]): number {
  for (const key of keys) {
    const rawValue = obj[key];
    if (typeof rawValue === 'number' && !Number.isNaN(rawValue)) return rawValue;
    if (typeof rawValue === 'string' && rawValue.trim() !== '') {
      const parsedNumber = Number(rawValue);
      if (!Number.isNaN(parsedNumber)) return parsedNumber;
    }
  }
  return 0;
}

function pickStringArrayKeys(obj: Record<string, unknown>, keys: string[]): unknown[] {
  for (const key of keys) {
    const rawValue = obj[key];
    if (Array.isArray(rawValue)) return rawValue;
  }
  return [];
}

function normalizeOperator(raw: unknown, index: number): Operator {
  const operatorRecord = asRecord(raw) ?? {};
  const firstName = pickString(operatorRecord, ['firstName', 'first_name', 'FirstName', 'first']);
  const lastName = pickString(operatorRecord, ['lastName', 'last_name', 'LastName', 'last']);
  const id =
    pickString(operatorRecord, ['id', 'operatorId', 'operator_id', 'publicId', 'public_id']) ||
    `${index}-${firstName}-${lastName}`;

  return {
    id,
    firstName,
    lastName,
    opsCompleted: pickNumber(operatorRecord, ['opsCompleted', 'ops_completed', 'OpsCompleted', 'completedOps']),
    reliability: pickNumber(operatorRecord, ['reliability', 'Reliability', 'reliabilityScore']),
    endorsements: pickNumber(operatorRecord, ['endorsements', 'Endorsements', 'endorsementCount']),
  };
}

export function normalizeOp(raw: unknown, index: number): Op {
  const opRecord = asRecord(raw) ?? {};
  const operatorsRaw = pickStringArrayKeys(opRecord, [
    'operators',
    'Operators',
    'assignedOperators',
    'assigned_operators',
    'operatorAssignments',
  ]);

  const title = pickString(opRecord, ['title', 'Title', 'opTitle', 'name', 'description']);
  const publicId = pickString(opRecord, ['publicId', 'public_id', 'PublicId', 'publicID']);
  const opId =
    pickString(opRecord, ['id', 'opId', 'op_id', 'uuid', 'publicId', 'public_id']) ||
    `${index}-${publicId || title}`;

  return {
    id: opId,
    title,
    publicId,
    operatorsNeeded: pickNumber(opRecord, ['operatorsNeeded', 'operators_needed', 'needed', 'headcount']),
    startTime: pickString(opRecord, ['startTime', 'start_time', 'start', 'StartTime', 'startsAt', 'starts_at']),
    endTime: pickString(opRecord, ['endTime', 'end_time', 'end', 'EndTime', 'endsAt', 'ends_at']),
    operators: operatorsRaw.map((item, operatorIndex) => normalizeOperator(item, operatorIndex)),
  };
}

export function normalizeOpsPayload(json: unknown): Op[] {
  if (!Array.isArray(json)) {
    throw new Error('Expected the API to return an array of Ops.');
  }
  return json.map((item, index) => normalizeOp(item, index));
}
