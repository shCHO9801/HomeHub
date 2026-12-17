import {useEffect, useState} from 'react'
import DashboardDeviceKey from '../devices/DashboardDeviceKey'
import {deviceStatuses, useDevices} from '../devices/useDevices'
import {getDashboardBoard, isShortcutUrl, saveDashboardBoard, type BoardTile} from './api'
import DashboardBoardEditor from './DashboardBoardEditor'
import WidgetLayoutPreview, {type PreviewWidget} from './WidgetLayoutPreview'

const buttonClass = 'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'

export default function DashboardBoard({previewing, onPreviewChange, monitoringWidgets}: {
    previewing: boolean
    onPreviewChange: (previewing: boolean) => void
    monitoringWidgets: PreviewWidget[]
}) {
    const {devices, failed: devicesFailed, refresh} = useDevices()
    const [saved, setSaved] = useState<BoardTile[] | null | undefined>()
    const [loadFailed, setLoadFailed] = useState(false)
    const [attempt, setAttempt] = useState(0)
    const [editing, setEditing] = useState(false)

    useEffect(() => {
        let active = true
        void getDashboardBoard().then(
            (tiles) => { if (active) setSaved(tiles) },
            () => { if (active) setLoadFailed(true) },
        )
        return () => { active = false }
    }, [attempt])

    const defaultTiles: BoardTile[] = saved === null || loadFailed
        ? (devices ?? []).map(({id}) => ({type: 'DEVICE', deviceId: id}))
        : []
    const tiles = saved ?? defaultTiles
    const devicesById = new Map(devices?.map((device) => [device.id, device]))
    const visibleTiles = tiles.filter((tile) => tile.type === 'DEVICE'
        ? devicesById.has(tile.deviceId) : isShortcutUrl(tile.url))
    const boardReady = saved !== undefined

    return (
        <section aria-label="홈 보드" className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">내 보드</h2>
                {!editing && (
                    <div className="flex gap-2">
                        <button type="button" className={buttonClass} onClick={() => onPreviewChange(!previewing)}>
                            {previewing ? '미리보기 닫기' : '위젯 배치 미리보기'}
                        </button>
                        {!previewing && <button type="button" className={buttonClass} onClick={refresh} disabled={devices === null && !devicesFailed}>
                            상태 새로고침
                        </button>}
                        {!previewing && <button type="button" className={buttonClass} disabled={!boardReady || devices === null} onClick={() => setEditing(true)}>
                            보드 편집
                        </button>}
                    </div>
                )}
            </div>
            {loadFailed && (
                <div className="mb-2 flex items-center gap-2 text-xs">
                    <p role="alert">저장된 보드를 불러오지 못했습니다.</p>
                    <button type="button" className={buttonClass} onClick={() => {
                        setLoadFailed(false)
                        setAttempt((count) => count + 1)
                    }}>다시 시도</button>
                </div>
            )}
            {devicesFailed && <p role="alert" className="mb-2 text-xs">장비 목록을 불러오지 못했습니다.</p>}
            {previewing ? (
                <WidgetLayoutPreview widgets={[
                    ...monitoringWidgets,
                    ...visibleTiles.map((tile, index): PreviewWidget => {
                        if (tile.type === 'LINK') {
                            return {
                                id: `link-${index}`,
                                title: tile.label,
                                widths: [1, 2],
                                content: (width) => width === 1 ? <span aria-hidden="true" className="text-teal-700">↗</span>
                                    : <p className="truncate text-xs text-slate-600">{new URL(tile.url).hostname}</p>,
                            }
                        }

                        const device = devicesById.get(tile.deviceId)!
                        const status = deviceStatuses[device.status] ?? deviceStatuses.UNKNOWN
                        return {
                            id: `device-${index}`,
                            title: device.name,
                            widths: [1, 2],
                            content: (width) => (
                                <span className="flex items-center gap-1.5 text-xs text-slate-600">
                                    <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${status.dotClass}`}/>
                                    {width === 2 ? status.label : <span className="sr-only">{status.label}</span>}
                                </span>
                            ),
                        }
                    }),
                ]}/>
            ) : editing ? (
                <DashboardBoardEditor
                    initialTiles={visibleTiles}
                    devices={devices ?? []}
                    onCancel={() => setEditing(false)}
                    onSave={async (next) => {
                        await saveDashboardBoard(next)
                        setSaved(next)
                        setEditing(false)
                    }}
                />
            ) : (
                <>
                    {visibleTiles.length === 0 && !loadFailed && !devicesFailed && (
                        <p className="text-xs text-slate-600">
                            {!boardReady || devices === null ? '보드를 불러오는 중…' : '보드에 타일을 추가해 보세요.'}
                        </p>
                    )}
                    <ul aria-label="보드 타일" className="flex flex-wrap gap-2">
                        {visibleTiles.map((tile, index) => {
                            if (tile.type === 'LINK') {
                                return (
                                    <li key={`link-${index}`} className="flex w-24">
                                        <a href={tile.url.trim()} target="_blank" rel="noopener noreferrer" title={tile.label}
                                            className="grid min-h-24 w-full content-center justify-items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-3 text-center shadow-sm hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700">
                                            <span aria-hidden="true" className="text-xl text-teal-700">↗</span>
                                            <span className="w-full truncate text-xs font-semibold">{tile.label}</span>
                                            <span className="sr-only"> (새 탭)</span>
                                        </a>
                                    </li>
                                )
                            }

                            const device = devicesById.get(tile.deviceId)
                            return device && <DashboardDeviceKey key={`device-${tile.deviceId}-${index}`} device={device}
                                status={deviceStatuses[device.status] ?? deviceStatuses.UNKNOWN}/>
                        })}
                    </ul>
                </>
            )}
        </section>
    )
}
