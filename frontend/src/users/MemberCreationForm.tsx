import {useState, type SubmitEvent} from 'react'
import {createMember} from './api'

export default function MemberCreationForm() {
    const [submitting, setSubmitting] = useState(false)
    const [feedback, setFeedback] = useState<{message: string; failed: boolean} | null>(null)

    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        const form = event.currentTarget
        const data = new FormData(form)
        const username = String(data.get('username')).trim()
        const password = String(data.get('password'))

        if (new TextEncoder().encode(password).length > 72) {
            setFeedback({message: '비밀번호는 UTF-8 기준 72바이트 이하여야 합니다.', failed: true})
            return
        }

        setSubmitting(true)
        setFeedback(null)
        try {
            await createMember(username, password)
            form.reset()
            setFeedback({message: `${username} 계정을 만들었습니다.`, failed: false})
        } catch (error) {
            setFeedback({
                message: error instanceof Error ? error.message : '계정을 만들지 못했습니다.',
                failed: true,
            })
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <form onSubmit={handleSubmit} className="grid gap-3">
            <h2 className="text-xl font-semibold">일반 계정 만들기</h2>
            <label className="grid gap-1">
                로그인 이름
                <input name="username" autoComplete="off" required maxLength={50}
                    className="rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="grid gap-1">
                초기 비밀번호
                <input name="password" type="password" autoComplete="new-password"
                    required minLength={10} maxLength={72}
                    aria-describedby="member-password-hint"
                    className="rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <p id="member-password-hint" className="text-sm text-slate-600">10자 이상 입력해 주세요.</p>
            <button type="submit" disabled={submitting}
                className="justify-self-start rounded-lg bg-slate-900 px-4 py-2 text-white disabled:opacity-50">
                {submitting ? '만드는 중…' : '계정 만들기'}
            </button>
            {feedback && <p role={feedback.failed ? 'alert' : 'status'}>{feedback.message}</p>}
        </form>
    )
}
