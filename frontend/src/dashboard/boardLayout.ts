import type {ReactNode} from 'react'
import type {BoardTile, WidgetWidth} from './api'

export type Widget = {id: string; width: WidgetWidth}
export type Placement = Widget & {cell: number}
export type BoardWidget = {
    id: string
    title: string
    defaultTile?: Extract<BoardTile, {type: 'WIDGET'}>
    headerRight?: ReactNode
    face?: (width: WidgetWidth) => ReactNode
    widths: readonly WidgetWidth[]
    content: (width: WidgetWidth) => ReactNode
}
export type BoardEntry = BoardWidget & {tile: BoardTile}

export const columnCount = 4
export const maxRows = 100
export const gridClass = 'dashboard-widget-grid grid min-w-0 grid-cols-4 gap-1.5'

export function canPlace(layout: Placement[], widget: Widget, cell: number) {
    if (cell < 0 || cell >= maxRows * columnCount || cell % columnCount + widget.width > columnCount) return false
    return layout.every((entry) => entry.id === widget.id
        || cell + widget.width <= entry.cell || entry.cell + entry.width <= cell)
}

export function initialLayout(entries: BoardEntry[]) {
    let cell = 0
    return entries.map(({id, widths, tile}) => {
        const width = tile.width ?? widths[0]
        if (tile.cell !== undefined) return {id, width, cell: tile.cell}
        if (cell % columnCount + width > columnCount) cell += columnCount - cell % columnCount
        const placement = {id, width, cell}
        cell += width
        return placement
    })
}

export function position(cell: number, width: WidgetWidth = 1) {
    return {gridColumn: `${cell % columnCount + 1} / span ${width}`, gridRow: Math.floor(cell / columnCount) + 1}
}
