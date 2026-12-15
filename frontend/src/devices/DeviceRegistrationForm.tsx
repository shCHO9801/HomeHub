import {useState, type SubmitEvent} from 'react'
import {registerDevice} from './api'

export default function DeviceRegistrationForm({usernames, onRegistered}: {
    usernames: string[]
    onRegistered: () => void
}) {
    const [submitting, setSubmitting] = useState(false)
    const [message, setMessage] = useState('')
    const [failed, setFailed] = useState(false)

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        setSubmitting(true)
        setMessage('')
        setFailed(false)

        try {
            const device = await registerDevice({
                name: String(data.get('name')).trim(),
                macAddress: String(data.get('macAddress')).trim(),
                ownerUsername: String(data.get('ownerUsername')).trim(),
            })
            form.reset()
            setMessage(`${device.name} 등록이 완료됐습니다.`)
            onRegistered()
        } catch (error) {
            setFailed(true)
            setMessage(error instanceof Error ? error.message : '장비 등록에 실패했습니다.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="grid gap-3">
            <h2 className="text-xl font-semibold">장비 등록</h2>
            <label>
                장비 이름
                <input name="name" required maxLength={80} />
            </label>
            <label>
                MAC 주소
                <input name="macAddress" required placeholder="02:00:00:00:00:01" />
            </label>
            <label className="grid gap-1">
                소유자
                <select name="ownerUsername" required defaultValue="" className="rounded-lg border border-slate-300 px-3 py-2">
                    <option value="" disabled>소유자를 선택하세요</option>
                    {usernames.map((username) => (
                        <option key={username} value={username}>{username}</option>
                    ))}
                </select>
            </label>
            <button type="submit" disabled={submitting}>
                {submitting ? '등록 중…' : '장비 등록'}
            </button>
            {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
        </form>
    )
}
