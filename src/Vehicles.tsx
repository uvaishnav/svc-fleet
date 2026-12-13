import { useEffect, useId, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronRight, Construction, Copy, Gauge, LogOut, Pencil, Plus, Search, Truck } from 'lucide-react'
import { Brand } from './Brand'
import { MeterForm, ProfileForm } from './VehicleForms'
import {
  assetKind, assetLabels, errorMessage, formatDate, loadReadings, loadVehicles,
  numberInIndia, readingUnit, registrationKey, vehicleName, type FleetClient, type Reading, type Vehicle,
} from './fleet'

const vehicleLink = (id: number) => '#vehicles/' + id

function useRoute() {
  const [hash, setHash] = useState(window.location.hash)

  useEffect(() => {
    function update() {
      setHash(window.location.hash)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  return hash.replace(/^#/, '').split('/')
}

function VehicleIcon({ vehicle, size = 20 }: { vehicle: Vehicle; size?: number }) {
  const Icon = assetKind(vehicle) === 'excavator' ? Construction : Truck
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}

function VehicleList({ vehicles, selected, showArchived, setShowArchived }: {
  vehicles: Vehicle[]
  selected: number | undefined
  showArchived: boolean
  setShowArchived: (value: boolean) => void
}) {
  const [query, setQuery] = useState('')
  const searchId = useId()
  const normalized = query.trim().toLowerCase()
  const visible = vehicles.filter(vehicle => {
    if (vehicle.is_active === showArchived) return false
    if (!normalized) return true
    const values = [vehicleName(vehicle), vehicle.reg_number, vehicle.profile?.make, vehicle.profile?.model,
      vehicle.profile?.road_registration, vehicle.profile?.machine_serial, assetLabels[assetKind(vehicle)]]
    const normalizedPlate = registrationKey(normalized)
    return values.some(value => value?.toLowerCase().includes(normalized))
      || (normalizedPlate !== '' && registrationKey(vehicle.reg_number).includes(normalizedPlate))
  })
  const activeCount = vehicles.filter(vehicle => vehicle.is_active).length

  return (
    <section className="register" aria-labelledby="register-title">
      <div className="register-heading">
        <h2 id="register-title">Vehicle register</h2>
        <span className="register-count">{visible.length}</span>
      </div>
      <div className="register-tools">
        <label className="sr-only" htmlFor={searchId}>Search vehicles</label>
        <div className="search-box">
          <Search size={18} aria-hidden="true" />
          <input id={searchId} type="search" placeholder="Find a vehicle" value={query} onChange={event => setQuery(event.target.value)} />
        </div>
        <div className="segmented" aria-label="Vehicle status filter" role="group">
          <button type="button" aria-pressed={!showArchived} onClick={() => setShowArchived(false)}>Active <span>{activeCount}</span></button>
          <button type="button" aria-pressed={showArchived} onClick={() => setShowArchived(true)}>Archived <span>{vehicles.length - activeCount}</span></button>
        </div>
      </div>
      {visible.length ? (
        <ul className="vehicle-list">
          {visible.map(vehicle => {
            const name = vehicleName(vehicle)
            const subtitle = [vehicle.profile?.make, vehicle.profile?.model].filter(Boolean).join(' ')
              || assetLabels[assetKind(vehicle)]
            return (
              <li key={vehicle.id}>
                <a href={vehicleLink(vehicle.id)} className="vehicle-row" aria-current={selected === vehicle.id ? 'page' : undefined}>
                  <span className="asset-icon"><VehicleIcon vehicle={vehicle} /></span>
                  <span className="row-copy"><strong>{name}</strong><small>{subtitle}</small></span>
                  <ChevronRight size={18} aria-hidden="true" />
                </a>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="list-empty">
          <strong>{normalized ? 'No matching vehicles' : showArchived ? 'No archived vehicles' : 'No active vehicles'}</strong>
          {normalized && <button className="text-button" onClick={() => setQuery('')}>Clear search</button>}
        </div>
      )}
    </section>
  )
}

type KeyValue = {
  label: string
  value: string | number | null | undefined
  copy?: boolean
}

function Details({ fields }: { fields: KeyValue[] }) {
  const [notice, setNotice] = useState('')
  const populated = fields.filter(({ value }) => value !== null && value !== undefined && value !== '')
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setNotice('Copied')
    } catch {
      setNotice('Select the value to copy it.')
    }
  }

  if (!populated.length) return <p className="muted profile-empty">No details recorded yet.</p>

  return (
    <>
      <dl className="detail-fields">
        {populated.map(({ label, value, copy: allowCopy }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <span>{value}</span>
              {allowCopy && value && (
                <button type="button" className="icon-button copy-button" aria-label={'Copy ' + label.toLowerCase()} onClick={() => void copy(String(value))}>
                  <Copy size={15} aria-hidden="true" />
                </button>
              )}
            </dd>
          </div>
        ))}
      </dl>
      {notice && <p className="copy-notice" role="status">{notice}</p>}
    </>
  )
}

function History({ client, vehicleId }: { client: FleetClient; vehicleId: number }) {
  const [readings, setReadings] = useState<Reading[] | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    loadReadings(client, vehicleId, controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setReadings(data)
      })
      .catch(error => {
        if (!controller.signal.aborted) setError(errorMessage(error))
      })
    return () => controller.abort()
  }, [client, vehicleId, attempt])

  return (
    <details className="reading-history">
      <summary>Meter history</summary>
      {error ? (
        <div className="inline-error"><p role="alert">{error}</p><button className="text-button" onClick={() => { setError(''); setAttempt(attempt + 1) }}>Retry</button></div>
      ) : readings === null ? <p className="muted" role="status">Loading readings…</p> : readings.length ? (
        <ul>
          {readings.map(reading => (
            <li key={reading.id}>
              <time dateTime={reading.reading_on}>{formatDate(reading.reading_on)}</time>
              <strong>{numberInIndia.format(reading.value)} {readingUnit(reading.meter_kind)}</strong>
            </li>
          ))}
        </ul>
      ) : <p className="muted">No readings recorded.</p>}
    </details>
  )
}

function VehicleDetail({ client, vehicle }: { client: FleetClient; vehicle: Vehicle }) {
  const profile = vehicle.profile
  const kind = assetKind(vehicle)
  const name = vehicleName(vehicle)
  const indianPlate = /^(?:[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}|\d{2}BH\d{4}[A-Z]{1,2})$/
  const billingRegistration = indianPlate.test(registrationKey(vehicle.reg_number)) ? vehicle.reg_number : null
  const registration = kind === 'tipper' ? vehicle.reg_number : profile?.road_registration ?? billingRegistration
  const model = [profile?.make, profile?.model].filter(Boolean).join(' ')
  const link = vehicleLink(vehicle.id)
  const latest = vehicle.latest

  return (
    <article className="vehicle-detail" aria-labelledby="vehicle-title">
      <a className="back-link mobile-back" href="#vehicles"><ArrowLeft size={16} /> Vehicle register</a>
      <header className="vehicle-detail-heading">
        <div className="detail-identity">
          <span className="asset-icon large"><VehicleIcon vehicle={vehicle} size={26} /></span>
          <div>
            <p className="vehicle-type">{assetLabels[kind]}{!vehicle.is_active ? ' · Archived' : ''}</p>
            <h2 id="vehicle-title">{name}</h2>
            {model && <p className="muted model-name">{model}</p>}
          </div>
        </div>
        <a className="button" href={link + '/edit'}><Pencil size={16} /> Edit profile</a>
      </header>
      <section className="meter-banner" aria-label="Latest meter reading">
        <Gauge size={22} strokeWidth={1.75} aria-hidden="true" />
        <div>
          <p>{latest?.meter_kind === 'engine_hours' || (!latest && kind === 'excavator') ? 'Engine hours' : 'Odometer'}</p>
          <strong>{latest ? numberInIndia.format(latest.value) + ' ' + readingUnit(latest.meter_kind) : 'No reading yet'}</strong>
          {latest && <small>{formatDate(latest.reading_on)}</small>}
        </div>
        {vehicle.is_active && <a className="button" href={link + '/meter'}><Plus size={16} /> Add reading</a>}
      </section>
      <section className="profile-block">
        <h3>Vehicle details</h3>
        <Details fields={[
          { label: 'Road registration', value: registration, copy: true },
          { label: 'Registration date', value: profile?.registration_date && formatDate(profile.registration_date) },
          { label: 'Registered owner', value: profile?.registered_owner },
          { label: 'Manufacture year', value: profile?.manufacture_year },
          { label: 'Vehicle class', value: profile?.vehicle_class },
          { label: 'Body type', value: profile?.body_type },
          { label: 'Gross vehicle weight', value: profile?.gross_vehicle_weight_kg && numberInIndia.format(profile.gross_vehicle_weight_kg) + ' kg' },
        ]} />
      </section>
      <section className="profile-block">
        <h3>Engine and chassis</h3>
        <Details fields={[
          { label: 'Chassis number', value: profile?.chassis_number, copy: true },
          { label: 'Machine serial', value: profile?.machine_serial, copy: true },
          { label: 'Engine number', value: profile?.engine_number, copy: true },
          { label: 'Engine model', value: profile?.engine_model },
          { label: 'Fuel type', value: profile?.fuel_type },
        ]} />
      </section>
      <History client={client} vehicleId={vehicle.id} key={vehicle.id + '-' + (latest?.id ?? 0)} />
    </article>
  )
}

export function Vehicles({ client, onSignOut, signingOut, accountError }: {
  client: FleetClient
  onSignOut: () => void
  signingOut: boolean
  accountError: string
}) {
  const [, id, action] = useRoute()
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null)
  const [showArchived, setShowArchived] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState<{ vehicleId: number; message: string } | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    loadVehicles(client, controller.signal)
      .then(data => { if (!controller.signal.aborted) setVehicles(data) })
      .catch(error => { if (!controller.signal.aborted) setError(errorMessage(error)) })
    return () => controller.abort()
  }, [client, attempt])

  const selected = id && id !== 'new'
    ? vehicles?.find(vehicle => String(vehicle.id) === id)
    : vehicles?.find(vehicle => vehicle.is_active !== showArchived)
  const saved = (vehicleId: number) => {
    setError('')
    setNotice({ vehicleId, message: action === 'meter' ? 'Meter reading saved.' : 'Vehicle profile saved.' })
    setAttempt(attempt + 1)
    window.location.hash = vehicleLink(vehicleId)
  }

  const newVehicle = id === 'new'
  const currentVehicle = !newVehicle && selected
  const editing = action === 'edit'
  const addingReading = action === 'meter'
  const activeDetails = Boolean(id)
  const showForm = newVehicle || (currentVehicle && (editing || addingReading))

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand-link" href="#vehicles" aria-label="SVC Fleet vehicle register"><Brand /></a>
          <button className="button sign-out" onClick={onSignOut} disabled={signingOut}><LogOut size={17} /> Sign out</button>
        </div>
      </header>
      <main className="fleet-page">
        <div className="page-heading">
          <h1>Vehicles</h1>
          <a className="button primary" href="#vehicles/new"><Plus size={19} /> Add vehicle</a>
        </div>
        {accountError && <p className="message error" role="alert">{accountError}</p>}
        {notice && id === String(notice.vehicleId) && !action && <p className="message success" role="status">{notice.message}</p>}
        {error && <div className="message error retry"><p role="alert">{error}</p><button className="button" onClick={() => { setError(''); setAttempt(attempt + 1) }}>Retry</button></div>}
        {vehicles === null && !error ? <p className="empty-state muted" role="status">Loading vehicles…</p> : vehicles && (
          <div className={'fleet-grid ' + (activeDetails ? 'show-details' : '')}>
            <VehicleList vehicles={vehicles} showArchived={showArchived} setShowArchived={value => {
              setShowArchived(value)
              if (id) window.location.hash = '#vehicles'
            }} selected={currentVehicle ? currentVehicle.id : undefined} />
            <div className="detail-panel" aria-label={showForm ? 'Vehicle form' : 'Vehicle profile'}>
              {newVehicle ? <ProfileForm key="new" client={client} onSaved={saved} />
                : currentVehicle && editing ? <ProfileForm key={currentVehicle.id} client={client} vehicle={currentVehicle} onSaved={saved} />
                : currentVehicle && addingReading && currentVehicle.is_active ? <MeterForm key={currentVehicle.id} client={client} vehicle={currentVehicle} onSaved={saved} />
                : currentVehicle ? <VehicleDetail key={currentVehicle.id} vehicle={currentVehicle} client={client} />
                : (
                  <div className="empty-state">
                    <Truck size={27} strokeWidth={1.5} aria-hidden="true" />
                    <h2>{id ? 'Vehicle unavailable' : 'Choose a vehicle'}</h2>
                    {id && <a className="back-link" href="#vehicles">Back to vehicle register <ArrowUpRight size={15} /></a>}
                  </div>
                )}
            </div>
          </div>
        )}
      </main>
    </>
  )
}
