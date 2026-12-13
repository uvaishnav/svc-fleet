import { createClient } from '@supabase/supabase-js'

export type AssetKind = 'tipper' | 'excavator' | 'other'
export type MeterKind = 'odometer_km' | 'engine_hours'

export type ProfileInput = {
  display_name: string
  asset_kind: AssetKind
  make: string | null
  model: string | null
  manufacture_year: number | null
  registered_owner: string | null
  fuel_type: string | null
  chassis_number: string | null
  machine_serial: string | null
  engine_number: string | null
  engine_model: string | null
  registration_date: string | null
  vehicle_class: string | null
  body_type: string | null
  gross_vehicle_weight_kg: number | null
  road_registration: string | null
}

type VehicleProfile = ProfileInput & { vehicle_id: number }

export type Reading = {
  id: number
  vehicle_id: number
  meter_kind: MeterKind
  value: number
  reading_on: string
}

type BillingVehicle = {
  id: number
  reg_number: string
  vehicle_type: string | null
  is_active: boolean
}

export type Vehicle = BillingVehicle & {
  profile: VehicleProfile | null
  latest: Reading | null
}

export const assetLabels: Record<AssetKind, string> = {
  tipper: 'Tipper',
  excavator: 'Excavator',
  other: 'Other vehicle or equipment',
}

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
export const supabase = url && key
  ? createClient(url, key, { auth: { storageKey: 'svc-fleet-auth' } })
  : null

export type FleetClient = NonNullable<typeof supabase>

export function assetKind(vehicle: Pick<Vehicle, 'profile' | 'vehicle_type' | 'reg_number'>): AssetKind {
  if (vehicle.profile) return vehicle.profile.asset_kind
  const description = [vehicle.vehicle_type, vehicle.reg_number].filter(Boolean).join(' ')
  if (/excavat|hyundai|hyndai/i.test(description)) return 'excavator'
  return /tipper|dumper/i.test(description) ? 'tipper' : 'other'
}

export function vehicleName(vehicle: Vehicle) {
  return vehicle.profile?.display_name || vehicle.reg_number
}

export function registrationKey(value: string) {
  return value.toUpperCase().replace(/[\s-]/g, '')
}

export function isRegistration(value: string) {
  return /^[A-Z0-9]{6,18}$/.test(value) && /[A-Z]/.test(value) && /\d/.test(value)
}

export const numberInIndia = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 })

export function readingUnit(kind: MeterKind) {
  return kind === 'engine_hours' ? 'hrs' : 'km'
}

const dateFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'UTC' })
export function formatDate(value: string) {
  return dateFormat.format(new Date(value + 'T00:00:00Z'))
}

const indianCalendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
})

export function todayInIndia() {
  const parts = indianCalendar.formatToParts(new Date())
  return ['year', 'month', 'day'].map(key => parts.find(part => part.type === key)?.value).join('-')
}

export function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return 'Something went wrong. Try again.'
}

export async function loadVehicles(client: FleetClient, signal?: AbortSignal): Promise<Vehicle[]> {
  const vehiclesQuery = client.from('vehicles').select('id,reg_number,vehicle_type,is_active').order('reg_number')
  const profilesQuery = client.from('vehicle_profiles').select('*')
  const metersQuery = client.from('fleet_latest_meter_readings').select('id,vehicle_id,meter_kind,value,reading_on')

  if (signal) {
    vehiclesQuery.abortSignal(signal)
    profilesQuery.abortSignal(signal)
    metersQuery.abortSignal(signal)
  }
  const [vehicles, profiles, meters] = await Promise.all([
    vehiclesQuery.overrideTypes<BillingVehicle[], { merge: false }>(),
    profilesQuery.overrideTypes<VehicleProfile[], { merge: false }>(),
    metersQuery.overrideTypes<Reading[], { merge: false }>(),
  ])
  if (vehicles.error) throw vehicles.error
  if (profiles.error) throw profiles.error
  if (meters.error) throw meters.error

  const profileByVehicle = new Map(profiles.data.map(row => [row.vehicle_id, row]))
  const latestByVehicle = new Map(meters.data.map(row => [row.vehicle_id, row]))
  return vehicles.data.map(vehicle => ({
    ...vehicle,
    profile: profileByVehicle.get(vehicle.id) ?? null,
    latest: latestByVehicle.get(vehicle.id) ?? null,
  }))
}

export async function saveVehicle(client: FleetClient, vehicle: Vehicle | undefined, profile: ProfileInput, registration: string) {
  if (vehicle) {
    const { error } = await client.from('vehicle_profiles').upsert({ vehicle_id: vehicle.id, ...profile })
    if (error) throw error
    return vehicle.id
  }

  const { data, error } = await client.rpc('fleet_create_vehicle', {
    p_registration: registration || null,
    p_profile: profile,
  })

  if (error) throw error
  if (typeof data !== 'number' || !Number.isSafeInteger(data)) {
    throw new Error('The vehicle ID could not be confirmed. Refresh the vehicle register.')
  }
  return data
}

export async function saveReading(client: FleetClient, vehicleId: number, meterKind: MeterKind, value: number, readingOn: string) {
  const { error } = await client.from('vehicle_meter_readings').insert({
    vehicle_id: vehicleId, meter_kind: meterKind, value, reading_on: readingOn,
  })
  if (error) throw error
}

export async function loadReadings(client: FleetClient, vehicleId: number, signal: AbortSignal) {
  const { data, error } = await client.from('vehicle_meter_readings')
    .select('id,vehicle_id,meter_kind,value,reading_on')
    .eq('vehicle_id', vehicleId)
    .order('reading_on', { ascending: false })
    .order('id', { ascending: false })
    .limit(20)
    .abortSignal(signal)
    .overrideTypes<Reading[], { merge: false }>()
  if (error) throw error
  return data
}
