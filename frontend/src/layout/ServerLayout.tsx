import {NavLink, Outlet} from 'react-router'

const tabs = [
    {to: '/server', label: '개요', end: true},
    {to: '/server/docker', label: 'Docker', end: false},
    {to: '/server/ports', label: '포트', end: false},
]

export default function ServerLayout() {
    return (
        <div className="space-y-6">
            <nav aria-label="미니 PC 메뉴" className="flex flex-wrap gap-2">
                {tabs.map(({to, label, end}) => (
                    <NavLink
                        key={to}
                        to={to}
                        end={end}
                        className={({isActive}) =>
                            `rounded-lg px-4 py-2 text-sm font-medium ${
                                isActive
                                    ? 'bg-slate-950 text-white'
                                    : 'bg-white text-slate-600 hover:bg-slate-200'
                            }`
                        }
                    >
                        {label}
                    </NavLink>
                ))}
            </nav>
            <Outlet/>
        </div>
    )
}
