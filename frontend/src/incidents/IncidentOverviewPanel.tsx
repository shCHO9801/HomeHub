import { useEffect, useState } from 'react'
import { getMonitoringHistory } from '../monitoring/api'
import { formatCollectedAt } from '../monitoring/format'
import { getNasIncidents } from '../synology/api'
import { getExternalIncidents } from './api'
import { buildIncidentTimeline, type IncidentTimelineEntry } from './incidentTimeline'

type Overview = {
    entries: IncidentTimelineEntry[]
    nasFailed: boolean
    serverFailed: boolean
    externalFailed: boolean
}

export default function IncidentOverviewPanel() {
    const [overview, setOverview] = useState<Overview | null>(null)
    const [hours, setHours] = useState<number | null>(24)

    useEffect(() => {
        let active = true

        void Promise.allSettled([
            getNasIncidents(hours),
            getMonitoringHistory(hours ?? 720),
            getExternalIncidents(),
        ]).then(([nas, server, external]) => {
            if (!active) return

            setOverview({
                entries: buildIncidentTimeline(
                    nas.status === 'fulfilled' ? nas.value : [],
                    server.status === 'fulfilled' ? server.value : [],
                    Date.now(),
                    external.status === 'fulfilled' ? external.value : [],
                    hours,
                ),
                nasFailed: nas.status === 'rejected',
                serverFailed: server.status === 'rejected',
                externalFailed: external.status === 'rejected',
            })
        })

        return () => {
            active = false
        }
    }, [hours])

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">장애 이력</h2>
                <select
                    aria-label="장애 이력 조회 기간"
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    value={hours ?? 'all'}
                    onChange={(event) => {
                        const value = event.target.value
                        setOverview(null)
                        setHours(value === 'all' ? null : Number(value))
                    }}
                >
                    <option value={24}>최근 24시간</option>
                    <option value={168}>최근 7일</option>
                    <option value={720}>최근 30일</option>
                    <option value="all">전체</option>
                </select>
            </div>

            {overview === null ? (
                <p role="status">장애 이력을 불러오는 중…</p>
            ) : (
                <>
                    {overview.nasFailed && (
                        <p role="alert">NAS 장애 이력을 불러오지 못했습니다.</p>
                    )}
                    {overview.serverFailed && (
                        <p role="alert">미니 PC 수집 이력을 불러오지 못했습니다.</p>
                    )}
                    {overview.externalFailed && (
                        <p role="alert">외부 접속 장애 이력을 불러오지 못했습니다.</p>
                    )}
                    {overview.entries.length === 0 && !overview.nasFailed && !overview.serverFailed && !overview.externalFailed && (
                        <p className="text-sm text-slate-500">표시할 장애나 수집 공백이 없습니다.</p>
                    )}

                    <ul className="divide-y divide-slate-200">
                        {overview.entries.map((entry) => entry.source !== 'SERVER' ? (
                            <li key={`${entry.source}-${entry.incident.id}`} className="py-3 text-sm">
                                <p className="font-semibold">
                                    {entry.source === 'NAS' ? 'NAS 응답 중단' : '외부 접속 장애'}
                                    {' · '}{entry.incident.recoveredAt ? '복구됨' : '진행 중'}
                                </p>
                                <p>감지 {formatCollectedAt(entry.incident.detectedAt)}</p>
                                {entry.incident.recoveredAt && (
                                    <p>복구 확인 {formatCollectedAt(entry.incident.recoveredAt)}</p>
                                )}
                            </li>
                        ) : (
                            <li key={`server-${entry.gap.resumedAt}`} className="py-3 text-sm">
                                <p className="font-semibold">
                                    미니 PC 수집 공백 · {entry.gap.durationMinutes}분
                                </p>
                                <p>마지막 수집 {formatCollectedAt(entry.gap.lastCollectedAt)}</p>
                                <p>수집 재개 {formatCollectedAt(entry.gap.resumedAt)}</p>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    )
}
