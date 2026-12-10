import type {MonitoringHistoryResponse} from './api'

const MIN_GAP_MS = 15 * 60 * 1000

export function findMonitoringGaps(history: MonitoringHistoryResponse[]) {
    const gaps: {
        lastCollectedAt: string
        resumedAt: string
        durationMinutes: number
    }[] = []

    for (let index = 1; index < history.length; index++) {
        const lastCollectedAt = history[index - 1].collectedAt
        const resumedAt = history[index].collectedAt
        const elapsedMs = Date.parse(resumedAt) - Date.parse(lastCollectedAt)

        if (elapsedMs >= MIN_GAP_MS) {
            gaps.push({
                lastCollectedAt,
                resumedAt,
                durationMinutes: Math.floor(elapsedMs / 60_000),
            })
        }
    }

    return gaps
}
