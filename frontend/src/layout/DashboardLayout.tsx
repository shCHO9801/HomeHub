import { NavLink, Outlet } from 'react-router'
import type { CurrentUser } from '../auth/api'

type DashboardLayoutProps = {
    currentUser: CurrentUser
    onLogout: () => Promise<void>
}

const primaryNavigationItems = [
    { path: '/', label: '홈', end: true },
    { path: '/server', label: '미니 PC', end: false },
    { path: '/nas', label: 'NAS', end: false },
    { path: '/incidents', label: '장애 이력', end: false },
    { path: '/devices', label: '내 장비', end: false },
]

function DashboardLayout({
                             currentUser,
                             onLogout,
                         }: DashboardLayoutProps) {
    const navigationItems = currentUser.role === 'ADMIN'
        ? [...primaryNavigationItems, {path: '/admin', label: '관리', end: false}]
        : primaryNavigationItems

    const navigationClassName = ({
                                     isActive,
                                 }: {
        isActive: boolean
    }) =>
        [
            'rounded-lg px-1 py-3 text-sm font-medium transition md:px-4',
            isActive
                ? 'bg-slate-950 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950',
        ].join(' ')

    return (
        <div className="min-h-screen bg-slate-100 text-slate-950">
            <header className="sticky top-0 z-10 border-b border-slate-200 bg-white md:hidden">
                <div className="flex items-center justify-between gap-4 px-6 py-4">
                    <div>
                        <p className="text-sm font-semibold">
                            My Home Hub
                        </p>
                        <p className="mt-1 font-mono text-xs text-slate-500">
                            {currentUser.username}
                        </p>
                    </div>

                    <button
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
                        onClick={() => void onLogout()}
                        type="button"
                    >
                        로그아웃
                    </button>
                </div>
            </header>

            <div className="mx-auto flex w-full max-w-7xl md:min-h-screen">
                <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-6 md:block">
                    <p className="font-mono text-xs tracking-[0.16em] text-slate-500 uppercase">
                        Local network
                    </p>

                    <h1 className="mt-3 text-2xl font-semibold tracking-tight">
                        My Home Hub
                    </h1>

                    <nav className="mt-8 flex flex-col gap-2">
                        {navigationItems.map((item) => (
                            <NavLink
                                className={navigationClassName}
                                end={item.end}
                                key={item.path}
                                to={item.path}
                            >
                                {item.label}
                            </NavLink>
                        ))}
                    </nav>

                    <div className="mt-8 border-t border-slate-200 pt-5">
                        <p className="text-sm font-medium">
                            {currentUser.username}
                        </p>
                        <p className="mt-1 font-mono text-xs text-slate-500">
                            {currentUser.role}
                        </p>

                        <button
                            className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                            onClick={() => void onLogout()}
                            type="button"
                        >
                            로그아웃
                        </button>
                    </div>
                </aside>

                <main className="min-w-0 flex-1 px-6 py-8 pb-[calc(6rem+env(safe-area-inset-bottom))] md:px-10 md:py-10">
                    <Outlet />
                </main>
            </div>

            <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white p-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden">
                {navigationItems.map((item) => (
                    <NavLink
                        className={(state) => `${navigationClassName(state)} min-w-0 flex-1 whitespace-nowrap max-sm:text-[11px]`}
                        end={item.end}
                        key={item.path}
                        to={item.path}
                    >
            <span className="block text-center">
              {item.label}
            </span>
                    </NavLink>
                ))}
            </nav>
        </div>
    )
}

export default DashboardLayout
