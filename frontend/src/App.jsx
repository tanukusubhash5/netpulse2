import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDevices = async () => {
      try {
        const response = await fetch("/devices");
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const data = await response.json();
        setDevices(Array.isArray(data) ? data : []);
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load devices",
        );
      } finally {
        setLoading(false);
      }
    };

    loadDevices();
  }, []);

  const onlineCount = devices.filter(
    (device) => device.status === "online",
  ).length;
  const offlineCount = devices.filter(
    (device) => device.status === "offline",
  ).length;

  return (
    <main className="dashboard">
      <header className="page-header">
        <p className="eyebrow">NETWORK OPERATIONS</p>
        <h1>NetPulse</h1>
        <p>Live network device inventory</p>
      </header>

      {loading && (
        <p className="state-message" role="status">
          Loading devices...
        </p>
      )}
      {error && (
        <p className="state-message error" role="alert">
          {error}
        </p>
      )}

      {!loading && !error && (
        <>
          <section className="summary-grid" aria-label="Device summary">
            <article className="summary-card">
              <span>Total Devices</span>
              <strong>{devices.length}</strong>
            </article>
            <article className="summary-card online">
              <span>Online Devices</span>
              <strong>{onlineCount}</strong>
            </article>
            <article className="summary-card offline">
              <span>Offline Devices</span>
              <strong>{offlineCount}</strong>
            </article>
          </section>

          {devices.length === 0 ? (
            <p className="state-message">No devices found.</p>
          ) : (
            <section className="inventory" aria-labelledby="inventory-title">
              <h2 id="inventory-title">Device Inventory</h2>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Type</th>
                      <th>IP Address</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {devices.map((device) => (
                      <tr key={String(device.device_id)}>
                        <td>{String(device.device_id)}</td>
                        <td>{device.name}</td>
                        <td>{device.device_type}</td>
                        <td>{device.ip_address}</td>
                        <td>
                          <span
                            className={`status ${device.status}`}
                          >
                            {device.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </main>
  );
}

export default App;
