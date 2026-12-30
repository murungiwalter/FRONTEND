import React, { useCallback, useEffect, useState } from "react";

const DEFAULT_API_URL =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8001";

const initialReading = {
  rain_detected: false,
  sensor_value: 812,
  led_on: false,
  buzzer_on: false,
  updated_at: new Date().toISOString(),
  events: [
    {
      id: "ready",
      rain_detected: false,
      created_at: new Date().toISOString(),
    },
  ],
};

function formatTime(value) {
  if (!value) return "Waiting for first reading";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatEventTime(value) {
  if (!value) return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Time unavailable";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function validateReading(data) {
  if (!data || typeof data.rain_detected !== "boolean") {
    throw new Error("The status response must include a boolean rain_detected field.");
  }
  if (typeof data.led_on !== "boolean" || typeof data.buzzer_on !== "boolean") {
    throw new Error("The status response must include boolean led_on and buzzer_on fields.");
  }
  if (
    data.sensor_value !== null &&
    data.sensor_value !== undefined &&
    !Number.isFinite(Number(data.sensor_value))
  ) {
    throw new Error("sensor_value must be a number or null.");
  }

  const events = Array.isArray(data.events)
    ? data.events
        .filter((event) => typeof event.rain_detected === "boolean")
        .slice(0, 8)
    : [];

  return {
    rain_detected: data.rain_detected,
    sensor_value:
      data.sensor_value === null || data.sensor_value === undefined
        ? null
        : Number(data.sensor_value),
    led_on: data.led_on,
    buzzer_on: data.buzzer_on,
    updated_at: data.updated_at ?? null,
    events,
  };
}

function Icon({ name, size = 20 }) {
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  if (name === "cloud") {
    return (
      <svg {...shared}>
        <path d="M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 8.5 4.75 4.75 0 0 0 7 18Z" />
        <path d="m9 21 1-2m4 2 1-2m3 2 1-2" />
      </svg>
    );
  }
  if (name === "droplet") {
    return (
      <svg {...shared}>
        <path d="M12 3.5s6 6.2 6 11a6 6 0 0 1-12 0c0-4.8 6-11 6-11Z" />
        <path d="M9 15.5a3 3 0 0 0 3 3" />
      </svg>
    );
  }
  if (name === "bulb") {
    return (
      <svg {...shared}>
        <path d="M9 18h6m-5 3h4m-2-19a7 7 0 0 0-4 12.75c.5.35 1 1.15 1 2.25h6c0-1.1.5-1.9 1-2.25A7 7 0 0 0 12 2Z" />
      </svg>
    );
  }
  if (name === "speaker") {
    return (
      <svg {...shared}>
        <path d="M4 10v4h4l5 4V6l-5 4H4Z" />
        <path d="M17 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12" />
      </svg>
    );
  }
  if (name === "activity") {
    return (
      <svg {...shared}>
        <path d="M3 12h4l3-8 4 16 3-8h4" />
      </svg>
    );
  }
  if (name === "wifi") {
    return (
      <svg {...shared}>
        <path d="M5 9a11 11 0 0 1 14 0M8 12a6.5 6.5 0 0 1 8 0m-5 3a2 2 0 0 1 2 0m-1 4h.01" />
      </svg>
    );
  }
  return null;
}

function App() {
  const [mode, setMode] = useState("live");
  const [reading, setReading] = useState(initialReading);
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [savedApiUrl, setSavedApiUrl] = useState(DEFAULT_API_URL);
  const [error, setError] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date().toISOString());
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchStatus = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch(`${savedApiUrl.replace(/\/+$/, "")}/api/status/`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error(`Django API returned HTTP ${response.status}.`);
      }
      const data = validateReading(await response.json());
      setReading(data);
      setLastUpdated(data.updated_at);
      setIsConnected(true);
      setError("");
    } catch (fetchError) {
      setIsConnected(false);
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Could not reach the Django API.",
      );
    } finally {
      setIsRefreshing(false);
    }
  }, [savedApiUrl]);

  useEffect(() => {
    if (mode !== "live") return undefined;
    fetchStatus();
    const timer = window.setInterval(fetchStatus, 5000);
    return () => window.clearInterval(timer);
  }, [mode, fetchStatus]);

  function toggleDemoReading() {
    const nextRainState = !reading.rain_detected;
    const now = new Date().toISOString();
    const next = {
      rain_detected: nextRainState,
      sensor_value: nextRainState ? 284 : 812,
      led_on: nextRainState,
      buzzer_on: nextRainState,
      updated_at: now,
      events: [
        {
          id: `${Date.now()}`,
          rain_detected: nextRainState,
          created_at: now,
        },
        ...reading.events,
      ].slice(0, 8),
    };
    setReading(next);
    setLastUpdated(now);
  }

  function connectToApi(event) {
    event.preventDefault();
    const trimmedUrl = apiUrl.trim();
    if (!/^https?:\/\/.+/i.test(trimmedUrl)) {
      setError("Enter a complete API address starting with http:// or https://.");
      return;
    }
    setSavedApiUrl(trimmedUrl);
    setIsConnected(false);
    setMode("live");
    setError("");
  }

  const rainDetected = reading.rain_detected;
  const sensorDisplay =
    reading.sensor_value === null ? "—" : reading.sensor_value.toLocaleString();

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Rainwatch home">
          <span className="brand-mark"><Icon name="cloud" size={25} /></span>
          <span>rainwatch<span className="brand-dot">.</span></span>
        </a>

        <div className="sidebar-label">MONITOR</div>
        <a className="nav-item active" href="#overview">
          <span className="nav-icon"><Icon name="activity" /></span>
          Overview
        </a>
        <a className="nav-item" href="#device">
          <span className="nav-icon"><Icon name="wifi" /></span>
          Device
        </a>

        <div className="sidebar-bottom">
          <div className="device-mini">
            <span className={`mini-indicator ${mode === "live" && isConnected ? "online" : ""}`} />
            <div>
              <strong>Rain sensor</strong>
            <span>{mode === "demo" ? "Demo mode" : error ? "Connection issue" : isConnected ? "Connected to API" : "Connecting to API"}</span>
            </div>
          </div>
          <p className="sidebar-footnote">Arduino Uno · ESP8266</p>
        </div>
      </aside>

      <section className="main-content" id="overview">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> Rain monitor</div>
          <div className="topbar-right">
            <div className={`connection-pill ${mode === "live" && isConnected ? "connected" : ""}`}>
              <span className="connection-dot" />
              {mode === "demo" ? "Demo data" : error ? "Disconnected" : isConnected ? "Live connection" : "Connecting…"}
            </div>
            <button className="avatar" aria-label="Rain detector project">RD</button>
          </div>
        </header>

        <div className="page">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">WEATHER STATION <span className="eyebrow-line" /></p>
              <h1>Rain monitor</h1>
              <p className="subheading">A clear view of your surroundings, right now.</p>
            </div>
            <div className="mode-switch" role="group" aria-label="Data source">
              <button
                className={mode === "demo" ? "selected" : ""}
                onClick={() => { setMode("demo"); setError(""); }}
              >
                Demo
              </button>
              <button
                className={mode === "live" ? "selected" : ""}
                onClick={() => setMode("live")}
              >
                Live device
              </button>
            </div>
          </section>

          {error && mode === "live" && (
            <div className="error-banner" role="alert">
              <span className="error-mark">!</span>
              <span><strong>Device connection failed.</strong> {error}</span>
              <button onClick={fetchStatus}>Try again</button>
            </div>
          )}

          <section className={`rain-card ${rainDetected ? "rain-active" : ""}`} aria-live="polite">
            <div className="rain-card-copy">
              <div className="status-kicker">
                <span className={`status-dot ${rainDetected ? "wet" : ""}`} />
                CURRENT CONDITIONS
              </div>
              <h2>{rainDetected ? "Rain detected" : "No rain detected"}</h2>
              <p>
                {rainDetected
                  ? "The sensor is wet. Your alert outputs are active."
                  : "Everything is dry. Your sensor is standing by."}
              </p>
              <div className="updated-line">
                <span className="tiny-pulse" />
                Last reading <strong>{formatTime(lastUpdated)}</strong>
                {mode === "live" && <span className="refreshing">{isRefreshing ? "Updating…" : "· refreshes every 5 sec"}</span>}
              </div>
            </div>
            <div className="weather-illustration" aria-hidden="true">
              <div className="weather-glow" />
              <div className="weather-cloud"><Icon name="cloud" size={76} /></div>
              <span className="rain-drop drop-one" />
              <span className="rain-drop drop-two" />
              <span className="rain-drop drop-three" />
              <span className="weather-orbit orbit-one" />
              <span className="weather-orbit orbit-two" />
            </div>
          </section>

          <section className="metrics-grid" aria-label="Sensor and output readings">
            <article className="metric-card sensor-card">
              <div className="metric-top">
                <span className="metric-icon blue"><Icon name="activity" /></span>
                <span className="metric-label">SENSOR READING</span>
                <span className="metric-tag">ANALOG</span>
              </div>
              <div className="metric-value">{sensorDisplay}<span className="metric-unit">/ 1023</span></div>
              <div className="sensor-scale"><span style={{ width: `${reading.sensor_value === null ? 0 : Math.min(100, Math.max(0, (reading.sensor_value / 1023) * 100))}%` }} /></div>
              <div className="metric-caption">Raw value from the rain sensor</div>
            </article>

            <article className="metric-card">
              <div className="metric-top">
                <span className={`metric-icon ${reading.led_on ? "amber" : "muted"}`}><Icon name="bulb" /></span>
                <span className="metric-label">LED INDICATOR</span>
                <span className={`output-status ${reading.led_on ? "on" : ""}`}><i />{reading.led_on ? "ON" : "OFF"}</span>
              </div>
              <div className="output-name">Status light</div>
              <div className="metric-caption">{reading.led_on ? "Rain alert light is illuminated" : "Rain alert light is off"}</div>
            </article>

            <article className="metric-card">
              <div className="metric-top">
                <span className={`metric-icon ${reading.buzzer_on ? "red" : "muted"}`}><Icon name="speaker" /></span>
                <span className="metric-label">BUZZER</span>
                <span className={`output-status ${reading.buzzer_on ? "on" : ""}`}><i />{reading.buzzer_on ? "ON" : "OFF"}</span>
              </div>
              <div className="output-name">Audible alert</div>
              <div className="metric-caption">{reading.buzzer_on ? "Buzzer is sounding" : "No sound alert"}</div>
            </article>
          </section>

          <section className="lower-grid">
            <article className="panel activity-panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent activity</h3>
                  <p>Latest changes from your rain sensor</p>
                </div>
                <span className="live-label"><span /> {mode === "live" ? "LIVE" : "DEMO"}</span>
              </div>
              {reading.events.length > 0 ? (
                <div className="event-list">
                  {reading.events.slice(0, 5).map((event, index) => (
                    <div className="event-row" key={event.id ?? `${event.created_at}-${index}`}>
                      <span className={`event-icon ${event.rain_detected ? "event-wet" : ""}`}>
                        <Icon name={event.rain_detected ? "droplet" : "cloud"} size={17} />
                      </span>
                      <div className="event-description">
                        <strong>{event.rain_detected ? "Rain detected" : "Sensor is dry"}</strong>
                        <span>{event.rain_detected ? "Alert outputs activated" : "Monitoring continues"}</span>
                      </div>
                      <time>{formatEventTime(event.created_at)}</time>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-events">No activity recorded yet.</div>
              )}
            </article>

            <article className="panel device-panel" id="device">
              <div className="panel-heading">
                <div>
                  <h3>Device connection</h3>
                  <p>Connect this dashboard to your Django API</p>
                </div>
                <span className={`device-status-icon ${mode === "live" && isConnected ? "device-online" : ""}`}>
                  <Icon name="wifi" size={19} />
                </span>
              </div>
              <div className="device-details">
                <div><span>Controller</span><strong>Arduino Uno + ESP8266</strong></div>
                <div><span>Data source</span><strong>{mode === "demo" ? "Local demo readings" : "Django REST API"}</strong></div>
              </div>
              <form className="api-form" onSubmit={connectToApi}>
                <label htmlFor="api-url">Django server URL</label>
                <div className="api-input-row">
                  <input
                    id="api-url"
                    type="url"
                    value={apiUrl}
                    onChange={(event) => setApiUrl(event.target.value)}
                    placeholder="http://127.0.0.1:8000"
                  />
                  <button type="submit">Connect</button>
                </div>
                <p>Reads <code>/api/status/</code> every 5 seconds.</p>
              </form>
            </article>
          </section>
          <footer className="page-footer">
            <span><span className="footer-dot" /> Rainwatch system</span>
            <span>Made for your connected home</span>
          </footer>
        </div>
      </section>
    </main>
  );
}

export default App;
