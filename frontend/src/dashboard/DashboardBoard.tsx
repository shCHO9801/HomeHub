import {useEffect, useRef, useState} from 'react'
import DashboardDeviceKey from '../devices/DashboardDeviceKey'
import {deviceStatuses, useDevices} from '../devices/useDevices'
import {getDashboardBoard, isShortcutUrl, saveDashboardBoard, type BoardTile, type WidgetKind} from './api'
import {gridClass, initialLayout, position, type BoardEntry, type BoardWidget, type Placement} from './boardLayout'
import WidgetLayoutEditor from './WidgetLayoutEditor'
import WidgetFace from './WidgetFace'

const buttonClass = 'rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-50'

export default function DashboardBoard({monitoringWidgets, onWidgetOpen}: {
    monitoringWidgets: BoardWidget[]
    onWidgetOpen: (kind: WidgetKind) => void
}) {
    const {devices, failed: devicesFailed, refresh} = useDevices()
    const [saved, setSaved] = useState<BoardTile[] | null | undefined>()
    const [loadFailed, setLoadFailed] = useState(false)
    const [attempt, setAttempt] = useState(0)
    const [editing, setEditing] = useState(false)
    const [editedLinks, setEditedLinks] = useState<Record<string, Extract<BoardTile, {type: 'LINK'}>>>({})
    const nextLink = useRef(0)

    useEffect(() => {
        let active = true
        void getDashboardBoard().then(
            (tiles) => { if (active) setSaved(tiles) },
            () => { if (active) setLoadFailed(true) },
        )
        return () => { active = false }
    }, [attempt])

    const devicesById = new Map(devices?.map((device) => [device.id, device]))
    const monitoringById = new Map(monitoringWidgets.map((widget) => [widget.id.toUpperCase(), widget]))
    const widgetTiles = monitoringWidgets.map(({id, defaultTile}): BoardTile => defaultTile ?? ({type: 'WIDGET', widget: id.toUpperCase() as WidgetKind}))
    const defaultMonitoring = widgetTiles.filter((tile) => tile.type === 'WIDGET' && !tile.metric)
    const defaultDevices = (devices ?? []).map(({id}): BoardTile => ({type: 'DEVICE', deviceId: id}))
    const boardReady = saved !== undefined
    const visibleTiles = saved === undefined && !loadFailed ? defaultMonitoring
        : saved === null || loadFailed ? [...defaultMonitoring, ...defaultDevices]
        : saved?.length && saved.every((tile) => tile.cell === undefined && !(tile.type === 'LINK' && tile.inLibrary)) ? [...defaultMonitoring, ...saved]
        : saved ?? []

    function entry(tile: BoardTile, fallbackId: string): BoardEntry | null {
        if (tile.type === 'WIDGET') {
            const id = tile.metric ? `${tile.widget}-${tile.metric}` : tile.widget
            const widget = monitoringById.get(id)
            const compact = tile.widget === 'SERVICES' || tile.widget === 'INCIDENTS'
            const displayedTile = compact && tile.cell !== undefined ? {...tile, width: 1 as const} : tile
            return widget ? {...widget, id, tile: displayedTile} : null
        }
        if (tile.type === 'DEVICE') {
            const device = devicesById.get(tile.deviceId)
            if (!device) return null
            const status = deviceStatuses[device.status] ?? deviceStatuses.UNKNOWN
            return {
                id: fallbackId,
                title: device.name,
                widths: [1, 2],
                tile,
                content: () => null,
                face: (width) => <DashboardDeviceKey device={device} status={status} wide={width === 2} preview/>,
            }
        }

        if (!isShortcutUrl(tile.url)) return null
        return {
            id: fallbackId,
            title: tile.label,
            widths: [1],
            tile: tile.cell !== undefined ? {...tile, width: 1} : tile,
            content: () => null,
            face: () => (
                <span className="grid justify-items-center gap-0.5 text-center">
                    <span aria-hidden="true" className="text-lg leading-5 text-teal-700 sm:text-2xl sm:leading-7">↗</span>
                    <span className="max-w-full truncate text-[10px] font-semibold sm:text-xs" title={tile.label}>{tile.label}</span>
                </span>
            ),
        }
    }

    const placedEntries = visibleTiles.flatMap((tile, index) => {
        if (tile.type === 'LINK' && tile.inLibrary) return []
        const value = entry(tile, tile.type === 'DEVICE' ? `device-${tile.deviceId}-${index}` : `link-${index}`)
        return value ? [value] : []
    })
    const placed = initialLayout(placedEntries).sort((a, b) => a.cell - b.cell)
    const catalog = new Map(placedEntries.map((value) => [value.id, value]))

    saved?.forEach((tile, index) => {
        if (tile.type !== 'LINK' || !tile.inLibrary) return
        const value = entry(tile, `library-${index}`)
        if (value) catalog.set(value.id, value)
    })

    for (const tile of [...widgetTiles, ...defaultDevices]) {
        if (tile.type === 'DEVICE' && placedEntries.some((value) => value.tile.type === 'DEVICE' && value.tile.deviceId === tile.deviceId)) continue
        const value = entry(tile, tile.type === 'DEVICE' ? `device-${tile.deviceId}` : '')
        if (value && !catalog.has(value.id)) catalog.set(value.id, value)
    }

    for (const [id, tile] of Object.entries(editedLinks)) {
        const value = entry(tile, id)
        if (value) catalog.set(id, value)
    }

    async function save(layout: Placement[]) {
        const placedIds = new Set(layout.map(({id}) => id))
        const next: BoardTile[] = layout.map(({id, cell, width}) => {
            const tile = catalog.get(id)!.tile
            return tile.type === 'LINK'
                ? {type: 'LINK', label: tile.label, url: tile.url, cell, width}
                : {...tile, cell, width}
        })
        for (const [id, {tile}] of catalog) {
            if (tile.type === 'LINK' && !placedIds.has(id)) {
                next.push({type: 'LINK', label: tile.label, url: tile.url, inLibrary: true})
            }
        }
        if (next.length > 50) throw new Error('보드와 목록에 위젯을 최대 50개까지 저장할 수 있습니다.')
        await saveDashboardBoard(next)
        setSaved(next)
        setEditing(false)
        setEditedLinks({})
    }

    return (
        <section aria-label="홈 보드" className="@container min-w-0 max-w-xl">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">내 보드</h2>
                {!editing && (
                    <div className="flex flex-wrap gap-2">
                        <button type="button" className={buttonClass} onClick={refresh} disabled={devices === null && !devicesFailed}>
                            상태 새로고침
                        </button>
                        <button type="button" className={buttonClass} disabled={!boardReady || devices === null} onClick={() => setEditing(true)}>
                            보드 편집
                        </button>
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
            {editing ? (
                <WidgetLayoutEditor widgets={[...catalog.values()]} initial={placed}
                    onSave={save}
                    onCancel={() => {
                        setEditing(false)
                        setEditedLinks({})
                    }}
                    onLink={(label, url, existingId) => {
                        const id = existingId ?? `new-link-${nextLink.current++}`
                        setEditedLinks((current) => ({...current, [id]: {type: 'LINK', label, url}}))
                        return id
                    }}
                />
            ) : (
                <>
                    {placed.length === 0 && boardReady && <p className="text-xs text-slate-600">보드에 타일을 추가해 보세요.</p>}
                    <ul aria-label="보드 타일" className={gridClass}>
                        {placed.map(({id, cell, width}) => {
                            const widget = catalog.get(id)!
                            const {tile} = widget
                            const tileClass = 'grid h-full w-full min-w-0 content-center gap-0.5 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 text-left sm:p-2 shadow-sm hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-teal-700'
                            if (tile.type === 'DEVICE') {
                                const device = devicesById.get(tile.deviceId)!
                                return (
                                    <li key={id} style={position(cell, width)} className="min-w-0">
                                        <DashboardDeviceKey device={device} wide={width === 2}
                                            status={deviceStatuses[device.status] ?? deviceStatuses.UNKNOWN}/>
                                    </li>
                                )
                            }

                            const content = <WidgetFace widget={widget} width={width}/>

                            return (
                                <li key={id} style={position(cell, width)} className="min-w-0">
                                    {tile.type === 'LINK' ? (
                                        <a href={tile.url.trim()} target="_blank" rel="noopener noreferrer" className={tileClass}>
                                            {content}<span className="sr-only"> (새 탭)</span>
                                        </a>
                                    ) : (
                                        <button type="button" aria-haspopup="dialog" onClick={() => onWidgetOpen(tile.widget)} className={tileClass}>
                                            {content}
                                        </button>
                                    )}
                                </li>
                            )
                        })}
                    </ul>
                </>
            )}
        </section>
    )
}
