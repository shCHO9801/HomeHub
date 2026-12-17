import {
    useCallback,
    useEffect,
    useState,
} from 'react'
import type {
    MonitoringAlertSource,
    MonitoringAlertSummaryResponse,
} from './api'
import {getMonitoringAlerts} from './api'
import {formatCollectedAt} from './format'

const ALERT_REFRESH_INTERVAL = 60_000

const sourceLabels: Record<MonitoringAlertSource, string> = {
    SERVER: '서버',
    DOCKER: 'Docker',
    NAS: 'NAS',
}

function MonitoringAlertPanel() {
    const [summary, setSummary] =
        useState<MonitoringAlertSummaryResponse | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isRefreshing, setIsRefreshing] =
        useState(false)
    const [errorMessage, setErrorMessage] =
        useState<string | null>(null)

    const loadAlerts = useCallback(
        async (refreshing = false) => {
            if (refreshing) {
                setIsRefreshing(true)
            } else {
                setIsLoading(true)
            }

            try {
                setSummary(await getMonitoringAlerts())
                setErrorMessage(null)
            } catch (error) {
                setErrorMessage(
                    error instanceof Error
                        ? error.message
                        : '모니터링 경고를 불러오지 못했습니다.',
                )
            } finally {
                setIsLoading(false)
                setIsRefreshing(false)
            }
        },
        [],
    )

    useEffect(() => {
        const initialLoadId = window.setTimeout(() => {
            void loadAlerts()
        }, 0)

        const intervalId = window.setInterval(() => {
            void loadAlerts(true)
        }, ALERT_REFRESH_INTERVAL)

        return () => {
            window.clearTimeout(initialLoadId)
            window.clearInterval(intervalId)
        }
    }, [loadAlerts])

    if (isLoading) {
        return <p role="status" className="text-xs text-slate-600">경고 확인 중…</p>
    }

    const isNormal = summary?.status === 'NORMAL' && !errorMessage
    const isCritical = summary?.status === 'CRITICAL'
    const label = isNormal ? '경고 없음' : isCritical
        ? `위험 경고 ${summary.alerts.length}건`
        : errorMessage ? '경고 확인 실패' : `경고 ${summary?.alerts.length ?? 0}건`
    const tone = isCritical ? 'border-red-200 bg-red-50 text-red-900'
        : isNormal ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
        : 'border-amber-200 bg-amber-50 text-amber-900'
    const dot = isCritical ? 'bg-red-600' : isNormal ? 'bg-emerald-600' : 'bg-amber-600'

    return (
        <details className={`group w-fit max-w-full rounded-xl border text-sm ${tone}`}>
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-3 py-2 font-semibold focus-visible:outline-2 [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className={`size-2 rounded-full ${dot}`}/>
                {label}
                <span aria-hidden="true" className="group-open:rotate-180">⌄</span>
            </summary>
            <div className="space-y-2 border-t border-current/15 px-3 py-2">
                {errorMessage && <p role="alert">{errorMessage}</p>}
                {summary && summary.alerts.length > 0 && (
                    <ul className="divide-y divide-current/15">
                        {summary.alerts.map((alert, index) => (
                            <li key={`${alert.source}-${alert.title}-${index}`} className="py-2">
                                <span className="text-xs">{sourceLabels[alert.source]}</span>
                                <p className="font-semibold">{alert.title}</p>
                                <p>{alert.message}</p>
                            </li>
                        ))}
                    </ul>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    {summary && <p className="text-xs">확인 시각 {formatCollectedAt(summary.checkedAt)}</p>}
                    <button
                        type="button"
                        className="rounded-md border border-current/25 px-2 py-1 text-xs disabled:opacity-60"
                        disabled={isRefreshing}
                        onClick={() => void loadAlerts(true)}
                    >
                        {isRefreshing ? '갱신 중…' : '새로고침'}
                    </button>
                </div>
            </div>
        </details>
    )
}

export default MonitoringAlertPanel
