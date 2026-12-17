import {useEffect, useRef, useState, type ReactNode} from 'react'
import {Link} from 'react-router'
import DashboardBoard from '../dashboard/DashboardBoard'
import type {PreviewWidget} from '../dashboard/WidgetLayoutPreview'
import MonitoringAlertPanel from '../monitoring/MonitoringAlertPanel'
import type {ServerStatusResponse} from '../monitoring/api'
import {formatUptime} from '../monitoring/format'
import {getSynologyStorageStatus, type SynologyStorageResponse} from '../synology/api'

const detailLabels = {
    server: '미니 PC',
    nas: 'NAS',
    docker: 'Docker',
    ports: '포트',
    services: '서비스 상태',
    incidents: '장애 이력',
}

type Detail = keyof typeof detailLabels

type Props = {
    server: ServerStatusResponse | null
    loading: boolean
    error: string | null
    runningContainers: number
    totalContainers: number
    problemContainers: number
    dockerLoading: boolean
    dockerFailed: boolean
    portCount: number
    portsLoading: boolean
    portsFailed: boolean
    isAdmin: boolean
    details: Record<Detail, ReactNode>
}

const tileClass = 'min-w-0 rounded-2xl border border-slate-200 bg-[#f8fafc] text-left shadow-sm transition-colors hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700'

const meterColors = {
    cpu: 'bg-blue-600',
    memory: 'bg-violet-600',
    storage: 'bg-teal-600',
}

function Meter({label, value, kind}: {label: string; value?: number | null; kind: keyof typeof meterColors}) {
    const usage = value != null && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : null

    return (
        <div className="grid min-w-0 grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-2">
            <dt className="truncate text-xs font-medium text-slate-700" title={label}>{label}</dt>
            <dd className="min-w-0">
                <span className="sr-only">{usage === null ? '수집값 없음' : `${usage.toFixed(1)}%`}</span>
                {usage === null ? (
                    <div aria-hidden="true" className="h-1.5 rounded-full border border-dashed border-slate-300"/>
                ) : (
                    <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                        <div className={`h-full rounded-full ${meterColors[kind]}`} style={{width: `${usage}%`}}/>
                    </div>
                )}
            </dd>
        </div>
    )
}

function Status({healthy, children}: {healthy: boolean; children: ReactNode}) {
    return (
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
            <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${healthy ? 'bg-emerald-600' : 'bg-slate-400'}`}/>
            {children}
        </span>
    )
}

function DetailPanel({title, onClose, children}: {title: string; onClose: () => void; children: ReactNode}) {
    const dialog = useRef<HTMLDialogElement>(null)

    useEffect(() => {
        const panel = dialog.current
        panel?.showModal()
        return () => panel?.close()
    }, [])

    return (
        <dialog
            ref={dialog}
            aria-labelledby="home-detail-title"
            onCancel={onClose}
            className="fixed inset-x-0 top-auto bottom-0 m-0 max-h-[88dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl bg-slate-100 text-slate-950 backdrop:bg-slate-950/45 sm:inset-y-0 sm:right-0 sm:left-auto sm:h-dvh sm:max-h-none sm:w-[min(56rem,92vw)] sm:rounded-none"
        >
            <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
                <h2 id="home-detail-title" className="font-semibold">{title}</h2>
                <button type="button" onClick={onClose} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">닫기</button>
            </header>
            <div className="space-y-4 p-3 sm:p-6">{children}</div>
        </dialog>
    )
}

export default function DashboardOverview(props: Props) {
    const [nas, setNas] = useState<SynologyStorageResponse | null | undefined>()
    const [detail, setDetail] = useState<Detail | null>(null)
    const [previewing, setPreviewing] = useState(false)

    useEffect(() => {
        let active = true
        void getSynologyStorageStatus().then(
            (storage) => { if (active) setNas(storage) },
            () => { if (active) setNas(null) },
        )
        return () => { active = false }
    }, [])

    const {server, loading, error} = props
    const online = !loading && !error && server?.status === 'ONLINE'
    const nasHealthy = nas?.status === 'AVAILABLE' && !nas.stale
    const volume = nas?.volumes?.[0]
    const storageWarning = nas?.storageItems?.some(({health}) => health === 'WARNING' || health === 'CRITICAL')
    const dockerSummary = props.dockerLoading ? '확인 중…' : props.dockerFailed ? '조회 실패'
        : `실행 ${props.runningContainers}/${props.totalContainers} · 이상 ${props.problemContainers}`
    const portSummary = props.portsLoading ? '확인 중…' : props.portsFailed ? '조회 실패' : `${props.portCount}개 바인딩 · 검색`

    const monitoringWidgets: PreviewWidget[] = [
        {
            id: 'server',
            title: '미니 PC',
            widths: [2, 4],
            content: (width) => (
                <>
                    <Status healthy={online}>{loading ? '확인 중…' : online ? '서버 온라인' : '상태 확인 불가'}</Status>
                    <dl className="grid gap-0.5">
                        <Meter kind="cpu" label="CPU" value={online ? server.cpuUsagePercent : null}/>
                        {width === 4 && <Meter kind="memory" label="메모리" value={online ? server.memory?.usagePercent : null}/>}
                        {width === 4 && <Meter kind="storage" label="디스크" value={online ? server.disk?.usagePercent : null}/>}
                    </dl>
                </>
            ),
        },
        {
            id: 'nas',
            title: 'NAS',
            widths: [4, 2],
            content: (width) => (
                <>
                    <Status healthy={nasHealthy}>
                        {nas === undefined ? '확인 중…' : nas?.stale ? '이전 수집값' : nasHealthy ? '응답 정상' : '상태 확인 불가'}
                    </Status>
                    <dl className="grid gap-0.5">
                        {width === 4 && <Meter kind="cpu" label="CPU" value={nas?.system?.cpuUsagePercent}/>}
                        {width === 4 && <Meter kind="memory" label="메모리" value={nas?.system?.memoryUsagePercent}/>}
                        <Meter kind="storage" label={volume?.name ?? '볼륨'} value={volume?.usagePercent}/>
                    </dl>
                </>
            ),
        },
        ...([
            ['docker', dockerSummary, '컨테이너 목록과 상태'],
            ['services', '서비스 상세', '서비스 응답 상태와 지연 시간'],
            ['incidents', '장애 상세', '외부 접속 장애와 수집 공백'],
        ] as const).map(([id, summary, description]): PreviewWidget => ({
            id,
            title: detailLabels[id],
            widths: [2, 4],
            content: (width) => <p className="text-xs text-slate-600">{summary}{width === 4 && <><br/>{description}</>}</p>,
        })),
        {
            id: 'ports',
            title: '포트',
            widths: [1, 2],
            content: (width) => <p className="text-xs text-slate-600">{width === 1 ? '검색' : portSummary}</p>,
        },
    ]

    return (
        <div className="mx-auto grid max-w-6xl gap-5">
            <MonitoringAlertPanel/>

            {!previewing && <div className="grid gap-3 md:grid-cols-2">
                <button type="button" aria-haspopup="dialog" className={`${tileClass} px-3 py-2.5 sm:px-4`} onClick={() => setDetail('server')}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">미니 PC</span>
                        <Status healthy={online}>{loading ? '확인 중…' : online ? '서버 온라인' : '상태 확인 불가'}</Status>
                    </div>
                    <dl className="mt-2 grid gap-0.5">
                        <Meter kind="cpu" label="CPU" value={online ? server.cpuUsagePercent : null}/>
                        <Meter kind="memory" label="메모리" value={online ? server.memory?.usagePercent : null}/>
                        <Meter kind="storage" label="디스크" value={online ? server.disk?.usagePercent : null}/>
                    </dl>
                    <p className="mt-1.5 text-xs text-slate-600">
                        {error ?? (online && server.uptimeSeconds != null ? `가동 ${formatUptime(server.uptimeSeconds)}` : '자원 상세 보기')}
                    </p>
                </button>
                <button type="button" aria-haspopup="dialog" className={`${tileClass} px-3 py-2.5 sm:px-4`} onClick={() => setDetail('nas')}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold">NAS</span>
                        <Status healthy={nasHealthy}>
                            {nas === undefined ? '확인 중…' : nas?.stale ? '마지막 정상 수집값' : nasHealthy ? '응답 정상' : '상태 확인 불가'}
                        </Status>
                    </div>
                    <dl className="mt-2 grid gap-0.5">
                        <Meter kind="cpu" label="CPU" value={nas?.system?.cpuUsagePercent}/>
                        <Meter kind="memory" label="메모리" value={nas?.system?.memoryUsagePercent}/>
                        <Meter kind="storage" label={volume?.name ?? '볼륨'} value={volume?.usagePercent}/>
                    </dl>
                    <p className="mt-1.5 text-xs text-slate-600">
                        {storageWarning ? '저장소 상태 확인 필요' : nas?.system?.temperatureCelsius != null ? `시스템 온도 ${nas.system.temperatureCelsius}°C` : '저장소 상세 보기'}
                    </p>
                </button>
            </div>}

            <DashboardBoard
                previewing={previewing}
                onPreviewChange={setPreviewing}
                monitoringWidgets={monitoringWidgets}
            />

            {!previewing && <nav aria-label="홈 모니터링" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {([
                    ['docker', dockerSummary],
                    ['ports', portSummary],
                    ['services', '응답 상태와 지연 시간'],
                    ['incidents', '장애와 수집 공백'],
                ] as const).map(([id, summary]) => (
                    <button key={id} type="button" aria-haspopup="dialog" className={`${tileClass} px-3 py-3 sm:px-4`} onClick={() => setDetail(id)}>
                        <span className="flex items-center justify-between gap-2 text-sm font-semibold">
                            {detailLabels[id]} <span aria-hidden="true" className="text-slate-500">↗</span>
                        </span>
                        <span className="mt-1 block text-xs text-slate-600">{summary}</span>
                    </button>
                ))}
            </nav>}
            {props.isAdmin && (
                <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    <Link className="font-medium text-teal-800 hover:underline" to="/admin/devices">장비 관리</Link>
                    <Link className="font-medium text-teal-800 hover:underline" to="/admin/accounts">계정 등록</Link>
                </div>
            )}

            {detail && (
                <DetailPanel title={detailLabels[detail]} onClose={() => setDetail(null)}>
                    {props.details[detail]}
                </DetailPanel>
            )}
        </div>
    )
}
