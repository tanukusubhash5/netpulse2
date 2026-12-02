import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [devices, setDevices] = useState([]);
  const [filteredDevices, setFilteredDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterLoading, setFilterLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [form, setForm] = useState({
    name: "",
    device_type: "router",
    ip_address: "",
    status: "offline",
  });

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

  useEffect(() => {
    const loadFilteredDevices = async () => {
      setFilterLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (typeFilter) params.set("device_type", typeFilter);

      try {
        const response = await fetch(
          `/devices${params.size ? `?${params.toString()}` : ""}`,
        );
        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }
        const data = await response.json();
        setFilteredDevices(Array.isArray(data) ? data : []);
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load devices",
        );
      } finally {
        setFilterLoading(false);
      }
    };

    loadFilteredDevices();
  }, [search, statusFilter, typeFilter]);

  const onlineCount = devices.filter(
    (device) => device.status === "online",
  ).length;
  const offlineCount = devices.filter(
    (device) => device.status === "offline",
  ).length;

  const refreshInventory = async () => {
    const response = await fetch("/devices");
    if (!response.ok) {
      throw new Error("The device was saved, but inventory could not refresh");
    }
    const data = await response.json();
    const fullData = Array.isArray(data) ? data : [];
    setDevices(fullData);
    setFilteredDevices(fullData);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setSuccessMessage("");

    if (!form.name.trim() || !form.ip_address.trim()) {
      setFormError("Device name and IP address are required.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name.trim(),
          device_type: form.device_type,
          ip_address: form.ip_address.trim(),
          status: form.status,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          Array.isArray(data.detail)
            ? data.detail.map((item) => item.msg).join(", ")
            : data.detail || `Registration failed (${response.status})`,
        );
      }

      setSuccessMessage(`${data.name} registered successfully.`);
      setForm({
        name: "",
        device_type: "router",
        ip_address: "",
        status: "offline",
      });
      setSearch("");
      setStatusFilter("");
      setTypeFilter("");
      setShowForm(false);
      await refreshInventory();
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : "Could not register the device.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setTypeFilter("");
  };

  return (
    <main className="dashboard">
      <header className="page-header">
        <div>
          <p className="eyebrow">NETWORK OPERATIONS</p>
          <h1>NetPulse</h1>
          <p>Live network device inventory</p>
        </div>
        <button
          className="primary-button"
          type="button"
          onClick={() => {
            setFormError("");
            setShowForm(true);
          }}
        >
          Add Device
        </button>
      </header>

      {successMessage && (
        <p className="success-message" role="status">
          {successMessage}
        </p>
      )}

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

          <section className="inventory" aria-labelledby="inventory-title">
            <div className="inventory-heading">
              <h2 id="inventory-title">Device Inventory</h2>
              <button
                className="clear-button"
                type="button"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            </div>
            <div className="filters" aria-label="Device filters">
              <label>
                Search
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Name or IP address"
                />
              </label>
              <label>
                Status
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                >
                  <option value="">All</option>
                  <option value="online">Online</option>
                  <option value="offline">Offline</option>
                </select>
              </label>
              <label>
                Device Type
                <select
                  value={typeFilter}
                  onChange={(event) => setTypeFilter(event.target.value)}
                >
                  <option value="">All</option>
                  <option value="router">Router</option>
                  <option value="switch">Switch</option>
                  <option value="server">Server</option>
                </select>
              </label>
            </div>

            {filterLoading ? (
              <p className="state-message" role="status">
                Loading devices...
              </p>
            ) : filteredDevices.length === 0 ? (
              <p className="state-message">
                No devices match the selected filters.
              </p>
            ) : (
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
                    {filteredDevices.map((device) => (
                      <tr key={String(device.device_id)}>
                        <td>{String(device.device_id)}</td>
                        <td>{device.name}</td>
                        <td>{device.device_type}</td>
                        <td>{device.ip_address}</td>
                        <td>
                          <span className={`status ${device.status}`}>
                            {device.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {showForm && (
        <div className="modal-backdrop" role="presentation">
          <section
            className="device-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-device-title"
          >
            <div className="modal-heading">
              <h2 id="add-device-title">Add Device</h2>
              <button
                className="icon-button"
                type="button"
                aria-label="Close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <label>
                Device Name
                <input
                  required
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                />
              </label>
              <label>
                Device Type
                <select
                  value={form.device_type}
                  onChange={(event) =>
                    setForm({ ...form, device_type: event.target.value })
                  }
                >
                  <option value="router">Router</option>
                  <option value="switch">Switch</option>
                  <option value="server">Server</option>
                </select>
              </label>
              <label>
                IP Address
                <input
                  required
                  value={form.ip_address}
                  placeholder="192.168.1.10"
                  onChange={(event) =>
                    setForm({ ...form, ip_address: event.target.value })
                  }
                />
              </label>
              <label>
                Status
                <select
                  value={form.status}
                  onChange={(event) =>
                    setForm({ ...form, status: event.target.value })
                  }
                >
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                </select>
              </label>
              {formError && (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              )}
              <div className="modal-actions">
                <button
                  className="clear-button"
                  type="button"
                  onClick={() => setShowForm(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  className="primary-button"
                  type="submit"
                  disabled={submitting}
                >
                  {submitting ? "Adding..." : "Add Device"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default App;
