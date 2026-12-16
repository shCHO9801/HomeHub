import {useEffect, useState, type SubmitEvent} from 'react'
import {getDeviceAccessSelection, replaceDeviceAccess, type AdminDevice} from './api'

type SharingProps = {
    devices: AdminDevice[]
    usernames: string[]
}

export default function DeviceSharingForm({devices, usernames}: SharingProps) {
    const [username, setUsername] = useState('')
    const [saving, setSaving] = useState(false)

    return (
        <section className="grid max-w-xl gap-4">
            <label className="grid gap-1">
                공유받을 계정
                <select
                    value={username}
                    disabled={saving}
                    onChange={(event) => setUsername(event.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-2"
                >
                    <option value="">계정을 선택하세요</option>
                    {usernames.map((name) => <option key={name}>{name}</option>)}
                </select>
            </label>
            {username && (
                <DeviceSharingSelection
                    key={username}
                    username={username}
                    devices={devices}
                    saving={saving}
                    setSaving={setSaving}
                />
            )}
        </section>
    )
}

function DeviceSharingSelection({username, devices, saving, setSaving}: {
    username: string
    devices: AdminDevice[]
    saving: boolean
    setSaving: (saving: boolean) => void
}) {
    const [owned, setOwned] = useState<number[] | null>(null)
    const [selected, setSelected] = useState<number[]>([])
    const [loadFailed, setLoadFailed] = useState(false)
    const [feedback, setFeedback] = useState<{message: string; failed: boolean} | null>(null)

    useEffect(() => {
        let active = true
        void getDeviceAccessSelection(username).then(
            (selection) => {
                if (!active) return
                setOwned(selection.ownedDeviceIds)
                setSelected(selection.sharedDeviceIds)
            },
            () => {
                if (active) setLoadFailed(true)
            },
        )
        return () => { active = false }
    }, [username])

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        if (owned === null || saving) return

        const deviceIds = devices.filter(({id}) => selected.includes(id) && !owned.includes(id))
            .map(({id}) => id)
        setSaving(true)
        setFeedback(null)
        try {
            await replaceDeviceAccess(username, deviceIds)
            setFeedback({message: '공유 권한을 저장했습니다.', failed: false})
        } catch {
            setFeedback({message: '공유 권한을 저장하지 못했습니다.', failed: true})
        } finally {
            setSaving(false)
        }
    }

    if (loadFailed) return <p role="alert">공유 권한을 불러오지 못했습니다.</p>
    if (owned === null) return <p role="status">공유 권한을 불러오는 중…</p>

    return (
        <form onSubmit={handleSubmit} className="grid gap-4">
            <fieldset disabled={saving} className="grid gap-2">
                <legend className="mb-2 font-semibold">공유할 장비</legend>
                {devices.map(({id, name}) => {
                    const isOwner = owned.includes(id)
                    return (
                        <label key={id} className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2">
                            <input
                                type="checkbox"
                                checked={isOwner || selected.includes(id)}
                                disabled={isOwner}
                                onChange={(event) => {
                                    const checked = event.target.checked
                                    setSelected((current) => checked
                                        ? [...current, id]
                                        : current.filter((deviceId) => deviceId !== id))
                                    setFeedback(null)
                                }}
                            />
                            <span>{name}</span>
                            {isOwner && <span className="ml-auto text-sm text-slate-600">소유자</span>}
                        </label>
                    )
                })}
            </fieldset>
            <button type="submit" disabled={saving} className="justify-self-start rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
                {saving ? '저장 중…' : '공유 권한 저장'}
            </button>
            {feedback && <p role={feedback.failed ? 'alert' : 'status'}>{feedback.message}</p>}
        </form>
    )
}
