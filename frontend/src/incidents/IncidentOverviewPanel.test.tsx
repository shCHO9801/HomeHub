import {render, screen} from '@testing-library/react'
import {afterEach, expect, it, vi} from 'vitest'
import IncidentOverviewPanel from './IncidentOverviewPanel'

afterEach(() => {
    vi.restoreAllMocks()
})

const nas = {id: 1, detectedAt: '2026-12-10T00:00:00Z', recoveredAt: null}
const externalUrl = '/api/monitoring/incidents/external'
const external = {id: 'external-1', detectedAt: '2026-12-10T02:00:00Z', recoveredAt: null}
const history = ['2026-12-10T01:00:00Z', '2026-12-10T01:20:00Z'].map(
    (collectedAt) => ({collectedAt, cpuUsagePercent: 10, memoryUsagePercent: 40, diskUsagePercent: 20}),
)

it('외부 장애, NAS 장애, 미니 PC 수집 공백을 최신순으로 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        if (url === externalUrl) return Response.json([external])
        if (url === '/api/synology/incidents') return Response.json([nas])
        return Response.json(history)
    })
    render(<IncidentOverviewPanel/>)

    const entries = await screen.findAllByRole('listitem')
    expect(entries).toHaveLength(3)
    expect(entries[0]).toHaveTextContent('외부 접속 장애 · 진행 중')
    expect(entries[1]).toHaveTextContent('미니 PC 수집 공백 · 20분')
    expect(entries[2]).toHaveTextContent('NAS 응답 중단 · 진행 중')
})

it('NAS 조회가 실패해도 미니 PC 수집 공백을 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
        url === '/api/synology/incidents'
            ? new Response(null, {status: 503})
            : Response.json(url === externalUrl ? [] : history),
    )
    render(<IncidentOverviewPanel/>)

    expect(await screen.findByRole('alert')).toHaveTextContent('NAS 장애 이력을 불러오지 못했습니다.')
    expect(screen.getByText('미니 PC 수집 공백 · 20분')).toBeInTheDocument()
})

it('외부 장애 조회가 실패해도 NAS와 미니 PC 기록을 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
        if (url === externalUrl) return new Response(null, {status: 502})
        if (url === '/api/synology/incidents') return Response.json([nas])
        return Response.json(history)
    })
    render(<IncidentOverviewPanel/>)

    expect(await screen.findByRole('alert')).toHaveTextContent('외부 접속 장애 이력을 불러오지 못했습니다.')
    expect(screen.getByText('NAS 응답 중단 · 진행 중')).toBeInTheDocument()
    expect(screen.getByText('미니 PC 수집 공백 · 20분')).toBeInTheDocument()
})
