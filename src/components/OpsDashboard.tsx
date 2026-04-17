'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import Container from '@mui/material/Container';
import type { Op, Operator } from '@/types/ops';
import { normalizeOpsPayload } from '@/lib/normalizeOps';
import {
  attendanceKey,
  getAttendance,
  readAllAttendance,
  setAttendance,
  type OperatorAttendance,
} from '@/lib/operatorAttendance';

const API_URL = 'https://frontend-challenge.veryableops.com/';

type SortField = 'default' | 'name' | 'opsCompleted' | 'reliability';

function formatDateTime(value: string): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(d);
}

function formatReliability(value: number): string {
  if (value > 0 && value <= 1) {
    return `${Math.round(value * 1000) / 10}%`;
  }
  return `${Math.round(value)}%`;
}

function toDatetimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function datetimeLocalToIso(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
}

function filterOps(ops: Op[], query: string): Op[] {
  const q = query.trim().toLowerCase();
  if (!q) return ops;

  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return ops;

  const includesAll = (value: string): boolean => tokens.every((token) => value.includes(token));

  return ops.reduce<Op[]>((acc, op) => {
    const opSearchText = `${op.title} ${op.publicId}`.toLowerCase();

    // If the Op-level metadata matches, keep all operators.
    if (includesAll(opSearchText)) {
      acc.push(op);
      return acc;
    }

    // Otherwise, only keep matching operator rows inside this Op.
    const matchingOperators = op.operators.filter((operator) => {
      const fullName = `${operator.firstName} ${operator.lastName}`.trim().toLowerCase();
      const reverseName = `${operator.lastName} ${operator.firstName}`.trim().toLowerCase();
      return includesAll(fullName) || includesAll(reverseName);
    });

    if (matchingOperators.length > 0) {
      acc.push({ ...op, operators: matchingOperators });
    }
    return acc;
  }, []);
}

function sortOperators(operators: Operator[], sortField: SortField): Operator[] {
  const list = [...operators];
  if (sortField === 'name') {
    list.sort((a, b) =>
      `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`, undefined, {
        sensitivity: 'base',
      }),
    );
  } else if (sortField === 'opsCompleted') {
    list.sort((a, b) => b.opsCompleted - a.opsCompleted);
  } else if (sortField === 'reliability') {
    list.sort((a, b) => b.reliability - a.reliability);
  }
  return list;
}

type TimeDialogMode = 'checkIn' | 'checkOut';

export default function OpsDashboard() {
  const [ops, setOps] = useState<Op[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState<SortField>('default');
  const [attendanceMap, setAttendanceMap] = useState<Record<string, OperatorAttendance>>({});
  const [timeDialog, setTimeDialog] = useState<{
    open: boolean;
    mode: TimeDialogMode;
    storageKey: string;
    value: string;
  }>({ open: false, mode: 'checkIn', storageKey: '', value: '' });

  useEffect(() => {
    setAttendanceMap(readAllAttendance());
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(API_URL, { cache: 'no-store' });
        if (!res.ok) {
          throw new Error(`Request failed with status ${res.status}.`);
        }
        const json: unknown = await res.json();
        if (cancelled) return;
        setOps(normalizeOpsPayload(json));
      } catch (e) {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : 'Something went wrong while loading Ops.';
        setError(message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredOps = useMemo(() => filterOps(ops, search), [ops, search]);

  const openTimeDialog = useCallback((mode: TimeDialogMode, storageKey: string) => {
    setTimeDialog({
      open: true,
      mode,
      storageKey,
      value: toDatetimeLocalValue(new Date()),
    });
  }, []);

  const closeTimeDialog = useCallback(() => {
    setTimeDialog((prev) => ({ ...prev, open: false }));
  }, []);

  const persistAttendance = useCallback((storageKey: string, next: OperatorAttendance) => {
    setAttendance(storageKey, next);
    setAttendanceMap(readAllAttendance());
  }, []);

  const confirmTimeDialog = useCallback(() => {
    const iso = datetimeLocalToIso(timeDialog.value);
    const current = getAttendance(timeDialog.storageKey);
    if (timeDialog.mode === 'checkIn') {
      persistAttendance(timeDialog.storageKey, { ...current, checkInAt: iso });
    } else {
      persistAttendance(timeDialog.storageKey, { ...current, checkOutAt: iso });
    }
    closeTimeDialog();
  }, [closeTimeDialog, persistAttendance, timeDialog]);

  return (
    <Box sx={{ bgcolor: 'neutral.background', minHeight: '100vh', py: 3 }}>
      <Container maxWidth="lg">
        <Stack spacing={2}>
          <Stack spacing={0.5}>
            <Typography variant="h1">Ops</Typography>
            <Typography variant="body2" color="text.secondary">
              Live data from the Veryable challenge API, with local check-in and check-out times.
            </Typography>
          </Stack>

          {error ? (
            <Alert severity="error" role="alert">
              {error}
            </Alert>
          ) : null}

          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }}>
            <TextField
              id="ops-search-input"
              label="Search"
              placeholder="Operator name, Op title, or Public ID"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              fullWidth
              disabled={loading}
            />
            <FormControl sx={{ minWidth: { md: 240 }, width: { xs: '100%', md: 'auto' } }} disabled={loading}>
              <InputLabel id="sort-operators-label">Sort operators</InputLabel>
              <Select
                id="sort-operators-select"
                labelId="sort-operators-label"
                label="Sort operators"
                value={sortField}
                onChange={(e) => setSortField(e.target.value as SortField)}
              >
                <MenuItem value="default">Default order</MenuItem>
                <MenuItem value="name">First &amp; last name</MenuItem>
                <MenuItem value="opsCompleted">Ops completed</MenuItem>
                <MenuItem value="reliability">Reliability</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {loading ? (
            <Stack alignItems="center" py={6}>
              <CircularProgress aria-label="Loading Ops" />
            </Stack>
          ) : null}

          {!loading && !error
            ? filteredOps.map((op) => (
                <Card key={op.id} variant="outlined" sx={{ bgcolor: 'background.paper' }}>
                  <CardHeader
                    title={op.title || 'Untitled Op'}
                    subheader={
                      <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ pt: 0.5 }}>
                        <Typography variant="body2" color="text.secondary">
                          Public ID: <strong>{op.publicId || '—'}</strong>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Operators needed: <strong>{op.operatorsNeeded}</strong>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          Start: <strong>{formatDateTime(op.startTime)}</strong>
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          End: <strong>{formatDateTime(op.endTime)}</strong>
                        </Typography>
                      </Stack>
                    }
                  />
                  <CardContent sx={{ pt: 0 }}>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: { xs: 'block', md: 'none' }, mb: 1 }}
                    >
                      Swipe horizontally to view all table columns.
                    </Typography>
                    <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
                      <Table size="small" sx={{ minWidth: 900 }}>
                      <TableHead>
                        <TableRow>
                          <TableCell>Operator</TableCell>
                          <TableCell align="right">Ops completed</TableCell>
                          <TableCell align="right">Reliability</TableCell>
                          <TableCell align="right">Endorsements</TableCell>
                          <TableCell>Attendance</TableCell>
                          <TableCell align="right">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {sortOperators(op.operators, sortField).map((operator) => {
                          const key = attendanceKey(op.id, operator.id);
                          const attendance = attendanceMap[key] ?? getAttendance(key);
                          const hasCheckIn = Boolean(attendance.checkInAt);
                          const hasCheckOut = Boolean(attendance.checkOutAt);
                          return (
                            <TableRow key={`${op.id}-${operator.id}`} hover>
                              <TableCell>
                                <Typography fontWeight={600}>
                                  {`${operator.firstName} ${operator.lastName}`.trim() || '—'}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">{operator.opsCompleted}</TableCell>
                              <TableCell align="right">{formatReliability(operator.reliability)}</TableCell>
                              <TableCell align="right">{operator.endorsements}</TableCell>
                              <TableCell sx={{ minWidth: 220 }}>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {hasCheckIn ? `Checked in: ${formatDateTime(attendance.checkInAt!)}` : 'Not checked in'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" display="block">
                                  {hasCheckOut
                                    ? `Checked out: ${formatDateTime(attendance.checkOutAt!)}`
                                    : 'Not checked out'}
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Stack direction="row" spacing={1} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
                                  <Button
                                    size="small"
                                    variant="contained"
                                    disabled={hasCheckIn}
                                    onClick={() => openTimeDialog('checkIn', key)}
                                  >
                                    Check in
                                  </Button>
                                  <Button
                                    size="small"
                                    variant="outlined"
                                    disabled={!hasCheckIn || hasCheckOut}
                                    onClick={() => openTimeDialog('checkOut', key)}
                                  >
                                    Check out
                                  </Button>
                                </Stack>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              ))
            : null}

          {!loading && !error && ops.length > 0 && filteredOps.length === 0 ? (
            <Alert severity="info">No Ops match your search.</Alert>
          ) : null}

          {!loading && !error && ops.length === 0 ? (
            <Alert severity="info">No Ops were returned from the API.</Alert>
          ) : null}
        </Stack>
      </Container>

      <Dialog open={timeDialog.open} onClose={closeTimeDialog} fullWidth maxWidth="xs">
        <DialogTitle>{timeDialog.mode === 'checkIn' ? 'Check in time' : 'Check out time'}</DialogTitle>
        <DialogContent>
          <TextField
            id="attendance-time-input"
            margin="dense"
            label="Time"
            type="datetime-local"
            fullWidth
            InputLabelProps={{ shrink: true }}
            value={timeDialog.value}
            onChange={(e) => setTimeDialog((prev) => ({ ...prev, value: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeTimeDialog}>Cancel</Button>
          <Button onClick={confirmTimeDialog} variant="contained">
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
