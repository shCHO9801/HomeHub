import { useEffect, useState } from 'react'
import { formatCollectedAt } from '../monitoring/format'
import { getNasIncidents, type NasIncidentResponse } from './api'

export default function NasIncidentPanel() {
    const [incidents, setIncidents] = useState<NasIncidentResponse[] | null>(null)
    const [hasError, setHasError] = useState(false)

    useEffect(() => {
        let active = true

        void getNasIncidents().then(
            (result) => {
                if (active) setIncidents(result)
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
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-xl font-semibold">NAS 장애 이력</h2>

            {hasError ? (
                <p role="alert">NAS 장애 이력을 불러오지 못했습니다.</p>
            ) : incidents === null ? (
                <p role="status">장애 이력을 불러오는 중…</p>
            ) : incidents.length === 0 ? (
                <p className="text-sm text-slate-500">기록된 NAS 장애가 없습니다.</p>
            ) : (
                <ul className="divide-y divide-slate-200">
                    {incidents.map(({ id, detectedAt, recoveredAt }) => (
                        <li key={id} className="py-3">
                            <p className={recoveredAt ? 'font-medium' : 'font-medium text-amber-800'}>
                                {recoveredAt ? '복구됨' : '진행 중'}
                            </p>
                            <p className="mt-1 text-sm text-slate-600">
                                감지 {formatCollectedAt(detectedAt)}
                            </p>
                            {recoveredAt && (
                                <p className="text-sm text-slate-600">
                                    복구 확인 {formatCollectedAt(recoveredAt)}
                                </p>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </section>
    )
}