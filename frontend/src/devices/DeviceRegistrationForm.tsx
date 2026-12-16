import {useState, type ChangeEvent, type SubmitEvent} from 'react'
import {registerDevice, updateDevice, type AdminDeviceDetail, type DeviceResponse} from './api'

function formatMacAddress(value: string) {
    return value.replace(/[^a-f0-9]/gi, '').slice(0, 12).toUpperCase()
        .match(/.{1,2}/g)?.join(':') ?? ''
}

function handleMacAddressChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget
    const cursor = input.selectionStart ?? input.value.length
    const formatted = formatMacAddress(input.value)
    if (input.value === formatted) return

    const formattedCursor = formatMacAddress(input.value.slice(0, cursor)).length
    input.value = formatted
    input.setSelectionRange(formattedCursor, formattedCursor)
}

export default function DeviceRegistrationForm({usernames, onRegistered, detail, onCancel}: {
    usernames: string[]
    onRegistered: (device: DeviceResponse, macAddress: string) => void
    detail?: AdminDeviceDetail
    onCancel?: () => void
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
            const request = {
                name: String(data.get('name')).trim(),
                macAddress: String(data.get('macAddress')).trim(),
                ownerUsername: String(data.get('ownerUsername')).trim(),
            }
            const device = detail ? await updateDevice(detail.id, request) : await registerDevice(request)
            if (!detail) {
                form.reset()
                setMessage(`${device.name} 등록이 완료됐습니다.`)
            }
            onRegistered(device, request.macAddress.toUpperCase())
        } catch (error) {
            setFailed(true)
            setMessage(error instanceof Error ? error.message : '장비 정보를 저장하지 못했습니다.')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="grid max-w-lg gap-4">
            <h2 className="text-xl font-semibold">{detail ? '장비 수정' : '장비 등록'}</h2>
            <label className="grid gap-1">
                장비 이름
                <input className="rounded-lg border border-slate-300 px-3 py-2" name="name" required maxLength={80} defaultValue={detail?.name} />
            </label>
            <label className="grid gap-1">
                MAC 주소
                <input
                    className="rounded-lg border border-slate-300 px-3 py-2 font-mono"
                    name="macAddress"
                    required
                    pattern="(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}"
                    title="16진수 12자리의 MAC 주소를 입력하세요."
                    autoCapitalize="characters"
                    spellCheck={false}
                    defaultValue={detail && formatMacAddress(detail.macAddress)}
                    placeholder="02:00:00:00:00:01"
                    onChange={handleMacAddressChange}
                />
            </label>
            <label className="grid gap-1">
                소유자
                <select name="ownerUsername" required defaultValue={detail?.ownerUsername ?? ''} className="rounded-lg border border-slate-300 px-3 py-2">
                    <option value="" disabled>소유자를 선택하세요</option>
                    {detail && !usernames.includes(detail.ownerUsername) && (
                        <option value={detail.ownerUsername}>{detail.ownerUsername} (현재 소유자)</option>
                    )}
                    {usernames.map((username) => (
                        <option key={username} value={username}>{username}</option>
                    ))}
                </select>
            </label>
            <button type="submit" disabled={submitting} className="justify-self-start rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
                {detail ? (submitting ? '저장 중…' : '변경 저장') : (submitting ? '등록 중…' : '등록하기')}
            </button>
            {onCancel && <button type="button" onClick={onCancel} disabled={submitting}>취소</button>}
            {message && <p role={failed ? 'alert' : 'status'}>{message}</p>}
        </form>
    )
}
