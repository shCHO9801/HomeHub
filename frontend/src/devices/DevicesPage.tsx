import {useEffect, useState} from 'react'
import {getDevices, type DeviceResponse} from './api'
import DeviceRegistrationForm from './DeviceRegistrationForm'
import DeviceAccessForm from './DeviceAccessForm'

export default function DevicesPage({isAdmin}: {isAdmin: boolean}) {
    const [devices, setDevices] = useState<DeviceResponse[] | null>(null)
    const [failed, setFailed] = useState(false)
    const [registrationCount, setRegistrationCount] = useState(0)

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
    }, [registrationCount])

    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="mb-4 text-xl font-semibold">내 장비</h2>

            {failed ? (
                <p role="alert">장비 목록을 불러오지 못했습니다.</p>
            ) : devices === null ? (
                <p role="status">장비 목록을 불러오는 중…</p>
            ) : devices.length === 0 ? (
                <p>접근할 수 있는 장비가 없습니다.</p>
            ) : (
                <ul className="divide-y divide-slate-200">
                    {devices.map((device) => (
                        <li key={device.id} className="py-3">{device.name}</li>
                    ))}
                </ul>
            )}
            {isAdmin && (
                <div className="mt-6 grid gap-6 border-t border-slate-200 pt-6">
                    <DeviceRegistrationForm onRegistered={() => setRegistrationCount((count) => count + 1)}/>
                    <DeviceAccessForm registrationCount={registrationCount}/>
                </div>
            )}
        </section>
    )
}
