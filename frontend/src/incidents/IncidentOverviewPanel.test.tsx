import {render, screen} from '@testing-library/react'
import {afterEach, expect, it, vi} from 'vitest'
import IncidentOverviewPanel from './IncidentOverviewPanel'

afterEach(() => {
    vi.restoreAllMocks()
})

const nas = {id: 1, detectedAt: '2026-12-10T00:00:00Z', recoveredAt: null}
const history = ['2026-12-10T01:00:00Z', '2026-12-10T01:20:00Z'].map(
    (collectedAt) => ({collectedAt, cpuUsagePercent: 10, memoryUsagePercent: 40, diskUsagePercent: 20}),
)

it('NAS 장애와 미니 PC 수집 공백을 최신순으로 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
        Response.json(url === '/api/synology/incidents' ? [nas] : history),
    )
    render(<IncidentOverviewPanel/>)

    const entries = await screen.findAllByRole('listitem')
    expect(entries).toHaveLength(2)
    expect(entries[0]).toHaveTextContent('미니 PC 수집 공백 · 20분')
    expect(entries[1]).toHaveTextContent('NAS 응답 중단 · 진행 중')
})

it('NAS 조회가 실패해도 미니 PC 수집 공백을 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
        url === '/api/synology/incidents'
            ? new Response(null, {status: 503})
            : Response.json(history),
    )
    render(<IncidentOverviewPanel/>)

    expect(await screen.findByRole('alert')).toHaveTextContent('NAS 장애 이력을 불러오지 못했습니다.')
    expect(screen.getByText('미니 PC 수집 공백 · 20분')).toBeInTheDocument()
})
