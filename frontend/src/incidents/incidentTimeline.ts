import type { MonitoringHistoryResponse } from '../monitoring/api'
import { findMonitoringGaps } from '../monitoring/monitoringGaps'
import type { NasIncidentResponse } from '../synology/api'

export type IncidentTimelineEntry =
    | { source: 'NAS'; incident: NasIncidentResponse }
    | { source: 'SERVER'; gap: ReturnType<typeof findMonitoringGaps>[number] }

export function buildIncidentTimeline(
    nasIncidents: NasIncidentResponse[],
    serverHistory: MonitoringHistoryResponse[],
    now = Date.now(),
): IncidentTimelineEntry[] {
    const cutoff = now - 24 * 60 * 60 * 1000

    const entries: IncidentTimelineEntry[] = [
        ...nasIncidents
            .filter(({ recoveredAt }) =>
                recoveredAt === null || Date.parse(recoveredAt) >= cutoff,
            )
            .map((incident) => ({ source: 'NAS' as const, incident })),
        ...findMonitoringGaps(serverHistory)
            .map((gap) => ({ source: 'SERVER' as const, gap })),
    ]

    const startTime = (entry: IncidentTimelineEntry) =>
        Date.parse(entry.source === 'NAS'
            ? entry.incident.detectedAt
            : entry.gap.lastCollectedAt)

    return entries.sort((a, b) => startTime(b) - startTime(a))
}