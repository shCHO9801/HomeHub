import { render, screen, within } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import NasIncidentPanel from './NasIncidentPanel'

afterEach(() => vi.restoreAllMocks())

it('장애 기록이 비어 있으면 안내를 표시한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json([]))
    render(<NasIncidentPanel/>)
    expect(await screen.findByText('기록된 NAS 장애가 없습니다.')).toBeInTheDocument()
})

it('진행 중인 장애와 복구된 장애를 구분한다', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json([
        { id: 2, detectedAt: '2026-12-09T08:00:00Z', recoveredAt: null },
        { id: 1, detectedAt: '2026-12-09T07:00:00Z', recoveredAt: '2026-12-09T07:05:00Z' },
    ]))
    render(<NasIncidentPanel/>)
    const [ongoing, recovered] = await screen.findAllByRole('listitem')
    expect(within(ongoing).getByText('진행 중')).toBeInTheDocument()
    expect(within(ongoing).queryByText(/^복구 확인/)).not.toBeInTheDocument()
    expect(within(recovered).getByText('복구됨')).toBeInTheDocument()
    expect(within(recovered).getByText(/^복구 확인/)).toBeInTheDocument()
})
