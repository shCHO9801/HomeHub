import {useEffect, useState, type SubmitEvent} from 'react'
import {getAdminDevices, grantDeviceAccess, type DeviceResponse} from './api'
import DeviceWolToggle from './DeviceWolToggle'

export default function DeviceAccessForm({usernames, registrationCount}: {
    usernames: string[]
    registrationCount: number
}) {
    const [devices, setDevices] = useState<DeviceResponse[] | null>(null)
    const [loadFailed, setLoadFailed] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [feedback, setFeedback] = useState<{message: string; failed: boolean} | null>(null)

    useEffect(() => {
        let active = true
        void getAdminDevices().then(
            (result) => {
                if (active) {
                    setDevices(result)
                    setLoadFailed(false)
                }
            },
            () => {
                if (active) setLoadFailed(true)
            },
        )
        return () => {
            active = false
        }
    }, [registrationCount])

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        setSubmitting(true)
        setFeedback(null)
        try {
            await grantDeviceAccess(Number(data.get('deviceId')), String(data.get('username')))
            form.reset()
            setFeedback({message: '장비 접근 권한을 부여했습니다.', failed: false})
        } catch (error) {
            setFeedback({
                message: error instanceof Error ? error.message : '장비 접근 권한을 부여하지 못했습니다.',
                failed: true,
            })
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <section className="border-t border-slate-200 pt-6">
            {!loadFailed && devices !== null && devices.length > 0 && (
                <section className="mb-6">
                    <h2 className="mb-3 text-xl font-semibold">장비별 WOL 설정</h2>
                    <div className="divide-y divide-slate-200">
                        {devices.map((device) => (
                            <DeviceWolToggle
                                key={device.id}
                                device={device}
                                onChanged={(deviceId, enabled) => {
                                    setDevices((current) => current?.map((item) =>
                                        item.id === deviceId ? {...item, wolEnabled: enabled} : item,
                                    ) ?? null)
                                }}
                            />
                        ))}
                    </div>
                </section>
            )}
            <h2 className="mb-3 text-xl font-semibold">장비 공유</h2>
            {loadFailed ? (
                <p role="alert">관리자 장비 목록을 불러오지 못했습니다.</p>
            ) : devices === null ? (
                <p role="status">공유할 장비 목록을 불러오는 중…</p>
            ) : devices.length === 0 ? (
                <p>공유할 장비를 먼저 등록해 주세요.</p>
            ) : (
                <form onSubmit={handleSubmit} className="grid gap-3">
                    <label className="grid gap-1">
                        공유할 장비
                        <select name="deviceId" required defaultValue="" className="rounded-lg border border-slate-300 px-3 py-2">
                            <option value="" disabled>장비를 선택하세요</option>
                            {devices.map((device) => (
                                <option key={device.id} value={device.id}>{device.name}</option>
                            ))}
                        </select>
                    </label>
                    <label className="grid gap-1">
                        공유받을 계정
                        <select name="username" required defaultValue="" className="rounded-lg border border-slate-300 px-3 py-2">
                            <option value="" disabled>계정을 선택하세요</option>
                            {usernames.map((username) => (
                                <option key={username} value={username}>{username}</option>
                            ))}
                        </select>
                    </label>
                    <button type="submit" disabled={submitting} className="justify-self-start rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
                        {submitting ? '권한 부여 중…' : '접근 권한 부여'}
                    </button>
                </form>
            )}
            {feedback && <p className="mt-3" role={feedback.failed ? 'alert' : 'status'}>{feedback.message}</p>}
        </section>
    )
}
