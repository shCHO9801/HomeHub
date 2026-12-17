import {useState} from 'react'
import {wakeDevice, type DeviceResponse} from './api'

export default function DeviceWakeButton({device, compact = false}: {device: DeviceResponse; compact?: boolean}) {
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
        <div className={compact ? "grid w-full justify-items-center gap-1 text-center" : "grid max-w-32 shrink-0 justify-items-end gap-1 text-right"}>
            <button
                type="button"
                disabled={sending || !device.wolEnabled || device.status !== 'OFFLINE'}
                onClick={() => void handleWake()}
                aria-label={`${device.name} 켜기`}
                title={compact && !device.wolEnabled ? 'WOL 설정 꺼짐' : undefined}
                aria-busy={sending}
                className={`rounded-lg bg-slate-900 text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:bg-slate-100 disabled:text-slate-500 ${compact ? "h-6 w-full text-base sm:h-8 sm:text-lg" : "px-3 py-2 text-sm whitespace-nowrap"}`}
            >
                {compact ? <span aria-hidden="true">{sending ? '…' : '⏻'}</span> : sending ? '전송 중…' : '켜기'}
            </button>
            {!compact && !device.wolEnabled && device.status === 'OFFLINE' && (
                <p className="text-xs text-slate-600">WOL 설정 꺼짐</p>
            )}
            {feedback && <p className={compact ? "absolute inset-x-0 top-full z-20 rounded-md bg-white p-1 text-[10px] shadow" : "text-xs"} role={feedback.failed ? 'alert' : 'status'}>{feedback.message}</p>}
        </div>
    )
}
