import { useEffect, useState } from 'react'
import { getNasMonitoringHistory, type NasMonitoringHistoryResponse } from './api'
import NasMonitoringHistoryChart from './NasMonitoringHistoryChart'

export default function NasMonitoringHistoryPanel() {
    const [history, setHistory] = useState<NasMonitoringHistoryResponse[] | null>(null)
    const [hasError, setHasError] = useState(false)

    useEffect(() => {
        let active = true

        void getNasMonitoringHistory(24).then(
            (samples) => {
                if (active) setHistory(samples)
            },
            () => {
                if (active) setHasError(true)
            },
        )

        return () => {
            active = false
        }
    }, [])

    return (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="mb-4 text-xl font-semibold">최근 24시간 NAS 사용 추이</h2>

            {hasError ? (
                <p role="alert">NAS 모니터링 이력을 불러오지 못했습니다.</p>
            ) : history === null ? (
                <p role="status">NAS 이력을 불러오는 중…</p>
            ) : (
                <NasMonitoringHistoryChart history={history} />
            )}
        </section>
    )
}