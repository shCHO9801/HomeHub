import {useEffect, useState, type SubmitEvent} from 'react'
import {deleteDevice, getAdminDevices, grantDeviceAccess, type AdminDevice} from './api'
import DeviceWolToggle from './DeviceWolToggle'
import DeviceEditForm from './DeviceEditForm'

export default function DeviceAccessForm({usernames, registrationCount}: {
    usernames: string[]
    registrationCount: number
}) {
    const [devices, setDevices] = useState<AdminDevice[] | null>(null)
    const [loadFailed, setLoadFailed] = useState(false)
    const [submitting, setSubmitting] = useState(false)
    const [feedback, setFeedback] = useState<{message: string; failed: boolean} | null>(null)
    const [editingDeviceId, setEditingDeviceId] = useState<number | null>(null)
    const [editMessage, setEditMessage] = useState('')
    const [deleteTarget, setDeleteTarget] = useState<number | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState('')
    const [deleteMessage, setDeleteMessage] = useState('')
    const [shareDeviceId, setShareDeviceId] = useState('')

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
            setShareDeviceId('')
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

    async function handleDelete(device: AdminDevice) {
        setDeleting(true)
        setDeleteError('')
        try {
            await deleteDevice(device.id)
            setDevices((current) => current?.filter((item) => item.id !== device.id) ?? null)
            setShareDeviceId((current) => current === String(device.id) ? '' : current)
            setDeleteTarget(null)
            setDeleteMessage(`${device.name} 장비를 삭제했습니다.`)
        } catch (error) {
            setDeleteError(error instanceof Error ? error.message : '장비를 삭제하지 못했습니다.')
        } finally {
            setDeleting(false)
        }
    }

    return (
        <section className="border-t border-slate-200 pt-6">
            {!loadFailed && devices !== null && devices.length > 0 && (
                <section className="mb-6">
                    <h2 className="mb-3 text-xl font-semibold">등록된 장비</h2>
                    <div className="divide-y divide-slate-200">
                        {devices.map((device) => (
                            <div key={device.id} className="py-2">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <DeviceWolToggle
                                            device={device}
                                            onChanged={(deviceId, enabled) => {
                                                setDevices((current) => current?.map((item) =>
                                                    item.id === deviceId ? {...item, wolEnabled: enabled} : item,
                                                ) ?? null)
                                            }}
                                        />
                                        <p className="mt-1 font-mono text-xs text-slate-600">MAC {device.macAddress}</p>
                                    </div>
                                    <div className="flex gap-2">
                                    <button
                                        type="button"
                                        aria-label={`${device.name} 수정`}
                                        disabled={editingDeviceId !== null || deleteTarget !== null}
                                        onClick={() => {
                                            setEditMessage('')
                                            setEditingDeviceId(device.id)
                                        }}
                                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-50"
                                    >
                                        수정
                                    </button>
                                    <button
                                        type="button"
                                        aria-label={`${device.name} 삭제`}
                                        disabled={editingDeviceId !== null || deleteTarget !== null}
                                        onClick={() => {
                                            setDeleteError('')
                                            setDeleteMessage('')
                                            setDeleteTarget(device.id)
                                        }}
                                        className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 disabled:opacity-50"
                                    >
                                        삭제
                                    </button>
                                    </div>
                                </div>
                                {deleteTarget === device.id && (
                                    <div className="my-3 rounded-lg border border-red-200 bg-red-50 p-4">
                                        <p className="text-sm font-medium">{device.name} 장비와 공유 권한을 삭제할까요?</p>
                                        {deleteError && <p role="alert" className="mt-2 text-sm text-red-700">{deleteError}</p>}
                                        <div className="mt-3 flex gap-2">
                                            <button type="button" disabled={deleting} onClick={() => setDeleteTarget(null)}
                                                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
                                                취소
                                            </button>
                                            <button type="button" disabled={deleting} onClick={() => void handleDelete(device)}
                                                className="rounded-lg bg-red-700 px-3 py-2 text-sm text-white disabled:opacity-50">
                                                {deleting ? '삭제 중…' : '장비 삭제'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                                {editingDeviceId === device.id && (
                                    <div className="my-3 rounded-lg bg-slate-50 p-4">
                                        <DeviceEditForm
                                            deviceId={device.id}
                                            usernames={usernames}
                                            onCancel={() => setEditingDeviceId(null)}
                                            onSaved={(savedDevice, macAddress) => {
                                                setDevices((current) => current?.map((item) =>
                                                    item.id === savedDevice.id ? {...item, name: savedDevice.name, macAddress} : item,
                                                ) ?? null)
                                                setEditingDeviceId(null)
                                                setEditMessage(`${savedDevice.name} 수정이 완료됐습니다.`)
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                    {editMessage && <p role="status">{editMessage}</p>}
                </section>
            )}
            {deleteMessage && <p role="status" className="mb-4">{deleteMessage}</p>}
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
                        <select name="deviceId" required value={shareDeviceId} onChange={(event) => setShareDeviceId(event.target.value)}
                            className="rounded-lg border border-slate-300 px-3 py-2">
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
