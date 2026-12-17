import {useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type SubmitEvent} from 'react'
import {createPortal} from 'react-dom'
import WidgetFace from './WidgetFace'
import {normalizeShortcutUrl, MAX_BOARD_TILES, type WidgetWidth} from './api'
import {canPlace, columnCount, gridClass, maxRows, position, type BoardEntry, type Placement, type Widget} from './boardLayout'

const buttonClass = 'min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium disabled:opacity-40'

export default function WidgetLayoutEditor({widgets, initial, onSave, onCancel, onLink}: {
    widgets: BoardEntry[]
    initial: Placement[]
    onSave: (layout: Placement[]) => Promise<void>
    onCancel: () => void
    onLink: (label: string, url: string, id?: string) => string
}) {
    const [layout, setLayout] = useState(initial)
    const [saving, setSaving] = useState(false)
    const [linkForm, setLinkForm] = useState<{id?: string; label: string; url: string} | null>(null)
    const [pending, setPending] = useState<Widget | null>(null)
    const [hoverCell, setHoverCell] = useState<number | null>(null)
    const [libraryOpen, setLibraryOpen] = useState(false)
    const [dragged, setDragged] = useState<(Widget & {x: number; y: number; size: number}) | null>(null)
    const [message, setMessage] = useState('')
    const grid = useRef<HTMLUListElement>(null)
    const pointer = useRef<{id: number; x: number; y: number; currentX: number; currentY: number; moved: boolean} | null>(null)
    const scrollFrame = useRef<number | null>(null)
    const pointerListeners = useRef<AbortController | null>(null)
    const catalog = new Map(widgets.map((widget) => [widget.id, widget]))
    const active = layout.filter(({id}) => catalog.has(id)).sort((a, b) => a.cell - b.cell)
    const missing = widgets.filter(({id}) => !active.some((entry) => entry.id === id))
    const rowCount = Math.min(maxRows, Math.max(4, ...active.map(({cell}) => Math.floor(cell / columnCount) + 2)))
    const selectedEntry = pending && catalog.get(pending.id)
    const selectedPlacement = pending && active.find(({id}) => id === pending.id)
    const isFull = active.length >= MAX_BOARD_TILES
    const highlightedWidget = dragged ?? pending

    useEffect(() => () => {
        pointerListeners.current?.abort()
        if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current)
    }, [])

    function place(widget: Widget, cell: number) {
        if (!canPlace(active, widget, cell) || (isFull && !active.some(({id}) => id === widget.id))) {
            setMessage('위젯이 들어갈 빈칸을 골라 주세요.')
            return
        }

        if (!active.some(({id}) => id === widget.id)) setLibraryOpen(false)
        setLayout([...active.filter(({id}) => id !== widget.id), {...widget, cell}])
        setPending(null)
        setMessage('')
    }

    function addToFirstOpenCell(widget: Widget) {
        if (isFull) {
            setMessage(`위젯은 최대 ${MAX_BOARD_TILES}개까지 배치할 수 있어요. 타일을 제거한 뒤 다시 시도해 주세요.`)
            return
        }
        for (let cell = 0; cell < rowCount * columnCount; cell += 1) {
            if (!canPlace(active, widget, cell)) continue
            place(widget, cell)
            return
        }

        setMessage('위젯을 추가할 빈칸이 없어요. 타일을 옮기거나 제거한 뒤 다시 시도해 주세요.')
    }

    function cellAt(x: number, y: number) {
        const targets = document.elementsFromPoint(x, y)
        if (!targets[0] || !grid.current?.contains(targets[0])) return null
        const slot = targets.find((target) => target.hasAttribute('data-board-cell') && grid.current?.contains(target))
        return slot ? Number(slot.getAttribute('data-board-cell')) : null
    }

    function stopDrag() {
        if (scrollFrame.current !== null) cancelAnimationFrame(scrollFrame.current)
        scrollFrame.current = null
        setDragged(null)
        setHoverCell(null)
    }

    function scrollWhileDragging() {
        const current = pointer.current
        if (!current?.moved) return
        const visibleHeight = window.visualViewport?.height ?? window.innerHeight
        const top = 90
        const bottom = visibleHeight - 100
        const distance = current.currentY > bottom ? 8 : current.currentY < top ? -8 : 0
        if (distance) {
            window.scrollBy(0, distance)
            setHoverCell(cellAt(current.currentX, current.currentY))
        }
        scrollFrame.current = requestAnimationFrame(scrollWhileDragging)
    }

    function dragControls(widget: Widget, fromLibrary = false) {
        return {
            onClick: (event: React.MouseEvent<HTMLButtonElement>) => {
                if (event.detail === 0 || !pointer.current?.moved) {
                    if (fromLibrary) addToFirstOpenCell(widget)
                    else {
                        setPending(widget)
                        setMessage('')
                    }
                }
                pointer.current = null
            },
            onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
                if (event.button !== 0 || !event.isPrimary) return
                pointerListeners.current?.abort()
                const listener = new AbortController()
                pointerListeners.current = listener
                const start = {
                    id: event.pointerId,
                    x: event.clientX, y: event.clientY,
                    currentX: event.clientX, currentY: event.clientY, moved: false,
                }
                pointer.current = start

                window.addEventListener('pointermove', (move) => {
                    if (start.id !== move.pointerId) return
                    const {clientX: x, clientY: y} = move
                    if (!start.moved && Math.hypot(x - start.x, y - start.y) < 6) return
                    start.moved = true
                    start.currentX = x
                    start.currentY = y
                    setDragged({...widget, x, y, size: ((grid.current?.clientWidth ?? 320) + 6) * widget.width / columnCount - 6})
                    setHoverCell(cellAt(x, y))
                    if (scrollFrame.current === null) scrollFrame.current = requestAnimationFrame(scrollWhileDragging)
                }, {signal: listener.signal})
                window.addEventListener('pointerup', (release) => {
                    if (start.id !== release.pointerId) return
                    if (start.moved) {
                        const cell = cellAt(release.clientX, release.clientY)
                        if (cell !== null) place(widget, cell)
                    }
                    stopDrag()
                    listener.abort()
                }, {signal: listener.signal})
                window.addEventListener('pointercancel', (cancel) => {
                    if (start.id !== cancel.pointerId) return
                    pointer.current = null
                    stopDrag()
                    listener.abort()
                }, {signal: listener.signal})
            },
        }
    }

    async function saveBoard() {
        if (linkForm) {
            setMessage('링크 정보를 먼저 추가하거나 입력창을 닫아 주세요.')
            return
        }
        setSaving(true)
        setMessage('')
        try {
            await onSave(active)
        } catch (error) {
            setMessage(error instanceof Error ? error.message : '홈 보드를 저장하지 못했습니다.')
            setSaving(false)
        }
    }

    function submitLink(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault()
        const url = normalizeShortcutUrl(linkForm?.url ?? '')
        if (!linkForm || !linkForm.label.trim() || !url) {
            setMessage('바로가기 이름과 올바른 웹 주소를 입력해 주세요.')
            return
        }

        const id = onLink(linkForm.label.trim(), url, linkForm.id)
        setLinkForm(null)
        setMessage('')
        if (!linkForm.id) addToFirstOpenCell({id, width: 1})
    }

    return (
        <fieldset aria-label="보드 배치 편집" disabled={saving} className="grid min-w-0 max-w-3xl gap-3 [overflow-anchor:none]">
            <p className="text-xs text-slate-600">타일을 끌거나, 타일을 누른 뒤 빈칸을 선택하세요.</p>
            <div className="flex gap-2">
                <button type="button" className={buttonClass} aria-expanded={libraryOpen}
                    onClick={() => setLibraryOpen(!libraryOpen)}>위젯 추가</button>
            </div>
            {libraryOpen && (
                <section aria-label="추가할 위젯" className="grid min-w-0 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-2">
                    <button type="button" className={`${buttonClass} justify-self-start`} disabled={isFull}
                        onClick={() => setLinkForm({label: '', url: ''})}>링크 추가</button>
                    {missing.length === 0 && <p className="text-xs text-slate-600">추가할 위젯이 없습니다.</p>}
                    <ul className="@container grid grid-cols-4 gap-1.5">
                        {missing.map((widget) => widget.widths.map((width) => (
                            <li key={`${widget.id}-${width}`} style={{gridColumn: `span ${width}`}} className="min-w-0">
                                <button type="button" aria-label={`${widget.title} ${width}×1 가져오기`}
                                    className="dashboard-widget-preview grid w-full min-w-0 touch-none cursor-grab content-center gap-0.5 overflow-hidden rounded-xl border border-slate-300 bg-white p-1.5 text-left select-none focus-visible:outline-2 focus-visible:outline-teal-700 active:cursor-grabbing disabled:opacity-50"
                                    {...dragControls({id: widget.id, width}, true)}>
                                    <WidgetFace widget={widget} width={width}/>
                                </button>
                                <p aria-hidden="true" className="mt-0.5 text-center text-[10px] text-slate-500">{width}×1</p>
                            </li>
                        )))}
                    </ul>
                </section>
            )}
            {linkForm && (
                <form onSubmit={submitLink} className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2">
                    <input aria-label="바로가기 이름" placeholder="바로가기 이름" value={linkForm.label} maxLength={80} required
                        className={`${buttonClass} min-w-0 max-w-full`} onChange={(event) => setLinkForm({...linkForm, label: event.target.value})}/>
                    <input aria-label="바로가기 주소" placeholder="nas.example.com" inputMode="url" autoCapitalize="none" spellCheck={false} value={linkForm.url} maxLength={2048} required
                        className={`${buttonClass} min-w-0 grow`} onChange={(event) => setLinkForm({...linkForm, url: event.target.value})}/>
                    <button type="submit" className={buttonClass}>{linkForm.id ? '이름·주소 적용' : '링크 위젯 생성'}</button>
                    <button type="button" className={buttonClass} onClick={() => setLinkForm(null)}>닫기</button>
                </form>
            )}
            {pending && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <p role="status">{catalog.get(pending.id)?.title} · {pending.width}×1 · 빈칸을 선택하세요.</p>
                    {selectedPlacement && selectedEntry && selectedEntry.widths.length > 1 && (
                        <select aria-label="선택한 위젯 크기" className={buttonClass} value={pending.width}
                            onChange={(event) => {
                                const resized = {...pending, width: Number(event.target.value) as WidgetWidth}
                                if (canPlace(active, resized, selectedPlacement.cell)) {
                                    place(resized, selectedPlacement.cell)
                                } else {
                                    setPending(resized)
                                    setMessage('이 크기로 들어갈 빈칸을 선택해 주세요.')
                                }
                            }}>
                            {selectedEntry.widths.map((width) => <option key={width} value={width}>{width}×1</option>)}
                        </select>
                    )}
                    {selectedEntry?.tile.type === 'LINK' && (
                        <button type="button" className={buttonClass} onClick={() => {
                            const tile = selectedEntry.tile
                            if (tile.type === 'LINK') setLinkForm({id: pending.id, label: tile.label, url: tile.url})
                        }}>이름·주소 수정</button>
                    )}
                    {active.some(({id}) => id === pending.id) && (
                        <button type="button" className={buttonClass} onClick={() => {
                            setLayout((current) => current.filter(({id}) => id !== pending.id))
                            setPending(null)
                        }}>위젯 제거</button>
                    )}
                    <button type="button" className={buttonClass} onClick={() => {
                        setPending(null)
                        setMessage('')
                    }}>위치 선택 취소</button>
                </div>
            )}
            {message && <p role="alert" className="text-xs text-amber-800">{message}</p>}
            <ul ref={grid} aria-label="편집 중인 위젯" className={gridClass}>
                {Array.from({length: rowCount * columnCount}, (_, cell) => {
                    const occupied = active.some((entry) => cell >= entry.cell && cell < entry.cell + entry.width)
                    const valid = highlightedWidget && canPlace(active, highlightedWidget, cell)
                    const highlighted = highlightedWidget && hoverCell !== null && canPlace(active, highlightedWidget, hoverCell)
                        && cell >= hoverCell && cell < hoverCell + highlightedWidget.width
                    return (
                        <li key={`cell-${cell}`} data-board-cell={cell} style={position(cell)} className="relative min-w-0">
                            <button type="button" aria-label={`${Math.floor(cell / columnCount) + 1}행 ${cell % columnCount + 1}열`}
                                disabled={!pending || !valid || occupied} onClick={() => { if (pending) place(pending, cell) }}
                                className={`absolute inset-0 rounded-xl border border-dashed ${highlighted ? 'border-teal-600 bg-teal-200'
                                    : valid && !occupied ? 'border-teal-400 bg-teal-50' : 'border-slate-300 bg-slate-100/40'}`}/>
                        </li>
                    )
                })}
                {active.map((entry) => {
                    const widget = catalog.get(entry.id)!
                    return (
                        <li key={entry.id} style={position(entry.cell, entry.width)} className="z-10 min-w-0">
                            <button type="button" title={widget.title} aria-label={`${widget.title} 이동`}
                                aria-pressed={pending?.id === entry.id}
                                className={`grid size-full min-w-0 touch-none cursor-grab content-center gap-0.5 overflow-hidden rounded-xl border bg-white p-1.5 text-left select-none shadow-sm focus-visible:outline-2 focus-visible:outline-teal-700 active:cursor-grabbing ${pending?.id === entry.id ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200'}`}
                                {...dragControls(entry)}>
                                <WidgetFace widget={widget} width={entry.width}/>
                            </button>
                        </li>
                    )
                })}
            </ul>
            {dragged && createPortal(
                <div aria-hidden="true" className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl border border-teal-500 bg-white/95 p-2 text-xs shadow-lg"
                    style={{left: dragged.x, top: dragged.y, width: dragged.size, minHeight: (dragged.size + 6) / dragged.width - 6}}>
                    <WidgetFace widget={catalog.get(dragged.id)!} width={dragged.width}/>
                </div>,
                document.body,
            )}
            <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm md:bottom-2">
                <button type="button" className="min-h-9 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-40"
                    onClick={() => void saveBoard()}>{saving ? '저장 중…' : '편집 완료'}</button>
                <button type="button" className={buttonClass} onClick={onCancel}>편집 취소</button>
            </div>
        </fieldset>
    )
}
