import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
  type ReactNode,
} from 'react'
import {
  DEFAULT_PREFERENCES,
  REPORT_STATUSES,
  ROBOT_LABELS,
  calculateEtaMinutes,
  calculatePriorityScore,
  clampSeverity,
  createId,
  type CampusLocation,
  type IssueType,
  type LocationOverrides,
  type MapFilters,
  type PersistedAppState,
  type QueueSort,
  type Report,
  type ReportSort,
  type ReportStatus,
  type ReporterType,
  type Robot,
  type RobotId,
  type ToastMessage,
} from '../types'
import { DEFAULT_CAMPUS_LOCATIONS, getLocationById, mergeCampusLocations } from '../data/locations'
import { SEED_REPORTS, SEED_ROBOTS } from '../data/mockData'

const STORAGE_KEY = 'western-snow-app-v3'
const LOCATION_DATA_VERSION = 2
const LEGACY_REPORTS_KEY = 'wsr_reports_v2'
const LEGACY_ROBOTS_KEY = 'wsr_robots_v2'
const LEGACY_OPS_KEY = 'wsr_ops_mode'

const DEMO_REPORT_MIGRATIONS: Record<
  string,
  Pick<Report, 'locationId' | 'description'> & Partial<Pick<Report, 'contact'>>
> = {
  'report-western-rd-01': {
    locationId: 'alumni-hall',
    description: 'A high windrow is forcing students into a narrow crossing line beside the Alumni Hall entrance.',
  },
  'report-perth-01': {
    locationId: 'natural-sciences-centre',
    description:
      'A crossing line beside the north entrance is narrowed by plow snow and slush, slowing foot traffic between classes.',
  },
  'report-kings-01': {
    locationId: 'thames-hall',
    description: 'Drifted snow is narrowing the south entrance approach at Thames Hall and creating a difficult pinch point.',
    contact: 'facilities@example.com',
  },
}

type ReducerAction =
  | { type: 'ADD_REPORT'; payload: Report }
  | { type: 'UPDATE_REPORT'; payload: { reportId: string; updates: Partial<Report> } }
  | { type: 'DELETE_REPORT'; payload: { reportId: string } }
  | { type: 'SET_REPORT_STATUS'; payload: { reportId: string; status: ReportStatus; timestamp: string } }
  | {
      type: 'DISPATCH_REPORT'
      payload: { reportId: string; robotId: RobotId; etaMinutes: number; timestamp: string }
    }
  | { type: 'COMPLETE_REPORT'; payload: { reportId: string; timestamp: string } }
  | { type: 'SAVE_LOCATION_OVERRIDE'; payload: { locationId: string; lat: number; lng: number } }
  | { type: 'RESET_LOCATION_OVERRIDE'; payload: { locationId: string } }
  | { type: 'SET_MAP_FILTERS'; payload: MapFilters }
  | { type: 'SET_MAP_VIEW_MODE'; payload: PersistedAppState['preferences']['mapViewMode'] }
  | { type: 'SET_OPS_MODE'; payload: boolean }
  | { type: 'SET_QUEUE_STATUS_FILTER'; payload: PersistedAppState['preferences']['queueStatusFilter'] }
  | { type: 'SET_QUEUE_SORT'; payload: QueueSort }
  | { type: 'SET_REPORT_SORT'; payload: ReportSort }

interface AppContextValue {
  reports: Report[]
  robots: Robot[]
  locations: CampusLocation[]
  locationOverrides: LocationOverrides
  preferences: PersistedAppState['preferences']
  toasts: ToastMessage[]
  addReport: (input: {
    locationId: string
    issueType: IssueType
    severity: number
    description: string
    photoName?: string
    reporterType: ReporterType
    contact?: string
  }) => string
  updateReport: (reportId: string, updates: Partial<Report>) => void
  deleteReport: (reportId: string) => void
  setReportStatus: (reportId: string, status: ReportStatus) => void
  dispatchReport: (reportId: string, robotId?: RobotId) => boolean
  completeReport: (reportId: string) => boolean
  saveLocationCoords: (locationId: string, lat: number, lng: number) => void
  resetLocationCoords: (locationId: string) => void
  setMapFilters: (filters: MapFilters) => void
  setMapViewMode: (mode: PersistedAppState['preferences']['mapViewMode']) => void
  setQueueStatusFilter: (status: PersistedAppState['preferences']['queueStatusFilter']) => void
  setQueueSort: (sort: QueueSort) => void
  setReportSort: (sort: ReportSort) => void
  setOpsMode: (value: boolean) => void
  showToast: (type: ToastMessage['type'], message: string) => void
  dismissToast: (toastId: string) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function safeJsonParse<T>(value: string | null): T | null {
  if (!value) return null
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

function isReportStatus(value: unknown): value is ReportStatus {
  return typeof value === 'string' && (REPORT_STATUSES as readonly string[]).includes(value)
}

function normalizeIssueType(value: unknown): IssueType {
  const issueTypeMap: Record<string, IssueType> = {
    windrow_crossing: 'Windrow Blocking Crossing',
    windrow_curb: 'Windrow Blocking Curb Cut',
    entrance_blocked: 'Entrance Blocked',
    staircase_blocked: 'Staircase Blocked',
    icy_patch: 'Icy Patch',
    slush_buildup: 'Slush Buildup',
    'Windrow Blocking Crossing': 'Windrow Blocking Crossing',
    'Windrow Blocking Curb Cut': 'Windrow Blocking Curb Cut',
    'Entrance Blocked': 'Entrance Blocked',
    'Staircase Blocked': 'Staircase Blocked',
    'Icy Patch': 'Icy Patch',
    'Slush Buildup': 'Slush Buildup',
  }

  return issueTypeMap[String(value)] ?? 'Icy Patch'
}

function normalizeStatus(value: unknown): ReportStatus {
  const statusMap: Record<string, ReportStatus> = {
    new: 'New',
    triaged: 'Triaged',
    in_progress: 'InProgress',
    resolved: 'Resolved',
    New: 'New',
    Triaged: 'Triaged',
    InProgress: 'InProgress',
    Resolved: 'Resolved',
  }

  return statusMap[String(value)] ?? 'New'
}

function normalizeRobotId(value: unknown): RobotId | undefined {
  if (value === 'robot-alpha' || value === 'robot_a') return 'robot-alpha'
  if (value === 'robot-beta' || value === 'robot_b') return 'robot-beta'
  return undefined
}

function normalizeActivityLog(value: unknown): Report['activityLog'] {
  if (!Array.isArray(value)) return []
  return value.map((entry, index) => {
    const candidate = entry as Record<string, unknown>
    return {
      ts: String(candidate.ts ?? candidate.timestamp ?? new Date().toISOString()),
      action: String(candidate.action ?? `Updated ${index + 1}`),
      detail: String(candidate.detail ?? candidate.note ?? candidate.actor ?? ''),
    }
  })
}

function normalizeLegacyReport(value: unknown): Report | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  const locationId = String(candidate.locationId ?? '')
  const fallbackLocation = DEFAULT_CAMPUS_LOCATIONS[0]
  const resolvedLocation =
    getLocationById(locationId) ??
    DEFAULT_CAMPUS_LOCATIONS.find((location) => location.name === candidate.locationName) ??
    fallbackLocation

  const createdAt = String(candidate.createdAt ?? new Date().toISOString())
  const status = normalizeStatus(candidate.status)
  const assignedRobotId = normalizeRobotId(candidate.assignedRobotId ?? candidate.assignedRobot)

  return {
    id: String(candidate.id ?? createId('report')),
    locationId: resolvedLocation.id,
    issueType: normalizeIssueType(candidate.issueType),
    severity: clampSeverity(Number(candidate.severity ?? 3)),
    description: String(candidate.description ?? ''),
    photoName: candidate.photoName ? String(candidate.photoName) : undefined,
    reporterType: (candidate.reporterType as ReporterType) ?? 'anonymous',
    contact: candidate.contact ? String(candidate.contact) : undefined,
    status,
    createdAt,
    updatedAt: String(candidate.updatedAt ?? createdAt),
    assignedRobotId,
    priorityScore: 0,
    etaMinutes:
      status === 'InProgress'
        ? Number(candidate.etaMinutes ?? calculateEtaMinutes(normalizeIssueType(candidate.issueType), Number(candidate.severity ?? 3)))
        : null,
    activityLog: normalizeActivityLog(candidate.activityLog),
  }
}

function normalizeLegacyRobot(value: unknown): Robot | null {
  if (!value || typeof value !== 'object') return null
  const candidate = value as Record<string, unknown>
  const id = normalizeRobotId(candidate.id)
  if (!id) return null

  return {
    id,
    name: id === 'robot-alpha' ? 'Robot A' : 'Robot B',
    status: String(candidate.status).toLowerCase() === 'busy' ? 'Busy' : 'Available',
    batteryPct: Math.max(0, Math.min(100, Math.round(Number(candidate.batteryPct ?? candidate.battery ?? 80)))),
    currentReportId: candidate.currentReportId
      ? String(candidate.currentReportId)
      : candidate.currentTaskId
        ? String(candidate.currentTaskId)
        : null,
    etaMinutes: candidate.etaMinutes === null || candidate.etaMinutes === undefined
      ? null
      : Number(candidate.etaMinutes),
    lastUpdated: String(candidate.lastUpdated ?? new Date().toISOString()),
  }
}

function migrateSeedReportLocations(reports: Report[]): Report[] {
  return reports.map((report) => {
    const migration = DEMO_REPORT_MIGRATIONS[report.id]
    return migration ? { ...report, ...migration } : report
  })
}

function recomputeReports(reports: Report[]): Report[] {
  const activeCountsByLocation = reports
    .filter((report) => report.status !== 'Resolved')
    .reduce<Record<string, number>>((counts, report) => {
      counts[report.locationId] = (counts[report.locationId] ?? 0) + 1
      return counts
    }, {})

  return reports.map((report) => ({
    ...report,
    severity: clampSeverity(report.severity),
    etaMinutes:
      report.status === 'InProgress'
        ? report.etaMinutes ?? calculateEtaMinutes(report.issueType, report.severity)
        : null,
    priorityScore: calculatePriorityScore(report, activeCountsByLocation[report.locationId] ?? 1),
  }))
}

function syncRobotsWithReports(robots: Robot[], reports: Report[]): Robot[] {
  return robots.map((robot) => {
    const activeReport = reports.find(
      (report) => report.id === robot.currentReportId && report.status === 'InProgress',
    )

    if (!activeReport) {
      return {
        ...robot,
        status: 'Available',
        currentReportId: null,
        etaMinutes: null,
      }
    }

    return {
      ...robot,
      status: 'Busy',
      currentReportId: activeReport.id,
      etaMinutes: activeReport.etaMinutes,
    }
  })
}

function appendLog(report: Report, action: string, detail: string, timestamp: string): Report {
  return {
    ...report,
    updatedAt: timestamp,
    activityLog: [...report.activityLog, { ts: timestamp, action, detail }],
  }
}

function reducer(state: PersistedAppState, action: ReducerAction): PersistedAppState {
  switch (action.type) {
    case 'ADD_REPORT': {
      const reports = recomputeReports([action.payload, ...state.reports])
      return { ...state, reports, robots: syncRobotsWithReports(state.robots, reports) }
    }

    case 'UPDATE_REPORT': {
      const reports = recomputeReports(
        state.reports.map((report) => {
          if (report.id !== action.payload.reportId) return report
          const nextIssueType = action.payload.updates.issueType ?? report.issueType
          const nextSeverity = action.payload.updates.severity ?? report.severity

          return {
            ...report,
            ...action.payload.updates,
            severity: clampSeverity(nextSeverity),
            issueType: nextIssueType,
            updatedAt: new Date().toISOString(),
            etaMinutes:
              report.status === 'InProgress'
                ? calculateEtaMinutes(nextIssueType, clampSeverity(nextSeverity))
                : report.status === 'Resolved'
                  ? null
                  : report.etaMinutes,
          }
        }),
      )

      return { ...state, reports, robots: syncRobotsWithReports(state.robots, reports) }
    }

    case 'DELETE_REPORT': {
      const reports = recomputeReports(
        state.reports.filter((report) => report.id !== action.payload.reportId),
      )
      return { ...state, reports, robots: syncRobotsWithReports(state.robots, reports) }
    }

    case 'SET_REPORT_STATUS': {
      const reports = recomputeReports(
        state.reports.map((report) => {
          if (report.id !== action.payload.reportId) return report
          const next = appendLog(
            report,
            'Status changed',
            `Moved to ${action.payload.status}.`,
            action.payload.timestamp,
          )

          return {
            ...next,
            status: action.payload.status,
            etaMinutes: action.payload.status === 'Resolved' ? null : report.etaMinutes,
          }
        }),
      )
      return { ...state, reports, robots: syncRobotsWithReports(state.robots, reports) }
    }

    case 'DISPATCH_REPORT': {
      const reports = recomputeReports(
        state.reports.map((report) => {
          if (report.id !== action.payload.reportId) return report
          return appendLog(
            {
              ...report,
              status: 'InProgress',
              assignedRobotId: action.payload.robotId,
              etaMinutes: action.payload.etaMinutes,
            },
            'Dispatched',
            `${ROBOT_LABELS[action.payload.robotId]} assigned. ETA ${action.payload.etaMinutes} min.`,
            action.payload.timestamp,
          )
        }),
      )

      const robots: Robot[] = state.robots.map((robot): Robot => {
        if (robot.id === action.payload.robotId) {
          return {
            ...robot,
            status: 'Busy',
            currentReportId: action.payload.reportId,
            etaMinutes: action.payload.etaMinutes,
            lastUpdated: action.payload.timestamp,
          }
        }

        if (robot.currentReportId === action.payload.reportId) {
          return {
            ...robot,
            status: 'Available',
            currentReportId: null,
            etaMinutes: null,
            lastUpdated: action.payload.timestamp,
          }
        }

        return robot
      })

      return { ...state, reports, robots }
    }

    case 'COMPLETE_REPORT': {
      const target = state.reports.find((report) => report.id === action.payload.reportId)
      const robotId = target?.assignedRobotId

      const reports = recomputeReports(
        state.reports.map((report) => {
          if (report.id !== action.payload.reportId) return report
          return appendLog(
            {
              ...report,
              status: 'Resolved',
              etaMinutes: null,
            },
            'Resolved',
            robotId
              ? `${ROBOT_LABELS[robotId]} finished the route and reopened access.`
              : 'Report marked complete.',
            action.payload.timestamp,
          )
        }),
      )

      const robots: Robot[] = state.robots.map((robot): Robot => {
        if (robot.currentReportId === action.payload.reportId) {
          return {
            ...robot,
            status: 'Available',
            currentReportId: null,
            etaMinutes: null,
            lastUpdated: action.payload.timestamp,
          }
        }

        return robot
      })

      return { ...state, reports, robots }
    }

    case 'SAVE_LOCATION_OVERRIDE': {
      return {
        ...state,
        locationOverrides: {
          ...state.locationOverrides,
          [action.payload.locationId]: {
            lat: action.payload.lat,
            lng: action.payload.lng,
          },
        },
      }
    }

    case 'RESET_LOCATION_OVERRIDE': {
      const nextOverrides = { ...state.locationOverrides }
      delete nextOverrides[action.payload.locationId]
      return { ...state, locationOverrides: nextOverrides }
    }

    case 'SET_MAP_FILTERS':
      return {
        ...state,
        preferences: {
          ...state.preferences,
          mapFilters: action.payload,
        },
      }

    case 'SET_MAP_VIEW_MODE':
      return {
        ...state,
        preferences: {
          ...state.preferences,
          mapViewMode: action.payload,
        },
      }

    case 'SET_OPS_MODE':
      return {
        ...state,
        preferences: {
          ...state.preferences,
          isOpsMode: action.payload,
        },
      }

    case 'SET_QUEUE_STATUS_FILTER':
      return {
        ...state,
        preferences: {
          ...state.preferences,
          queueStatusFilter: action.payload,
        },
      }

    case 'SET_QUEUE_SORT':
      return {
        ...state,
        preferences: {
          ...state.preferences,
          queueSort: action.payload,
        },
      }

    case 'SET_REPORT_SORT':
      return {
        ...state,
        preferences: {
          ...state.preferences,
          reportSort: action.payload,
        },
      }

    default:
      return state
  }
}

function loadInitialState(): PersistedAppState {
  const current = safeJsonParse<PersistedAppState>(localStorage.getItem(STORAGE_KEY))
  if (current) {
    const reports = recomputeReports(
      migrateSeedReportLocations(
        current.reports.map((report) => normalizeLegacyReport(report) ?? report),
      ),
    )
    const robots = syncRobotsWithReports(current.robots.map((robot) => normalizeLegacyRobot(robot) ?? robot), reports)
    const shouldResetLocationOverrides = current.locationDataVersion !== LOCATION_DATA_VERSION
    return {
      reports,
      robots,
      locationOverrides: shouldResetLocationOverrides ? {} : current.locationOverrides ?? {},
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...current.preferences,
        mapFilters: { ...DEFAULT_PREFERENCES.mapFilters, ...current.preferences?.mapFilters },
      },
    }
  }

  const legacyReports = safeJsonParse<unknown[]>(localStorage.getItem(LEGACY_REPORTS_KEY)) ?? []
  const legacyRobots = safeJsonParse<unknown[]>(localStorage.getItem(LEGACY_ROBOTS_KEY)) ?? []
  const legacyOpsMode = safeJsonParse<boolean>(localStorage.getItem(LEGACY_OPS_KEY)) ?? false

  if (legacyReports.length || legacyRobots.length) {
    const reports = recomputeReports(
      migrateSeedReportLocations(
        legacyReports
          .map((item) => normalizeLegacyReport(item))
          .filter((report): report is Report => Boolean(report)),
      ),
    )
    const robots = syncRobotsWithReports(
      legacyRobots
        .map((item) => normalizeLegacyRobot(item))
        .filter((robot): robot is Robot => Boolean(robot)),
      reports,
    )

    return {
      reports: reports.length ? reports : recomputeReports(SEED_REPORTS),
      robots: robots.length ? robots : syncRobotsWithReports(SEED_ROBOTS, reports.length ? reports : recomputeReports(SEED_REPORTS)),
      locationOverrides: {},
      preferences: {
        ...DEFAULT_PREFERENCES,
        isOpsMode: legacyOpsMode,
      },
    }
  }

  const reports = recomputeReports(SEED_REPORTS)
  return {
    reports,
    robots: syncRobotsWithReports(SEED_ROBOTS, reports),
    locationOverrides: {},
    preferences: DEFAULT_PREFERENCES,
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        ...state,
        locationDataVersion: LOCATION_DATA_VERSION,
      }),
    )
  }, [state])

  const locations = useMemo(
    () => mergeCampusLocations(state.locationOverrides),
    [state.locationOverrides],
  )

  const showToast = useCallback((type: ToastMessage['type'], message: string) => {
    const id = createId('toast')
    setToasts((current) => [...current, { id, type, message }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 4500)
  }, [])

  const dismissToast = useCallback((toastId: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== toastId))
  }, [])

  const addReport = useCallback<AppContextValue['addReport']>((input) => {
    const timestamp = new Date().toISOString()
    const reportId = createId('report')
    const report: Report = {
      id: reportId,
      locationId: input.locationId,
      issueType: input.issueType,
      severity: clampSeverity(input.severity),
      description: input.description.trim(),
      photoName: input.photoName,
      reporterType: input.reporterType,
      contact: input.contact?.trim() || undefined,
      status: 'New',
      createdAt: timestamp,
      updatedAt: timestamp,
      priorityScore: 0,
      etaMinutes: null,
      activityLog: [
        {
          ts: timestamp,
          action: 'Reported',
          detail: 'New report submitted from the reporting form.',
        },
      ],
    }

    dispatch({ type: 'ADD_REPORT', payload: report })
    showToast('success', 'Report submitted. It is now in the live queue.')
    return reportId
  }, [showToast])

  const updateReport = useCallback<AppContextValue['updateReport']>((reportId, updates) => {
    dispatch({ type: 'UPDATE_REPORT', payload: { reportId, updates } })
  }, [])

  const deleteReport = useCallback<AppContextValue['deleteReport']>((reportId) => {
    dispatch({ type: 'DELETE_REPORT', payload: { reportId } })
    showToast('info', 'Report removed from the queue.')
  }, [showToast])

  const setReportStatus = useCallback<AppContextValue['setReportStatus']>((reportId, status) => {
    dispatch({
      type: 'SET_REPORT_STATUS',
      payload: {
        reportId,
        status,
        timestamp: new Date().toISOString(),
      },
    })
  }, [])

  const dispatchReport = useCallback<AppContextValue['dispatchReport']>((reportId, robotId) => {
    const report = state.reports.find((item) => item.id === reportId)
    if (!report) return false

    const availableRobots = state.robots
      .filter((robot) => robot.status === 'Available')
      .sort((left, right) => right.batteryPct - left.batteryPct)

    const selectedRobot = robotId
      ? availableRobots.find((robot) => robot.id === robotId)
      : availableRobots[0]

    if (!selectedRobot) {
      showToast('warning', 'No robots available')
      return false
    }

    const etaMinutes = calculateEtaMinutes(report.issueType, report.severity)
    const timestamp = new Date().toISOString()
    const locationName = getLocationById(report.locationId, state.locationOverrides)?.name ?? report.locationId

    dispatch({
      type: 'DISPATCH_REPORT',
      payload: {
        reportId,
        robotId: selectedRobot.id,
        etaMinutes,
        timestamp,
      },
    })

    showToast(
      'success',
      `${selectedRobot.name} dispatched to ${locationName} (ETA: ${etaMinutes} min).`,
    )
    return true
  }, [showToast, state.locationOverrides, state.reports, state.robots])

  const completeReport = useCallback<AppContextValue['completeReport']>((reportId) => {
    const report = state.reports.find((item) => item.id === reportId)
    if (!report) return false

    const robot = state.robots.find((item) => item.currentReportId === reportId)

    dispatch({
      type: 'COMPLETE_REPORT',
      payload: {
        reportId,
        timestamp: new Date().toISOString(),
      },
    })

    showToast(
      'success',
      robot ? `Completed. ${robot.name} is now available.` : 'Report marked complete.',
    )
    return true
  }, [showToast, state.reports, state.robots])

  const saveLocationCoords = useCallback<AppContextValue['saveLocationCoords']>((locationId, lat, lng) => {
    dispatch({ type: 'SAVE_LOCATION_OVERRIDE', payload: { locationId, lat, lng } })
    const locationName = getLocationById(locationId)?.name ?? locationId
    showToast('success', `Saved coordinates for ${locationName}.`)
  }, [showToast])

  const resetLocationCoords = useCallback<AppContextValue['resetLocationCoords']>((locationId) => {
    dispatch({ type: 'RESET_LOCATION_OVERRIDE', payload: { locationId } })
    const locationName = getLocationById(locationId)?.name ?? locationId
    showToast('info', `Reset ${locationName} to default coordinates.`)
  }, [showToast])

  const value = useMemo<AppContextValue>(() => ({
    reports: state.reports,
    robots: state.robots,
    locations,
    locationOverrides: state.locationOverrides,
    preferences: state.preferences,
    toasts,
    addReport,
    updateReport,
    deleteReport,
    setReportStatus,
    dispatchReport,
    completeReport,
    saveLocationCoords,
    resetLocationCoords,
    setMapFilters: (filters) => dispatch({ type: 'SET_MAP_FILTERS', payload: filters }),
    setMapViewMode: (mode) => dispatch({ type: 'SET_MAP_VIEW_MODE', payload: mode }),
    setQueueStatusFilter: (status) => dispatch({ type: 'SET_QUEUE_STATUS_FILTER', payload: status }),
    setQueueSort: (sort) => dispatch({ type: 'SET_QUEUE_SORT', payload: sort }),
    setReportSort: (sort) => dispatch({ type: 'SET_REPORT_SORT', payload: sort }),
    setOpsMode: (value) => dispatch({ type: 'SET_OPS_MODE', payload: value }),
    showToast,
    dismissToast,
  }), [
    addReport,
    completeReport,
    deleteReport,
    dismissToast,
    dispatchReport,
    locations,
    resetLocationCoords,
    saveLocationCoords,
    setReportStatus,
    showToast,
    state.locationOverrides,
    state.preferences,
    state.reports,
    state.robots,
    toasts,
    updateReport,
  ])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp must be used inside AppProvider')
  }
  return context
}
