import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { ArrowRight, Eye, EyeOff, LogOut } from 'lucide-react'
import { errorMessage, supabase, type FleetClient } from './fleet'
import { Vehicles } from './Vehicles'

import { Brand } from './Brand'

function AccountLayout({ children }: { children: ReactNode }) {
  return (
    <main className="account-shell">
      <section className="account-content">
        <Brand />
        {children}
      </section>
      <div className="account-panel" aria-hidden="true">
        <img src="/icons/fleet-maskable.png" alt="" />
      </div>
    </main>
  )
}

function SignIn({ client }: { client: FleetClient }) {
  const [showPassword, setShowPassword] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setWorking(true)
    setError('')
    try {
      const response = await client.auth.signInWithPassword({
        email: String(fields.get('email')).trim(),
        password: String(fields.get('password')),
      })
      if (response.error) throw response.error
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setWorking(false)
    }
  }

  return (
    <AccountLayout>
      <h1>Sign in to Fleet</h1>
      <p className="muted">Use your existing SVC account.</p>
      <form className="sign-in" onSubmit={submit}>
        <label className="field">Email
          <input name="email" type="email" autoComplete="username" autoCapitalize="none" required />
        </label>
        <label className="field" htmlFor="password">Password</label>
        <div className="password-control">
          <input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required />
          <button type="button" className="icon-button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {error && <p className="message error" role="alert">{error}</p>}
        <button className="button primary sign-in-button" disabled={working}>
          {working ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} />
        </button>
      </form>
    </AccountLayout>
  )
}

function OperatorGate({ client }: { client: FleetClient }) {
  const [access, setAccess] = useState<boolean | undefined>(undefined)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [signingOut, setSigningOut] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setAccess(undefined)
    setError('')
    void (async () => {
      try {
        const { data, error: rpcError } = await client.rpc('fleet_can_access').abortSignal(controller.signal)
        if (rpcError) throw rpcError
        if (!controller.signal.aborted) setAccess(data === true)
      } catch (error) {
        if (!controller.signal.aborted) setError(errorMessage(error))
      }
    })()
    return () => controller.abort()
  }, [client, attempt])

  async function signOut() {
    setSigningOut(true)
    setError('')
    try {
      const { error } = await client.auth.signOut({ scope: 'local' })
      if (error) throw error
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setSigningOut(false)
    }
  }

  if (access) return <Vehicles client={client} onSignOut={signOut} signingOut={signingOut} accountError={error} />

  return (
    <AccountLayout>
      <h1>{error ? 'Fleet is unavailable' : access === false ? 'Fleet access required' : 'Opening Fleet'}</h1>
      {error && <p className="message error" role="alert">{error}</p>}
      {!error && access === undefined && <p className="muted" role="status">Checking access…</p>}
      {access === false && <p className="muted">Sign in with the SVC account approved for Fleet.</p>}
      <div className="button-row">
        {error && <button className="button primary" onClick={() => setAttempt(attempt + 1)}>Try again</button>}
        <button className="button" onClick={signOut} disabled={signingOut}><LogOut size={16} /> Sign out</button>
      </div>
    </AccountLayout>
  )
}

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSession(session))
    return () => data.subscription.unsubscribe()
  }, [])

  if (!supabase) return <AccountLayout><h1>Connect to Supabase</h1><p className="muted">Set the Supabase URL and publishable key using the environment setup in the project README.</p></AccountLayout>
  if (session === undefined) return <AccountLayout><h1>Opening Fleet</h1><p className="muted" role="status">Restoring your session…</p></AccountLayout>
  if (!session) return <SignIn client={supabase} />
  return <OperatorGate key={session.user.id} client={supabase} />
}
