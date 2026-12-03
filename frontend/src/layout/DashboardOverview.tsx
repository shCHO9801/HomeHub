import {useEffect, useState} from 'react'
import {Link} from 'react-router'
import MonitoringAlertPanel from '../monitoring/MonitoringAlertPanel'
import type {ServerStatusResponse} from '../monitoring/api'
import {getSynologyStorageStatus, type SynologyStorageResponse} from '../synology/api'

type OverviewProps = {
    server: ServerStatusResponse | null
    loading: boolean
    error: string | null
}

const cardClass = 'block rounded-2xl border border-slate-200 bg-white p-6 hover:border-teal-500 focus-visible:outline-2 focus-visible:outline-teal-600'

function percent(value: number | null | undefined) {
    return value == null ? '—' : `${value.toFixed(1)}%`
}

export default function DashboardOverview({server, loading, error}: OverviewProps) {
    const [nas, setNas] = useState<SynologyStorageResponse | null | undefined>()

    useEffect(() => {
        let active = true
        void getSynologyStorageStatus().then(
            (storage) => { if (active) setNas(storage) },
            () => { if (active) setNas(null) },
        )
        return () => { active = false }
    }, [])

    return (
        <div className="space-y-6">
            <MonitoringAlertPanel/>
            <div className="grid gap-4 lg:grid-cols-2">
                <Link to="/server" className={cardClass}>
                    <h2 className="text-xl font-semibold">미니 PC</h2>
                    <p className="mt-2 text-sm text-slate-600">
                        {loading ? '서버 상태 확인 중…' : error ?? (
                            server?.status === 'ONLINE' ? '서버 온라인' : '상태 확인 불가'
                        )}
                    </p>
                    <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
                        <div><dt>CPU</dt><dd>{percent(server?.cpuUsagePercent)}</dd></div>
                        <div><dt>메모리</dt><dd>{percent(server?.memory?.usagePercent)}</dd></div>
                        <div><dt>디스크</dt><dd>{percent(server?.disk?.usagePercent)}</dd></div>
                    </dl>
                </Link>
                <Link to="/nas" className={cardClass}>
                    <h2 className="text-xl font-semibold">NAS</h2>
                    <p className="mt-2 text-sm text-slate-600">
                        {nas === undefined ? 'NAS 상태 확인 중…' : nas?.stale
                            ? '마지막 정상 수집값 표시'
                            : nas?.status === 'AVAILABLE' ? 'NAS 응답 정상' : 'NAS 상태 확인 불가'}
                    </p>
                    <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                        <div><dt>CPU</dt><dd>{percent(nas?.system?.cpuUsagePercent)}</dd></div>
                        <div><dt>메모리</dt><dd>{percent(nas?.system?.memoryUsagePercent)}</dd></div>
                        {nas?.volumes?.map((volume) => (
                            <div key={volume.path}><dt>{volume.name}</dt><dd>{percent(volume.usagePercent)}</dd></div>
                        ))}
                    </dl>
                    {nas?.storageItems?.some(({health}) => health === 'WARNING' || health === 'CRITICAL') && (
                        <p className="mt-3 text-sm text-amber-800">저장소 상태를 확인해 주세요.</p>
                    )}
                </Link>
            </div>
        </div>
    )
}
