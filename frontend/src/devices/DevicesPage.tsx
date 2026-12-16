import {useEffect, useState} from 'react'
import {getDevices, type DeviceResponse} from './api'
import DeviceWakeButton from './DeviceWakeButton'

const deviceStatuses = {
    ONLINE: {label: '온라인', dotClass: 'bg-emerald-500'},
    OFFLINE: {label: '응답 없음', dotClass: 'bg-slate-400'},
    UNKNOWN: {label: '상태 확인 불가', dotClass: 'bg-slate-300'},
} satisfies Record<DeviceResponse['status'], {label: string; dotClass: string}>

export default function DevicesPage() {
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
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
                <h2 className="text-xl font-semibold">내 장비</h2>
                <button
                    type="button"
                    disabled={devices === null && !failed}
                    onClick={() => {
                        setDevices(null)
                        setFailed(false)
                        setRefreshCount((count) => count + 1)
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-50"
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
                <ul className="divide-y divide-slate-200">
                    {devices.map((device) => {
                        const status = deviceStatuses[device.status] ?? deviceStatuses.UNKNOWN

                        return (
                            <li key={device.id} className="flex items-center justify-between gap-3 py-3">
                                <span>{device.name}</span>
                                <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                                    <span aria-hidden="true" className={`size-2 rounded-full ${status.dotClass}`} />
                                    {status.label}
                                </span>
                                <DeviceWakeButton device={device}/>
                            </li>
                        )
                    })}
                </ul>
            )}
        </section>
    )
}
