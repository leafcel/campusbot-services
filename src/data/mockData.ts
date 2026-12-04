import {
  calculateEtaMinutes,
  calculatePriorityScore,
  type ActivityLogEntry,
  type Report,
  type ReportStatus,
  type Robot,
  type RobotId,
} from '../types'

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString()
}

function buildActivityLog(entries: Array<[number, string, string]>): ActivityLogEntry[] {
  return entries.map(([hours, action, detail]) => ({
    ts: hoursAgo(hours),
    action,
    detail,
  }))
}

function buildReport(input: {
  id: string
  locationId: string
  issueType: Report['issueType']
  severity: number
  description: string
  reporterType: Report['reporterType']
  contact?: string
  status: ReportStatus
  createdHoursAgo: number
  updatedHoursAgo: number
  assignedRobotId?: RobotId
  activityLog: ActivityLogEntry[]
}): Report {
  const createdAt = hoursAgo(input.createdHoursAgo)
  const updatedAt = hoursAgo(input.updatedHoursAgo)
  return {
    id: input.id,
    locationId: input.locationId,
    issueType: input.issueType,
    severity: input.severity,
    description: input.description,
    reporterType: input.reporterType,
    contact: input.contact,
    status: input.status,
    createdAt,
    updatedAt,
    assignedRobotId: input.assignedRobotId,
    priorityScore: 0,
    etaMinutes:
      input.status === 'InProgress'
        ? calculateEtaMinutes(input.issueType, input.severity)
        : null,
    activityLog: input.activityLog,
  }
}

const rawReports: Report[] = [
  buildReport({
    id: 'report-ucc-01',
    locationId: 'ucc',
    issueType: 'Windrow Blocking Curb Cut',
    severity: 5,
    description:
      'A plow windrow is blocking the south curb cut outside the UCC. Mobility devices cannot pass through.',
    reporterType: 'staff',
    contact: 'facilities@example.com',
    status: 'InProgress',
    createdHoursAgo: 4.5,
    updatedHoursAgo: 0.4,
    assignedRobotId: 'robot-alpha',
    activityLog: buildActivityLog([
      [4.5, 'Reported', 'Submitted by campus operations lead.'],
      [3.9, 'Triaged', 'Severity confirmed after patrol review.'],
      [0.4, 'Dispatched', 'Robot A sent to the UCC curb cut.'],
    ]),
  }),
  buildReport({
    id: 'report-weldon-01',
    locationId: 'weldon-library',
    issueType: 'Icy Patch',
    severity: 4,
    description:
      'Wide refrozen ice sheet on the north path beside Weldon Library. Pedestrians are detouring into the roadway.',
    reporterType: 'student',
    contact: 'student.services@example.com',
    status: 'Triaged',
    createdHoursAgo: 3.8,
    updatedHoursAgo: 2.9,
    activityLog: buildActivityLog([
      [3.8, 'Reported', 'Student submitted a campus hazard report.'],
      [2.9, 'Triaged', 'Ops team verified location and severity.'],
    ]),
  }),
  buildReport({
    id: 'report-western-rd-01',
    locationId: 'alumni-hall',
    issueType: 'Windrow Blocking Crossing',
    severity: 5,
    description:
      'A high windrow is forcing students into a narrow crossing line beside the Alumni Hall entrance.',
    reporterType: 'anonymous',
    status: 'New',
    createdHoursAgo: 1.2,
    updatedHoursAgo: 1.2,
    activityLog: buildActivityLog([[1.2, 'Reported', 'Anonymous report created from mobile web.']]),
  }),
  buildReport({
    id: 'report-engineering-01',
    locationId: 'spencer-engineering',
    issueType: 'Staircase Blocked',
    severity: 4,
    description:
      'Packed snow has built up along the main exterior staircase and is covering multiple treads.',
    reporterType: 'student',
    status: 'Triaged',
    createdHoursAgo: 5.1,
    updatedHoursAgo: 4.2,
    activityLog: buildActivityLog([
      [5.1, 'Reported', 'Student reported blocked stairs near engineering.'],
      [4.2, 'Triaged', 'Ops confirmed stair access issue and queued response.'],
    ]),
  }),
  buildReport({
    id: 'report-perth-01',
    locationId: 'natural-sciences-centre',
    issueType: 'Windrow Blocking Crossing',
    severity: 3,
    description:
      'A crossing line beside the north entrance is narrowed by plow snow and slush, slowing foot traffic between classes.',
    reporterType: 'staff',
    status: 'New',
    createdHoursAgo: 2.1,
    updatedHoursAgo: 2.1,
    activityLog: buildActivityLog([[2.1, 'Reported', 'Transit support staff filed a new report.']]),
  }),
  buildReport({
    id: 'report-kings-01',
    locationId: 'thames-hall',
    issueType: 'Entrance Blocked',
    severity: 3,
    description:
      'Drifted snow is narrowing the south entrance approach at Thames Hall and creating a difficult pinch point.',
    reporterType: 'staff',
    contact: 'facilities@example.com',
    status: 'New',
    createdHoursAgo: 6.4,
    updatedHoursAgo: 6.4,
    activityLog: buildActivityLog([[6.4, 'Reported', 'Facilities team created a new entrance blockage report.']]),
  }),
  buildReport({
    id: 'report-middlesex-01',
    locationId: 'middlesex-college',
    issueType: 'Slush Buildup',
    severity: 2,
    description:
      'Slush is pooling beside the bike racks and soaking through shoes on the main approach.',
    reporterType: 'student',
    status: 'Resolved',
    createdHoursAgo: 28,
    updatedHoursAgo: 23,
    assignedRobotId: 'robot-beta',
    activityLog: buildActivityLog([
      [28, 'Reported', 'Bike commuter reported deep slush near the racks.'],
      [27.2, 'Triaged', 'Ops marked the report ready for dispatch.'],
      [26.8, 'Dispatched', 'Robot B was assigned to the Middlesex route.'],
      [23, 'Resolved', 'Clearing completed and route reopened.'],
    ]),
  }),
  buildReport({
    id: 'report-ucc-02',
    locationId: 'ucc',
    issueType: 'Icy Patch',
    severity: 3,
    description:
      'A slick patch has formed beside the same UCC south entrance curb cut where the windrow is stacked.',
    reporterType: 'student',
    status: 'New',
    createdHoursAgo: 0.9,
    updatedHoursAgo: 0.9,
    activityLog: buildActivityLog([[0.9, 'Reported', 'Second report submitted at the same location.']]),
  }),
]

const activeCountsByLocation = rawReports
  .filter((report) => report.status !== 'Resolved')
  .reduce<Record<string, number>>((counts, report) => {
    counts[report.locationId] = (counts[report.locationId] ?? 0) + 1
    return counts
  }, {})

export const SEED_REPORTS: Report[] = rawReports.map((report) => ({
  ...report,
  priorityScore: calculatePriorityScore(report, activeCountsByLocation[report.locationId] ?? 1),
}))

export const SEED_ROBOTS: Robot[] = [
  {
    id: 'robot-alpha',
    name: 'Robot A',
    status: 'Busy',
    batteryPct: 84,
    currentReportId: 'report-ucc-01',
    etaMinutes: calculateEtaMinutes('Windrow Blocking Curb Cut', 5),
    lastUpdated: new Date().toISOString(),
  },
  {
    id: 'robot-beta',
    name: 'Robot B',
    status: 'Available',
    batteryPct: 91,
    currentReportId: null,
    etaMinutes: null,
    lastUpdated: new Date().toISOString(),
  },
]
