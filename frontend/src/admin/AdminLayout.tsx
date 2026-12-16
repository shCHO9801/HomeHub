import {NavLink, Outlet} from 'react-router'

export default function AdminLayout() {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-semibold">관리</h2>
            <nav aria-label="관리 메뉴" className="my-5 flex flex-wrap gap-2 border-b border-slate-200 pb-4">
                <NavLink to="accounts" className="rounded-lg px-3 py-2 text-sm aria-[current=page]:bg-slate-900 aria-[current=page]:text-white">
                    계정 등록
                </NavLink>
                <NavLink to="devices" className="rounded-lg px-3 py-2 text-sm aria-[current=page]:bg-slate-900 aria-[current=page]:text-white">
                    장비 관리
                </NavLink>
            </nav>
            <Outlet/>
        </section>
    )
}
