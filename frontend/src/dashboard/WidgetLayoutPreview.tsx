import {useState, type ReactNode} from 'react'

type Width = 1 | 2 | 4

export type PreviewWidget = {
    id: string
    title: string
    widths: readonly Width[]
    content: (width: Width) => ReactNode
}

const columns = {1: 'col-span-1', 2: 'col-span-2', 4: 'col-span-4'}
const buttonClass = 'min-h-9 rounded-md border border-slate-300 bg-white px-2 text-xs font-medium disabled:opacity-40'

export default function WidgetLayoutPreview({widgets}: {widgets: PreviewWidget[]}) {
    const [layout, setLayout] = useState(() => widgets.map(({id, widths}) => ({id, width: widths[0]})))
    const catalog = new Map(widgets.map((widget) => [widget.id, widget]))
    const active = layout.filter(({id}) => catalog.has(id))
    const missing = widgets.filter(({id}) => !layout.some((entry) => entry.id === id))

    function move(index: number, offset: number) {
        setLayout((current) => {
            const next = current.filter(({id}) => catalog.has(id))
            const [entry] = next.splice(index, 1)
            next.splice(index + offset, 0, entry)
            return next
        })
    }

    return (
        <section aria-label="위젯 배치 미리보기" className="grid gap-3">
            <p className="text-xs text-slate-600">크기와 순서를 바꿔볼 수 있어요. 이 배치는 저장되지 않아요.</p>
            <ul aria-label="미리보기 위젯" className="grid grid-cols-4 items-stretch gap-2 md:grid-cols-8">
                {active.map(({id, width}) => {
                    const widget = catalog.get(id)!
                    return (
                        <li key={id} className={`${columns[width]} grid min-w-0 content-between gap-2 rounded-xl border border-slate-200 bg-white p-2 sm:p-3`}>
                            <div className="grid min-w-0 gap-1">
                                <h3 className="truncate text-xs font-semibold" title={widget.title}>{widget.title}</h3>
                                {widget.content(width)}
                            </div>
                            <select aria-label={`${widget.title} 크기`} value={width}
                                className="min-h-8 w-full rounded-md border border-slate-300 bg-slate-50 px-1 text-xs"
                                onChange={(event) => {
                                    const nextWidth = Number(event.target.value) as Width
                                    setLayout((current) => current.map((entry) => entry.id === id
                                        ? {...entry, width: nextWidth} : entry))
                                }}>
                                {widget.widths.map((size) => <option key={size} value={size}>{size}×1</option>)}
                            </select>
                        </li>
                    )
                })}
            </ul>
            {active.length === 0 && <p className="text-sm text-slate-600">아래에서 위젯을 추가해 보세요.</p>}
            <ol aria-label="위젯 순서" className="grid gap-1.5 sm:grid-cols-2">
                {active.map(({id}, index) => {
                    const title = catalog.get(id)!.title
                    return (
                        <li key={id} className="flex min-w-0 flex-wrap items-center justify-between gap-1.5 rounded-lg bg-slate-100 px-2 py-1">
                            <span className="min-w-0 truncate text-xs font-medium">{title}</span>
                            <div className="flex gap-1">
                                <button type="button" className={buttonClass} disabled={index === 0}
                                    aria-label={`${title} 앞으로`} onClick={() => move(index, -1)}>↑</button>
                                <button type="button" className={buttonClass} disabled={index === active.length - 1}
                                    aria-label={`${title} 뒤로`} onClick={() => move(index, 1)}>↓</button>
                                <button type="button" className={buttonClass} aria-label={`${title} 미리보기에서 제거`}
                                    onClick={() => setLayout((current) => current.filter((entry) => entry.id !== id))}>제거</button>
                            </div>
                        </li>
                    )
                })}
            </ol>
            {missing.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium">위젯 추가</span>
                    {missing.map(({id, title, widths}) => (
                        <button key={id} type="button" className={buttonClass}
                            onClick={() => setLayout((current) => [...current, {id, width: widths[0]}])}>{title}</button>
                    ))}
                </div>
            )}
        </section>
    )
}
