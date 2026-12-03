import {useEffect, useState} from 'react'
import {Link} from 'react-router'
import MonitoringAlertPanel from '../monitoring/MonitoringAlertPanel'
import type {ServerStatusResponse} from '../monitoring/api'
import {formatBytes} from '../monitoring/format'
import {getSynologyStorageStatus, type SynologyStorageResponse} from '../synology/api'

type OverviewProps = {
    server: ServerStatusResponse | null
    loading: boolean
    error: string | null
}

const cardClass = 'flex min-w-0 flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-colors hover:border-teal-500 focus-visible:outline-2 focus-visible:outline-teal-600'

function percent(value: number | null | undefined) {
    return value == null ? '—' : `${value.toFixed(1)}%`
}

function UsageBar({label, value}: {label: string; value?: number | null}) {
    return (
        <div>
            <div className="flex items-center justify-between gap-2 text-sm">
                <dt className="text-slate-600">{label}</dt>
                <dd className="font-semibold tabular-nums">{percent(value)}</dd>
            </div>
            {value != null && (
                <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-teal-500" style={{width: `${Math.min(100, Math.max(0, value))}%`}}/>
                </div>
            )}
        </div>
    )
}

function badgeClass(healthy: boolean) {
    return `rounded-full px-3 py-1 text-xs font-medium ${healthy
        ? 'bg-emerald-100 text-emerald-800'
        : 'bg-slate-100 text-slate-700'}`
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
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-xl font-semibold">미니 PC</h2>
                        <span className={badgeClass(!loading && !error && server?.status === 'ONLINE')}>
                            {loading ? '서버 상태 확인 중…' : !error && server?.status === 'ONLINE'
                                ? '서버 온라인' : '상태 확인 불가'}
                        </span>
                    </div>
                    {error && <p className="text-sm text-amber-800">{error}</p>}
                    <dl className="grid gap-4">
                        <UsageBar label="CPU" value={server?.cpuUsagePercent}/>
                        <UsageBar label="메모리" value={server?.memory?.usagePercent}/>
                        <UsageBar label="디스크" value={server?.disk?.usagePercent}/>
                    </dl>
                    <span className="mt-auto border-t border-slate-100 pt-4 text-sm font-semibold text-teal-800">미니 PC 상세 →</span>
                </Link>
                <Link to="/nas" className={cardClass}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-xl font-semibold">NAS</h2>
                        <span className={badgeClass(nas?.status === 'AVAILABLE' && !nas.stale)}>
                        {nas === undefined ? 'NAS 상태 확인 중…' : nas?.stale
                            ? '마지막 정상 수집값 표시'
                            : nas?.status === 'AVAILABLE' ? 'NAS 응답 정상' : 'NAS 상태 확인 불가'}
                        </span>
                    </div>
                    {nas?.volumes?.map((volume) => (
                        <div key={volume.path} className="rounded-xl bg-slate-50 p-4">
                            <dl><UsageBar label={volume.name} value={volume.usagePercent}/></dl>
                            <p className="mt-2 text-sm tabular-nums text-slate-600">
                                {formatBytes(volume.usedBytes)} / {formatBytes(volume.totalBytes)}
                            </p>
                        </div>
                    ))}
                    <dl className="grid grid-cols-2 gap-2 text-sm tabular-nums">
                        <div><dt>CPU</dt><dd>{percent(nas?.system?.cpuUsagePercent)}</dd></div>
                        <div><dt>메모리</dt><dd>{percent(nas?.system?.memoryUsagePercent)}</dd></div>
                    </dl>
                    {nas?.storageItems?.some(({health}) => health === 'WARNING' || health === 'CRITICAL') && (
                        <p className="mt-3 text-sm text-amber-800">저장소 상태를 확인해 주세요.</p>
                    )}
                    <span className="mt-auto border-t border-slate-100 pt-4 text-sm font-semibold text-teal-800">NAS 상세 →</span>
                </Link>
            </div>
        </div>
    )
}
