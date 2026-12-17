import {useCallback, useEffect, useState} from 'react'
import {Navigate, Route, Routes} from 'react-router'
import type {CurrentUser} from './auth/api'
import DashboardLayout from './layout/DashboardLayout'
import DockerContainerPanel from './monitoring/DockerContainerPanel'
import DashboardOverview from './layout/DashboardOverview'
import ServerLayout from './layout/ServerLayout'
import MonitoringHistoryPanel from './monitoring/MonitoringHistoryPanel'
import PortInventoryPanel from './monitoring/PortInventoryPanel'
import ServerMonitoringPanel from './monitoring/ServerMonitoringPanel'
import ServiceHealthPanel from './monitoring/servicehealth/ServiceHealthPanel'
import type {
    DockerContainerResponse,
    PortStatusResponse,
    ServerStatusResponse,
} from './monitoring/api'
import {
    getDockerContainers,
    getPorts,
    getServerStatus,
} from './monitoring/api'
import NasIncidentPanel from './synology/NasIncidentPanel'
import IncidentOverviewPanel from './incidents/IncidentOverviewPanel'
import DevicesPage from './devices/DevicesPage'
import AdminLayout from './admin/AdminLayout'
import AdminDeviceManagement from './devices/AdminDeviceManagement'
import MemberCreationForm from './users/MemberCreationForm'
import NasMonitoringHistoryPanel from './synology/NasMonitoringHistoryPanel'
import NasStoragePage from './synology/NasStoragePage'

const MONITORING_REFRESH_INTERVAL = 10_000

type DashboardAppProps = {
    currentUser: CurrentUser
    onLogout: () => Promise<void>
}

function DashboardApp({
                          currentUser,
                          onLogout,
                      }: DashboardAppProps) {
    const [serverStatus, setServerStatus] =
        useState<ServerStatusResponse | null>(null)
    const [isMonitoringLoading, setIsMonitoringLoading] =
        useState(true)
    const [isMonitoringRefreshing, setIsMonitoringRefreshing] =
        useState(false)
    const [monitoringError, setMonitoringError] =
        useState<string | null>(null)
    const [dockerContainers, setDockerContainers] =
        useState<DockerContainerResponse[]>([])
    const [isDockerLoading, setIsDockerLoading] =
        useState(true)
    const [dockerError, setDockerError] =
        useState<string | null>(null)
    const [ports, setPorts] =
        useState<PortStatusResponse[]>([])
    const [isPortLoading, setIsPortLoading] =
        useState(true)
    const [portError, setPortError] =
        useState<string | null>(null)

    const loadServerStatus = useCallback(
        async (refreshing = false) => {
            if (refreshing) {
                setIsMonitoringRefreshing(true)
            } else {
                setIsMonitoringLoading(true)
            }

            try {
                setServerStatus(await getServerStatus())
                setMonitoringError(null)
            } catch (error) {
                setMonitoringError(
                    error instanceof Error
                        ? error.message
                        : '서버 상태를 불러오지 못했습니다.',
                )
            } finally {
                setIsMonitoringLoading(false)
                setIsMonitoringRefreshing(false)
            }
        },
        [],
    )

    const loadDockerContainers = useCallback(
        async (showLoading = false) => {
            if (showLoading) {
                setIsDockerLoading(true)
            }

            try {
                setDockerContainers(
                    await getDockerContainers(),
                )
                setDockerError(null)
            } catch (error) {
                setDockerError(
                    error instanceof Error
                        ? error.message
                        : 'Docker 컨테이너 정보를 불러오지 못했습니다.',
                )
            } finally {
                setIsDockerLoading(false)
            }
        },
        [],
    )

    const loadPorts = useCallback(
        async (showLoading = false) => {
            if (showLoading) {
                setIsPortLoading(true)
            }

            try {
                setPorts(await getPorts())
                setPortError(null)
            } catch (error) {
                setPortError(
                    error instanceof Error
                        ? error.message
                        : '사용 중인 포트 정보를 불러오지 못했습니다.',
                )
            } finally {
                setIsPortLoading(false)
            }
        },
        [],
    )

    useEffect(() => {
        const initialLoadId = window.setTimeout(() => {
            void loadServerStatus()
            void loadDockerContainers(true)
            void loadPorts(true)
        }, 0)

        const intervalId = window.setInterval(() => {
            void loadServerStatus(true)
            void loadDockerContainers()
            void loadPorts()
        }, MONITORING_REFRESH_INTERVAL)

        return () => {
            window.clearTimeout(initialLoadId)
            window.clearInterval(intervalId)
        }
    }, [
        loadDockerContainers,
        loadPorts,
        loadServerStatus,
    ])

    return (
        <Routes>
            <Route
                element={
                    <DashboardLayout
                        currentUser={currentUser}
                        onLogout={onLogout}
                    />
                }
            >
                <Route index element={<DashboardOverview server={serverStatus} loading={isMonitoringLoading} error={monitoringError}/>}/>

                <Route path="server" element={<ServerLayout/>}>
                <Route
                    index
                    element={
                        <div className="space-y-6">
                            <ServerMonitoringPanel
                                errorMessage={monitoringError}
                                isLoading={isMonitoringLoading}
                                isRefreshing={isMonitoringRefreshing}
                                onRefresh={() => {
                                    void loadServerStatus(true)
                                }}
                                serverStatus={serverStatus}
                            />

                            <ServiceHealthPanel/>
                            <MonitoringHistoryPanel/>
                        </div>
                    }
                />

                <Route
                    path="docker"
                    element={
                        <DockerContainerPanel
                            containers={dockerContainers}
                            errorMessage={dockerError}
                            isLoading={isDockerLoading}
                        />
                    }
                />

                <Route
                    path="ports"
                    element={
                        <PortInventoryPanel
                            errorMessage={portError}
                            isLoading={isPortLoading}
                            ports={ports}
                        />
                    }
                />

                </Route>

                <Route path="docker" element={<Navigate replace to="/server/docker"/>}/>
                <Route path="ports" element={<Navigate replace to="/server/ports"/>}/>
                <Route
                    path="nas"
                    element={
                        <div className="space-y-6">
                            <NasStoragePage/>
                            <NasMonitoringHistoryPanel/>
                            <NasIncidentPanel/>
                        </div>
                    }
                />

                <Route path="incidents" element={<IncidentOverviewPanel/>}/>
                <Route path="devices" element={<DevicesPage/>}/>
                <Route
                    path="admin"
                    element={currentUser.role === 'ADMIN' ? <AdminLayout/> : <Navigate replace to="/devices"/>}
                >
                    <Route index element={<Navigate replace to="accounts"/>}/>
                    <Route path="accounts" element={<MemberCreationForm/>}/>
                    <Route path="devices" element={<AdminDeviceManagement/>}/>
                </Route>

                <Route
                    path="*"
                    element={<Navigate replace to="/"/>}
                />
            </Route>
        </Routes>
    )
}

export default DashboardApp
