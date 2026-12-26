import { useEffect, useState } from 'react'
import { checkHealth } from './health.js'

const messages = {
  checking: {
    title: 'Checking services…',
    detail: 'Waiting for a response from the API.',
    api: 'Checking',
    database: 'Checking',
  },
  healthy: {
    title: 'All systems operational',
    api: 'Online',
    database: 'Connected',
  },
  apiError: {
    title: 'API unavailable',
    detail: 'Check that Express is running, then retry.',
    api: 'Unavailable',
    database: 'Unknown',
  },
  databaseError: {
    title: 'Database unavailable',
    detail: 'Check that MongoDB is running, then retry.',
    api: 'Online',
    database: 'Disconnected',
  },
}

function ServiceRow({ icon, name, detail, status }) {
  return (
    <li>
      <span className="service-icon" aria-hidden="true">{icon}</span>
      <div>
        <h3>{name}</h3>
        <p>{detail}</p>
      </div>
      <span className="badge" data-status={status}>{status}</span>
    </li>
  )
}

export default function HealthPage() {
  const [status, setStatus] = useState('checking')
  const [checkedAt, setCheckedAt] = useState('')
  const message = messages[status]
  const checking = status === 'checking'
  const healthy = status === 'healthy'

  async function runCheck() {
    setStatus('checking')
    const result = await checkHealth()
    setCheckedAt(new Date().toLocaleTimeString('en-GB'))
    setStatus(result)
  }

  useEffect(() => {
    runCheck()
  }, [])

  return (
    <>
      <header>
        <div className="brand"><img src="/plane.svg" alt="" />PreFlight</div>
        <div className="environment">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="4" width="18" height="13" rx="2" />
            <path d="M12 17v4m-4 0h8" />
          </svg>
          Local development
        </div>
      </header>

      <main>
        <div className="toolbar">
          <h1>System health</h1>
          <button type="button" onClick={runCheck} disabled={checking}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 4v6h-6M3 20v-6h6M4.1 8a9 9 0 0 1 16.7 2M3.2 14a9 9 0 0 0 16.7 2" />
            </svg>
            {checking ? 'Checking…' : healthy ? 'Check again' : 'Retry'}
          </button>
        </div>

        <section aria-live="polite" aria-labelledby="summary">
          <div className={`summary ${status}`}>
            <svg className="indicator" viewBox="0 0 24 24" aria-hidden="true">
              {healthy ? <path d="m5 12 4.5 4.5L19 7" /> :
                checking ? <path d="M12 5v7l4 2" /> : <path d="M12 5v9m0 4v.5" />}
            </svg>
            <h2 id="summary">{message.title}</h2>
            <p>{healthy ? `Last checked at ${checkedAt}` : message.detail}</p>
          </div>

          <ul>
            <ServiceRow
              name="Express API"
              detail={<code>GET /api/health</code>}
              status={message.api}
              icon={<svg viewBox="0 0 24 24">
                <rect x="3" y="4" width="18" height="6" rx="2" />
                <rect x="3" y="14" width="18" height="6" rx="2" />
                <path d="M7 7h.1M7 17h.1" />
              </svg>}
            />
            <ServiceRow
              name="MongoDB"
              detail="Database connection"
              status={message.database}
              icon={<svg viewBox="0 0 24 24">
                <ellipse cx="12" cy="5.5" rx="8" ry="3.5" />
                <path d="M4 5.5v13a8 3.5 0 0 0 16 0v-13M4 12a8 3.5 0 0 0 16 0" />
              </svg>}
            />
          </ul>
        </section>
      </main>
    </>
  )
}
