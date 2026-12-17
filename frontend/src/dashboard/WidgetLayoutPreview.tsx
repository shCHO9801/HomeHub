import {useRef, useState, type PointerEvent, type ReactNode} from 'react'

type Width = 1 | 2 | 4
type Widget = {id: string; width: Width}
type Placement = Widget & {cell: number}

export type PreviewWidget = {
    id: string
    title: string
    widths: readonly Width[]
    content: (width: Width) => ReactNode
}

const columnCount = 4
const buttonClass = 'min-h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium disabled:opacity-40'

function canPlace(layout: Placement[], widget: Widget, cell: number) {
    if (cell % columnCount + widget.width > columnCount) return false
    return layout.every((entry) => entry.id === widget.id
        || cell + widget.width <= entry.cell || entry.cell + entry.width <= cell)
}

function initialLayout(widgets: PreviewWidget[]) {
    let cell = 0
    return widgets.map(({id, widths}) => {
        const width = widths[0]
        if (cell % columnCount + width > columnCount) cell += columnCount - cell % columnCount
        const placement = {id, width, cell}
        cell += width
        return placement
    })
}

function position(cell: number, width: Width = 1) {
    return {gridColumn: `${cell % columnCount + 1} / span ${width}`, gridRow: Math.floor(cell / columnCount) + 1}
}

export default function WidgetLayoutPreview({widgets}: {widgets: PreviewWidget[]}) {
    const [layout, setLayout] = useState(() => initialLayout(widgets))
    const [pending, setPending] = useState<Widget | null>(null)
    const [hoverCell, setHoverCell] = useState<number | null>(null)
    const [selectedId, setSelectedId] = useState('')
    const [selectedWidth, setSelectedWidth] = useState<Width>()
    const [message, setMessage] = useState('')
    const grid = useRef<HTMLUListElement>(null)
    const pointer = useRef<{x: number; y: number; moved: boolean} | null>(null)
    const catalog = new Map(widgets.map((widget) => [widget.id, widget]))
    const active = layout.filter(({id}) => catalog.has(id)).sort((a, b) => a.cell - b.cell)
    const missing = widgets.filter(({id}) => !active.some((entry) => entry.id === id))
    const selected = missing.find(({id}) => id === selectedId)
    const rowCount = Math.max(4, ...active.map(({cell}) => Math.floor(cell / columnCount) + 2))

    function place(widget: Widget, cell: number) {
        if (!canPlace(active, widget, cell)) {
            setMessage('위젯이 들어갈 빈칸을 골라 주세요.')
            return
        }

        setLayout([...active.filter(({id}) => id !== widget.id), {...widget, cell}])
        setPending(null)
        setMessage('')
    }

    function cellAt(event: PointerEvent<HTMLButtonElement>) {
        const targets = document.elementsFromPoint(event.clientX, event.clientY)
        const slot = targets.find((target) => target.hasAttribute('data-board-cell') && grid.current?.contains(target))
        return slot ? Number(slot.getAttribute('data-board-cell')) : null
    }

    return (
        <section aria-label="위젯 배치 미리보기" className="grid max-w-3xl gap-3">
            <p className="text-xs text-slate-600">타일 상단을 잡아 옮기거나, 타일을 누른 뒤 빈칸을 선택하세요. 미리보기 배치는 저장되지 않아요.</p>
            <div className="flex flex-wrap items-center gap-2">
                <select aria-label="추가할 위젯" className={buttonClass} value={selected?.id ?? ''}
                    onChange={(event) => {
                        setSelectedId(event.target.value)
                        setSelectedWidth(undefined)
                    }}>
                    <option value="">위젯 선택</option>
                    {missing.map(({id, title}) => <option key={id} value={id}>{title}</option>)}
                </select>
                {selected && (
                    <select aria-label="추가할 위젯 크기" className={buttonClass} value={selectedWidth ?? selected.widths[0]}
                        onChange={(event) => setSelectedWidth(Number(event.target.value) as Width)}>
                        {selected.widths.map((width) => <option key={width} value={width}>{width}×1</option>)}
                    </select>
                )}
                <button type="button" className={buttonClass} disabled={!selected} onClick={() => {
                    if (selected) setPending({id: selected.id, width: selectedWidth ?? selected.widths[0]})
                    setMessage('')
                }}>위치 선택</button>
            </div>
            {pending && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    <p role="status">{catalog.get(pending.id)?.title} · {pending.width}×1 · 빈칸을 선택하세요.</p>
                    {active.some(({id}) => id === pending.id) && (
                        <button type="button" className={buttonClass} onClick={() => {
                            setLayout((current) => current.filter(({id}) => id !== pending.id))
                            setPending(null)
                        }}>위젯 제거</button>
                    )}
                    <button type="button" className={buttonClass} onClick={() => {
                        setPending(null)
                        setMessage('')
                    }}>취소</button>
                </div>
            )}
            {message && <p role="alert" className="text-xs text-amber-800">{message}</p>}
            <ul ref={grid} aria-label="미리보기 위젯" className="grid grid-cols-4 auto-rows-[7.25rem] gap-1.5 sm:gap-2">
                {Array.from({length: rowCount * columnCount}, (_, cell) => {
                    const occupied = active.some((entry) => cell >= entry.cell && cell < entry.cell + entry.width)
                    const valid = pending && canPlace(active, pending, cell)
                    const highlighted = pending && hoverCell !== null && canPlace(active, pending, hoverCell)
                        && cell >= hoverCell && cell < hoverCell + pending.width
                    return (
                        <li key={`cell-${cell}`} data-board-cell={cell} style={position(cell)} className="min-w-0">
                            <button type="button" aria-label={`${Math.floor(cell / columnCount) + 1}행 ${cell % columnCount + 1}열`}
                                disabled={!valid || occupied} onClick={() => { if (pending) place(pending, cell) }}
                                className={`size-full rounded-xl border border-dashed ${highlighted ? 'border-teal-600 bg-teal-200'
                                    : valid && !occupied ? 'border-teal-400 bg-teal-50' : 'border-slate-300 bg-slate-100/40'}`}/>
                        </li>
                    )
                })}
                {active.map((entry) => {
                    const widget = catalog.get(entry.id)!
                    return (
                        <li key={entry.id} style={position(entry.cell, entry.width)}
                            className={`z-10 grid min-w-0 content-start gap-1 overflow-hidden rounded-xl border bg-white p-2 shadow-sm ${pending?.id === entry.id ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200'}`}>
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
        </section>
    )
}
