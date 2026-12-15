import {useState} from 'react'
import DeviceAccessForm from './DeviceAccessForm'
import DeviceRegistrationForm from './DeviceRegistrationForm'

export default function AdminDeviceManagement() {
    const [registrationCount, setRegistrationCount] = useState(0)

    return (
        <div className="grid gap-6">
            <DeviceRegistrationForm onRegistered={() => setRegistrationCount((count) => count + 1)}/>
            <DeviceAccessForm registrationCount={registrationCount}/>
        </div>
    )
}
