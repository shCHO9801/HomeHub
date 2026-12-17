import type {WidgetWidth} from './api'
import type {BoardWidget} from './boardLayout'

export default function WidgetFace({widget, width}: {widget: BoardWidget; width: WidgetWidth}) {
    if (widget.face) return widget.face(width)

    return (
        <>
            <span className="flex min-w-0 items-center justify-between gap-1 leading-4">
                <span className="truncate text-[11px] font-semibold sm:text-xs" title={widget.title}>{widget.title}</span>
                {widget.headerRight}
            </span>
            {widget.content(width)}
        </>
    )
}
