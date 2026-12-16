import {useState} from 'react'
import {wakeDevice, type DeviceResponse} from './api'

export default function DeviceWakeButton({device}: {device: DeviceResponse}) {
    const [sending, setSending] = useState(false)
    const [feedback, setFeedback] = useState<{message: string; failed: boolean} | null>(null)

    async function handleWake() {
        setSending(true)
        setFeedback(null)
        try {
            await wakeDevice(device.id)
            setFeedback({message: '켜기 요청을 보냈습니다.', failed: false})
        } catch {
            setFeedback({message: '켜기 요청을 보내지 못했습니다.', failed: true})
        } finally {
            setSending(false)
        }
    }

    return (
        <div className="grid justify-items-end gap-1">
            <button
                type="button"
                disabled={sending || !device.wolEnabled || device.status !== 'OFFLINE'}
                onClick={() => void handleWake()}
                aria-label={`${device.name} 켜기`}
                className="rounded-lg bg-slate-900 px-3 py-2 text-sm whitespace-nowrap text-white disabled:bg-slate-100 disabled:text-slate-500"
            >
                {sending ? '전송 중…' : '켜기'}
            </button>
            {feedback && <p role={feedback.failed ? 'alert' : 'status'}>{feedback.message}</p>}
        </div>
    )
}
