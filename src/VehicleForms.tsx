import { useState, type FormEvent } from 'react'
import { ArrowLeft, Save } from 'lucide-react'
import {
  assetKind, assetLabels, errorMessage, isRegistration, registrationKey, saveReading, saveVehicle,
  todayInIndia, type AssetKind, type FleetClient, type MeterKind, type ProfileInput, type Vehicle,
} from './fleet'

function FormHeader({ title, back }: { title: string; back: string }) {
  return (
    <header className="form-heading">
      <a className="back-link" href={back}><ArrowLeft size={16} /> Back</a>
      <h2 id="form-title">{title}</h2>
    </header>
  )
}

type TextFieldProps = {
  name: keyof ProfileInput
  label: string
  value?: string | number | null
  type?: 'text' | 'date' | 'number'
  maxLength?: number
  minLength?: number
  min?: number
  max?: number
  step?: string
  required?: boolean
}

function TextField({ name, label, value, type = 'text', maxLength = 100, minLength, min, max, step, required }: TextFieldProps) {
  return (
    <label className="field">{label}
      <input name={name} type={type} defaultValue={value ?? ''} maxLength={maxLength}
        minLength={minLength} min={min} max={max} step={step} required={required} />
    </label>
  )
}

function takeText(fields: FormData, key: string): string | null {
  return String(fields.get(key) ?? '').trim() || null
}

function takeNumber(fields: FormData, key: string): number | null {
  const value = takeText(fields, key)
  return value === null ? null : Number(value)
}

export function ProfileForm({ client, vehicle, onSaved }: {
  client: FleetClient
  vehicle?: Vehicle
  onSaved: (id: number) => void
}) {
  const current = vehicle?.profile
  const [kind, setKind] = useState<AssetKind>(vehicle ? assetKind(vehicle) : 'tipper')
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const back = vehicle ? '#vehicles/' + vehicle.id : '#vehicles'
  const hasEditableRegistration = !vehicle || kind !== 'tipper'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const fields = new FormData(event.currentTarget)
    const registration = registrationKey(takeText(fields, 'road_registration') ?? '')
    const machineSerial = takeText(fields, 'machine_serial')
    if ((registration && !isRegistration(registration)) || (!vehicle && kind === 'tipper' && !registration)) {
      setError('Enter the full registration as shown on the RC.')
      return
    }
    if (!vehicle && !registration && !machineSerial) {
      setError('Enter a machine serial number for unregistered equipment.')
      return
    }
    const displayName = takeText(fields, 'display_name')
    if (!displayName) {
      setError('Enter a display name for this vehicle.')
      return
    }
    const profile: ProfileInput = {
      display_name: displayName,
      asset_kind: kind,
      make: takeText(fields, 'make'),
      model: takeText(fields, 'model'),
      manufacture_year: takeNumber(fields, 'manufacture_year'),
      registered_owner: takeText(fields, 'registered_owner'),
      fuel_type: takeText(fields, 'fuel_type'),
      chassis_number: takeText(fields, 'chassis_number'),
      machine_serial: machineSerial,
      engine_number: takeText(fields, 'engine_number'),
      engine_model: takeText(fields, 'engine_model'),
      registration_date: takeText(fields, 'registration_date'),
      vehicle_class: takeText(fields, 'vehicle_class'),
      body_type: takeText(fields, 'body_type'),
      gross_vehicle_weight_kg: takeNumber(fields, 'gross_vehicle_weight_kg'),
      road_registration: kind !== 'tipper' ? registration || null : null,
    }

    setWorking(true)
    try {
      const id = await saveVehicle(client, vehicle, profile, registration)
      onSaved(id)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setWorking(false)
    }
  }

  return (
    <section className="vehicle-form" aria-labelledby="form-title">
      <FormHeader title={vehicle ? 'Edit vehicle profile' : 'Add a vehicle'} back={back} />
      <form onSubmit={submit}>
        <fieldset disabled={working}>
          <legend>Vehicle identity</legend>
          <div className="form-grid">
            <TextField name="display_name" label="Display name" value={current?.display_name ?? vehicle?.reg_number} required />
            <label className="field">Vehicle type
              <select name="asset_kind" value={kind} onChange={event => setKind(event.target.value as AssetKind)}>
                {Object.entries(assetLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            {hasEditableRegistration
              ? <TextField name="road_registration" label="Road registration" value={current?.road_registration}
                  maxLength={24} required={!vehicle && kind === 'tipper'} />
              : <label className="field">Billing registration<input value={vehicle.reg_number} readOnly /></label>}
            <TextField name="registration_date" label="Registration date" type="date" value={current?.registration_date} />
            <TextField name="make" label="Make" value={current?.make} />
            <TextField name="model" label="Model" value={current?.model} />
            <TextField name="manufacture_year" label="Manufacture year" type="number" min={1900} max={2200}
              value={current?.manufacture_year} />
            <TextField name="registered_owner" label="Registered owner" maxLength={150} value={current?.registered_owner} />
          </div>
        </fieldset>
        <fieldset disabled={working}>
          <legend>Engine and chassis</legend>
          <div className="form-grid">
            <TextField name="chassis_number" label="Chassis number" minLength={3} maxLength={60} value={current?.chassis_number} />
            <TextField name="machine_serial" label="Machine serial" minLength={3} maxLength={60} value={current?.machine_serial} />
            <TextField name="engine_number" label="Engine number" maxLength={60} value={current?.engine_number} />
            <TextField name="engine_model" label="Engine model" value={current?.engine_model} />
            <TextField name="fuel_type" label="Fuel type" maxLength={60} value={current?.fuel_type} />
          </div>
        </fieldset>
        <fieldset disabled={working}>
          <legend>Classification</legend>
          <div className="form-grid">
            <TextField name="vehicle_class" label="Vehicle class" maxLength={80} value={current?.vehicle_class} />
            <TextField name="body_type" label="Body type" maxLength={80} value={current?.body_type} />
            <TextField name="gross_vehicle_weight_kg" label="Gross vehicle weight (kg)" type="number"
              min={0.01} max={9999999.99} step="0.01" value={current?.gross_vehicle_weight_kg} />
          </div>
        </fieldset>
        {error && <p className="message error" role="alert">{error}</p>}
        <div className="form-actions">
          <a className="button" href={back}>Cancel</a>
          <button className="button primary" disabled={working}><Save size={16} />{working ? 'Saving…' : 'Save vehicle'}</button>
        </div>
      </form>
    </section>
  )
}

export function MeterForm({ client, vehicle, onSaved }: {
  client: FleetClient
  vehicle: Vehicle
  onSaved: (id: number) => void
}) {
  const kind = assetKind(vehicle)
  const [meter, setMeter] = useState<MeterKind>(vehicle.latest?.meter_kind ?? (kind === 'excavator' ? 'engine_hours' : 'odometer_km'))
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const back = '#vehicles/' + vehicle.id
  const today = todayInIndia()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const value = takeNumber(fields, 'meter_value')
    const date = takeText(fields, 'reading_on')
    if (value === null || !Number.isFinite(value) || value < 0 || !date || date > today) {
      setError('Enter a valid reading and a date on or before today.')
      return
    }

    setWorking(true)
    setError('')
    try {
      await saveReading(client, vehicle.id, meter, value, date)
      onSaved(vehicle.id)
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setWorking(false)
    }
  }

  return (
    <section className="vehicle-form" aria-labelledby="form-title">
      <FormHeader title="Add a meter reading" back={back} />
      <form onSubmit={submit}>
        <fieldset disabled={working}>
          <legend>Reading details</legend>
          <div className="form-grid">
            <label className="field">Meter
              <select value={meter} onChange={event => setMeter(event.target.value as MeterKind)}>
                <option value="odometer_km">Odometer (km)</option>
                <option value="engine_hours">Engine hours</option>
              </select>
            </label>
            <label className="field">Reading
              <input name="meter_value" type="number" inputMode="decimal" min="0" max="9999999999.99" step="0.01" required />
            </label>
            <label className="field">Reading date
              <input name="reading_on" type="date" defaultValue={today} max={today} required />
            </label>
          </div>
        </fieldset>
        {error && <p className="message error" role="alert">{error}</p>}
        <div className="form-actions">
          <a className="button" href={back}>Cancel</a>
          <button className="button primary" disabled={working}><Save size={16} />{working ? 'Saving…' : 'Save reading'}</button>
        </div>
      </form>
    </section>
  )
}
