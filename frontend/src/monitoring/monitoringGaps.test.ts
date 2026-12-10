import {describe, expect, it} from 'vitest'
import {findMonitoringGaps} from './monitoringGaps'

const record = (collectedAt: string) => ({
    collectedAt,
    cpuUsagePercent: 10,
    memoryUsagePercent: 40,
    diskUsagePercent: 20,
})

describe('findMonitoringGaps', () => {
    const start = '2026-12-10T00:00:00Z'

    it('14분 59초 간격을 제외한다', () => {
        expect(findMonitoringGaps([
            record(start),
            record('2026-12-10T00:14:59Z'),
        ])).toEqual([])
    })

    it('정확히 15분인 간격을 수집 공백으로 반환한다', () => {
        const resumedAt = '2026-12-10T00:15:00Z'

        expect(findMonitoringGaps([record(start), record(resumedAt)])).toEqual([
            {lastCollectedAt: start, resumedAt, durationMinutes: 15},
        ])
    })
})
