import {useRef, useState, type PointerEvent, type SubmitEvent} from 'react'
import {isShortcutUrl, MAX_BOARD_TILES, type WidgetWidth} from './api'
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
    const [selectedId, setSelectedId] = useState('')
    const [selectedWidth, setSelectedWidth] = useState<WidgetWidth>()
    const [message, setMessage] = useState('')
    const grid = useRef<HTMLUListElement>(null)
    const pointer = useRef<{x: number; y: number; moved: boolean} | null>(null)
    const catalog = new Map(widgets.map((widget) => [widget.id, widget]))
    const active = layout.filter(({id}) => catalog.has(id)).sort((a, b) => a.cell - b.cell)
    const missing = widgets.filter(({id}) => !active.some((entry) => entry.id === id))
    const selected = missing.find(({id}) => id === selectedId)
    const rowCount = Math.min(maxRows, Math.max(4, ...active.map(({cell}) => Math.floor(cell / columnCount) + 2)))
    const selectedEntry = pending && catalog.get(pending.id)
    const isFull = active.length >= MAX_BOARD_TILES

    function place(widget: Widget, cell: number) {
        if (!canPlace(active, widget, cell) || (isFull && !active.some(({id}) => id === widget.id))) {
            setMessage('위젯이 들어갈 빈칸을 골라 주세요.')
            return
        }

        setLayout([...active.filter(({id}) => id !== widget.id), {...widget, cell}])
        setPending(null)
        setMessage('')
    }

    function cellAt(event: PointerEvent<HTMLButtonElement>) {
        const targets = document.elementsFromPoint(event.clientX, event.clientY)
        if (!targets[0] || !grid.current?.contains(targets[0])) return null
        const slot = targets.find((target) => target.hasAttribute('data-board-cell') && grid.current?.contains(target))
        return slot ? Number(slot.getAttribute('data-board-cell')) : null
    }

    async function saveBoard() {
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
        if (!linkForm || !linkForm.label.trim() || !isShortcutUrl(linkForm.url)) {
            setMessage('이름과 올바른 http 또는 https 주소를 입력해 주세요.')
            return
        }
        const id = onLink(linkForm.label.trim(), linkForm.url.trim(), linkForm.id)
        if (!linkForm.id) setSelectedId(id)
        setSelectedWidth(undefined)
        setLinkForm(null)
        setMessage('')
    }

    return (
        <fieldset aria-label="보드 배치 편집" disabled={saving} className="grid min-w-0 max-w-3xl gap-3 [overflow-anchor:none]">
            <p className="text-xs text-slate-600">타일 상단을 잡아 옮기거나, 타일을 누른 뒤 빈칸을 선택하세요.</p>
            <div className="flex flex-wrap items-center gap-2">
                <select disabled={isFull} aria-label="추가할 위젯" className={buttonClass} value={selected?.id ?? ''}
                    onChange={(event) => {
                        setSelectedId(event.target.value)
                        setSelectedWidth(undefined)
                    }}>
                    <option value="">위젯 선택</option>
                    {missing.map(({id, title}) => <option key={id} value={id}>{title}</option>)}
                </select>
                {selected && (
                    <select aria-label="추가할 위젯 크기" className={buttonClass} value={selectedWidth ?? selected.widths[0]}
                        onChange={(event) => setSelectedWidth(Number(event.target.value) as WidgetWidth)}>
                        {selected.widths.map((width) => <option key={width} value={width}>{width}×1</option>)}
                    </select>
                )}
                <button type="button" className={buttonClass} disabled={!selected || isFull} onClick={() => {
                    if (selected) setPending({id: selected.id, width: selectedWidth ?? selected.widths[0]})
                    setMessage('')
                }}>위치 선택</button>
                <button type="button" className={buttonClass} disabled={isFull} onClick={() => setLinkForm({label: '', url: ''})}>바로가기 추가</button>
            </div>
            {linkForm && (
                <form onSubmit={submitLink} className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-2">
                    <input aria-label="바로가기 이름" placeholder="바로가기 이름" value={linkForm.label} maxLength={80} required
                        className={`${buttonClass} min-w-0 max-w-full`} onChange={(event) => setLinkForm({...linkForm, label: event.target.value})}/>
                    <input aria-label="바로가기 주소" placeholder="https://" type="url" value={linkForm.url} maxLength={2048} required
                        className={`${buttonClass} min-w-0 grow`} onChange={(event) => setLinkForm({...linkForm, url: event.target.value})}/>
                    <button type="submit" className={buttonClass}>{linkForm.id ? '이름·주소 적용' : '위젯 목록에 추가'}</button>
                    <button type="button" className={buttonClass} onClick={() => setLinkForm(null)}>닫기</button>
                </form>
            )}
            {pending && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <p role="status">{catalog.get(pending.id)?.title} · {pending.width}×1 · 빈칸을 선택하세요.</p>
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
                    const valid = pending && canPlace(active, pending, cell)
                    const highlighted = pending && hoverCell !== null && canPlace(active, pending, hoverCell)
                        && cell >= hoverCell && cell < hoverCell + pending.width
                    return (
                        <li key={`cell-${cell}`} data-board-cell={cell} style={position(cell)} className="relative min-w-0">
                            <button type="button" aria-label={`${Math.floor(cell / columnCount) + 1}행 ${cell % columnCount + 1}열`}
                                disabled={!valid || occupied} onClick={() => { if (pending) place(pending, cell) }}
                                className={`absolute inset-0 rounded-xl border border-dashed ${highlighted ? 'border-teal-600 bg-teal-200'
                                    : valid && !occupied ? 'border-teal-400 bg-teal-50' : 'border-slate-300 bg-slate-100/40'}`}/>
                        </li>
                    )
                })}
                {active.map((entry) => {
                    const widget = catalog.get(entry.id)!
                    return (
                        <li key={entry.id} style={position(entry.cell, entry.width)}
                            className={`z-10 grid min-w-0 content-start gap-1 rounded-xl border bg-white p-2 shadow-sm ${pending?.id === entry.id ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200'}`}>
                            <button type="button" title={widget.title} aria-label={`${widget.title} 이동`}
                                aria-pressed={pending?.id === entry.id}
                                className="min-w-0 touch-none cursor-grab truncate rounded-md bg-slate-100 px-1 py-1 text-left text-xs font-semibold select-none active:cursor-grabbing"
                                onClick={(event) => {
                                    if (event.detail === 0 || !pointer.current?.moved) {
                                        setPending(entry)
                                        setMessage('')
                                    }
                                    pointer.current = null
                                }}
                                onPointerDown={(event) => {
                                    if (event.button !== 0) return
                                    pointer.current = {x: event.clientX, y: event.clientY, moved: false}
                                    event.currentTarget.setPointerCapture(event.pointerId)
                                }}
                                onPointerMove={(event) => {
                                    const start = pointer.current
                                    if (!start) return
                                    if (!start.moved && Math.hypot(event.clientX - start.x, event.clientY - start.y) < 6) return
                                    start.moved = true
                                    setPending(entry)
                                    setHoverCell(cellAt(event))
                                }}
                                onPointerUp={(event) => {
                                    if (pointer.current?.moved) {
                                        const cell = cellAt(event)
                                        if (cell !== null) place(entry, cell)
                                    }
                                    setHoverCell(null)
                                }}
                                onPointerCancel={() => {
                                    pointer.current = null
                                    setHoverCell(null)
                                }}>
                                {widget.title}
                            </button>
                            {widget.content(entry.width)}
                        </li>
                    )
                })}
            </ul>
            <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-20 flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-sm md:bottom-2">
                <button type="button" className={`${buttonClass} border-slate-900 bg-slate-900 text-white`}
                    disabled={Boolean(pending || linkForm)} onClick={() => void saveBoard()}>{saving ? '저장 중…' : '보드 저장'}</button>
                <button type="button" className={buttonClass} onClick={onCancel}>편집 취소</button>
            </div>
        </fieldset>
    )
}
