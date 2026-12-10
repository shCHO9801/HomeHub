import type { MonitoringHistoryResponse } from '../monitoring/api'
import { findMonitoringGaps } from '../monitoring/monitoringGaps'
import type { NasIncidentResponse } from '../synology/api'
import type { ExternalIncidentResponse } from './api'

export type IncidentTimelineEntry =
    | { source: 'NAS'; incident: NasIncidentResponse }
    | { source: 'EXTERNAL'; incident: ExternalIncidentResponse }
    | { source: 'SERVER'; gap: ReturnType<typeof findMonitoringGaps>[number] }

export function buildIncidentTimeline(
    nasIncidents: NasIncidentResponse[],
    serverHistory: MonitoringHistoryResponse[],
    now = Date.now(),
    externalIncidents: ExternalIncidentResponse[] = [],
    hours: number | null = 24,
): IncidentTimelineEntry[] {
    const cutoff = hours === null ? null : now - hours * 60 * 60 * 1000

    const isRecent = ({ recoveredAt }: { recoveredAt: string | null }) =>
        cutoff === null || recoveredAt === null || Date.parse(recoveredAt) >= cutoff

    const entries: IncidentTimelineEntry[] = [
        ...nasIncidents
            .filter(isRecent)
            .map((incident) => ({ source: 'NAS' as const, incident })),
        ...externalIncidents
            .filter(isRecent)
            .map((incident) => ({ source: 'EXTERNAL' as const, incident })),
        ...findMonitoringGaps(serverHistory)
            .map((gap) => ({ source: 'SERVER' as const, gap })),
    ]

    const startTime = (entry: IncidentTimelineEntry) =>
        Date.parse(entry.source === 'SERVER'
            ? entry.gap.lastCollectedAt
            : entry.incident.detectedAt)

    return entries.sort((a, b) => startTime(b) - startTime(a))
}
