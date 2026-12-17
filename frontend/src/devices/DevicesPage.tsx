import {useEffect, useState} from 'react'
import {getDevices, type DeviceResponse} from './api'
import DeviceWakeButton from './DeviceWakeButton'
import DashboardDeviceKey from './DashboardDeviceKey'

const deviceStatuses = {
    ONLINE: {label: '온라인', dotClass: 'bg-emerald-500'},
    OFFLINE: {label: '응답 없음', dotClass: 'bg-slate-400'},
    UNKNOWN: {label: '상태 확인 불가', dotClass: 'bg-slate-300'},
} satisfies Record<DeviceResponse['status'], {label: string; dotClass: string}>

export default function DevicesPage({compact = false}: {compact?: boolean}) {
    const [devices, setDevices] = useState<DeviceResponse[] | null>(null)
    const [failed, setFailed] = useState(false)
    const [refreshCount, setRefreshCount] = useState(0)

    useEffect(() => {
        let active = true

        void getDevices().then(
            (result) => {
                if (active) {
                    setDevices(result)
                    setFailed(false)
                }
            },
            () => {
                if (active) setFailed(true)
            },
        )

        return () => {
            active = false
        }
    }, [refreshCount])

    return (
        <section className={compact ? "min-w-0" : "mx-auto max-w-3xl"}>
            <div className={`flex flex-wrap items-center justify-between gap-3 ${compact ? "mb-2" : "mb-5"}`}>
                <h2 className={compact ? "text-sm font-semibold" : "text-xl font-semibold"}>내 장비</h2>
                <button
                    type="button"
                    disabled={devices === null && !failed}
                    onClick={() => {
                        setDevices(null)
                        setFailed(false)
                        setRefreshCount((count) => count + 1)
                    }}
                    className={`rounded-lg border border-slate-300 bg-white px-3 disabled:opacity-50 ${compact ? "py-1 text-xs" : "py-2 text-sm"}`}
                >
                    상태 새로고침
                </button>
            </div>

            {failed ? (
                <p role="alert">장비 목록을 불러오지 못했습니다.</p>
            ) : devices === null ? (
                <p role="status">장비 목록을 불러오는 중…</p>
            ) : devices.length === 0 ? (
                <p>접근할 수 있는 장비가 없습니다.</p>
            ) : (
                <ul className={`${compact ? "flex flex-wrap gap-2" : "grid gap-3 sm:grid-cols-2"}`}>
                    {devices.map((device) => {
                        const status = deviceStatuses[device.status] ?? deviceStatuses.UNKNOWN

                        if (compact) return <DashboardDeviceKey key={device.id} device={device} status={status}/>

                        return (
                            <li key={device.id} className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
                                <div className="min-w-0">
                                    <p className="font-medium wrap-break-word">{device.name}</p>
                                    <span className="mt-1 inline-flex items-center gap-2 text-sm text-slate-600">
                                        <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${status.dotClass}`} />
                                        {status.label}
                                    </span>
                                </div>
                                <DeviceWakeButton device={device}/>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
