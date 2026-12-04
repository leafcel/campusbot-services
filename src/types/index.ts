export const ISSUE_TYPES = [
  'Windrow Blocking Crossing',
  'Windrow Blocking Curb Cut',
  'Entrance Blocked',
  'Staircase Blocked',
  'Icy Patch',
  'Slush Buildup',
] as const

export type IssueType = (typeof ISSUE_TYPES)[number]

export const REPORT_STATUSES = ['New', 'Triaged', 'InProgress', 'Resolved'] as const
export type ReportStatus = (typeof REPORT_STATUSES)[number]

export const ROBOT_STATUSES = ['Available', 'Busy'] as const
export type RobotStatus = (typeof ROBOT_STATUSES)[number]

export type ReporterType = 'student' | 'staff' | 'anonymous'
export type RobotId = 'robot-alpha' | 'robot-beta'
export type QueueSort = 'priority' | 'newest' | 'severity'
export type ReportSort = 'priority' | 'newest'
export type MapViewMode = 'standard' | 'editor'
export type LocationCategory =
  | 'building'
  | 'residence'
  | 'crossing'
  | 'entrance'
  | 'bus-stop'
  | 'parking'
  | 'other'

export interface ActivityLogEntry {
  ts: string
  action: string
  detail: string
}

export interface CampusLocation {
  id: string
  name: string
  lat: number
  lng: number
  category: LocationCategory
  description?: string
}

export interface Report {
  id: string
  locationId: string
  issueType: IssueType
  severity: number
  description: string
  photoName?: string
  reporterType: ReporterType
  contact?: string
  status: ReportStatus
  createdAt: string
  updatedAt: string
  assignedRobotId?: RobotId
  priorityScore: number
  etaMinutes: number | null
  activityLog: ActivityLogEntry[]
}

export interface Robot {
  id: RobotId
  name: string
  status: RobotStatus
  batteryPct: number
  currentReportId: string | null
  etaMinutes: number | null
  lastUpdated: string
}

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  message: string
}

export interface MapFilters {
  issueType: IssueType | 'All'
  severity: number | 'All'
  status: ReportStatus | 'All'
}

export interface UserPreferences {
  isOpsMode: boolean
  mapFilters: MapFilters
  mapViewMode: MapViewMode
  queueStatusFilter: ReportStatus | 'All'
  queueSort: QueueSort
  reportSort: ReportSort
}

export type LocationOverrides = Record<string, Pick<CampusLocation, 'lat' | 'lng'>>

export interface PersistedAppState {
  reports: Report[]
  robots: Robot[]
  locationOverrides: LocationOverrides
  preferences: UserPreferences
  locationDataVersion?: number
}

export const DEFAULT_MAP_FILTERS: MapFilters = {
  issueType: 'All',
  severity: 'All',
  status: 'All',
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  isOpsMode: false,
  mapFilters: DEFAULT_MAP_FILTERS,
  mapViewMode: 'standard',
  queueStatusFilter: 'All',
  queueSort: 'priority',
  reportSort: 'newest',
}

export const ISSUE_TYPE_ICONS: Record<IssueType, string> = {
  'Windrow Blocking Crossing': 'Crossing',
  'Windrow Blocking Curb Cut': 'Curb Cut',
  'Entrance Blocked': 'Entrance',
  'Staircase Blocked': 'Stairs',
  'Icy Patch': 'Ice',
  'Slush Buildup': 'Slush',
}

export const ROBOT_LABELS: Record<RobotId, string> = {
  'robot-alpha': 'Robot A',
  'robot-beta': 'Robot B',
}

export const ISSUE_TYPE_BASE_MINUTES: Record<IssueType, number> = {
  'Windrow Blocking Crossing': 18,
  'Windrow Blocking Curb Cut': 16,
  'Entrance Blocked': 14,
  'Staircase Blocked': 20,
  'Icy Patch': 10,
  'Slush Buildup': 12,
}

export const SEVERITY_MULTIPLIERS: Record<number, number> = {
  1: 0.8,
  2: 0.9,
  3: 1,
  4: 1.15,
  5: 1.3,
}

export function clampSeverity(value: number): number {
  return Math.max(1, Math.min(5, Math.round(value)))
}

export function calculateEtaMinutes(issueType: IssueType, severity: number): number {
  const baseMinutes = ISSUE_TYPE_BASE_MINUTES[issueType]
  const multiplier = SEVERITY_MULTIPLIERS[clampSeverity(severity)] ?? 1
  return Math.round(baseMinutes * multiplier + 6)
}

export function calculatePriorityScore(
  report: Pick<Report, 'severity' | 'createdAt'>,
  activeReportsAtLocation: number,
  now = Date.now(),
): number {
  const severityWeight = clampSeverity(report.severity) * 10
  const minutesWaiting = Math.max(0, (now - new Date(report.createdAt).getTime()) / 60_000)
  const waitingBonus = minutesWaiting / 10
  const duplicatesBonus = Math.max(0, activeReportsAtLocation - 1) * 3

  // Keep the queue deterministic: severity dominates, then wait time, then local duplicates.
  return Math.round(severityWeight + waitingBonus + duplicatesBonus)
}

export function severityColor(severity: number): string {
  if (severity >= 5) return '#c42828'
  if (severity >= 4) return '#e36b20'
  if (severity >= 3) return '#d3a230'
  if (severity >= 2) return '#3b8c74'
  return '#6b7280'
}

export function severityLabel(severity: number): string {
  if (severity >= 5) return 'Critical'
  if (severity >= 4) return 'High'
  if (severity >= 3) return 'Elevated'
  if (severity >= 2) return 'Moderate'
  return 'Low'
}

export function formatStatus(status: ReportStatus): string {
  return status === 'InProgress' ? 'In Progress' : status
}

export function formatRelativeTime(timestamp: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(timestamp).getTime()) / 60_000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} hr ago`
  return new Date(timestamp).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
  })
}

export function formatTimestamp(timestamp: string): string {
  return new Date(timestamp).toLocaleString('en-CA', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function getEstimatedAverageEta(reports: Report[]): number | null {
  const activeEta = reports.filter(
    (report) => report.status === 'InProgress' && report.etaMinutes !== null,
  )
  if (!activeEta.length) return null
  const total = activeEta.reduce((sum, report) => sum + (report.etaMinutes ?? 0), 0)
  return Math.round(total / activeEta.length)
}

export function getHighPriorityCount(reports: Report[]): number {
  const active = reports
    .filter((report) => report.status !== 'Resolved')
    .sort((left, right) => right.priorityScore - left.priorityScore)

  if (!active.length) return 0
  return Math.ceil(active.length / 4)
}

export function createId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`
}
