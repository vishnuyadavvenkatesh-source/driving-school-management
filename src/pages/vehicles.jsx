
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './Vehicles.css';

const initialForm = {
  vehicle_number: '',
  vehicle_type: '',
  model: '',
  status: 'Available',
  registration_date: '',
  insurance_expiry: '',
  fitness_expiry: ''
};

export default function Vehicles() {
  const navigate = useNavigate();

  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadVehicles();
  }, []);

  async function loadVehicles() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('vehicles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setVehicles(data || []);
    } catch (err) {
      setError(err.message || 'Unable to load vehicles.');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  async function handleSubmit(e) {
    e.preventDefault();

    setSaving(true);
    setMessage('');
    setError('');

    const vehicleData = {
      vehicle_number: form.vehicle_number.trim().toUpperCase(),
      vehicle_type: form.vehicle_type,
      model: form.model.trim(),
      status: form.status,
      registration_date: form.registration_date || null,
      insurance_expiry: form.insurance_expiry || null,
      fitness_expiry: form.fitness_expiry || null
    };

    try {
      let result;

      if (editingId) {
        result = await supabase
          .from('vehicles')
          .update(vehicleData)
          .eq('id', editingId);
      } else {
        result = await supabase
          .from('vehicles')
          .insert([vehicleData]);
      }

      if (result.error) throw result.error;

      setMessage(
        editingId
          ? 'Vehicle updated successfully!'
          : 'Vehicle registered successfully!'
      );

      setForm(initialForm);
      setEditingId(null);

      await loadVehicles();
    } catch (err) {
      setError(err.message || 'Unable to save vehicle.');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(vehicle) {
    setEditingId(vehicle.id);

    setForm({
      vehicle_number: vehicle.vehicle_number || '',
      vehicle_type: vehicle.vehicle_type || '',
      model: vehicle.model || '',
      status: vehicle.status || 'Available',
      registration_date: vehicle.registration_date || '',
      insurance_expiry: vehicle.insurance_expiry || '',
      fitness_expiry: vehicle.fitness_expiry || ''
    });

    setMessage('');
    setError('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(initialForm);
    setMessage('');
    setError('');
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this vehicle?'
    );

    if (!confirmed) return;

    setDeletingId(id);
    setMessage('');
    setError('');

    try {
      const { error } = await supabase
        .from('vehicles')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setMessage('Vehicle deleted successfully!');

      if (editingId === id) {
        cancelEdit();
      }

      await loadVehicles();
    } catch (err) {
      setError(err.message || 'Unable to delete vehicle.');
    } finally {
      setDeletingId(null);
    }
  }

  const term = search.trim().toLowerCase();

  const filteredVehicles = vehicles.filter((vehicle) =>
    [
      vehicle.vehicle_number,
      vehicle.vehicle_type,
      vehicle.model,
      vehicle.status
    ].some((value) => value?.toLowerCase().includes(term))
  );

  function formatDate(date) {
    if (!date) return '-';

    return new Date(`${date}T00:00:00`).toLocaleDateString('en-IN');
  }

  function expiryStatus(date) {
    if (!date) return 'Not set';

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const expiry = new Date(`${date}T00:00:00`);
    const difference = Math.ceil(
      (expiry - today) / (1000 * 60 * 60 * 24)
    );

    if (difference < 0) return 'Expired';
    if (difference <= 30) return 'Expiring soon';

    return 'Valid';
  }

  return (
    <div className="vehicles-page">

      <header className="vehicles-header">
        <div>
          <h1>Vehicles Management</h1>
          <p>Manage your driving school vehicles</p>
        </div>

        <button
          className="back-button"
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="vehicles-content">

        <section className="vehicle-stats">
          <div className="vehicle-stat-card">
            <h3>Total Vehicles</h3>
            <p>{vehicles.length}</p>
          </div>

          <div className="vehicle-stat-card">
            <h3>Available</h3>
            <p>
              {vehicles.filter(v => v.status === 'Available').length}
            </p>
          </div>

          <div className="vehicle-stat-card">
            <h3>In Use</h3>
            <p>
              {vehicles.filter(v => v.status === 'In Use').length}
            </p>
          </div>

          <div className="vehicle-stat-card">
            <h3>Maintenance</h3>
            <p>
              {vehicles.filter(v => v.status === 'Maintenance').length}
            </p>
          </div>
        </section>

        <section className="vehicle-form-card">
          <h2>
            {editingId ? 'Edit Vehicle' : 'Register New Vehicle'}
          </h2>

          {message && (
            <p className="success-message" role="status">
              {message}
            </p>
          )}

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <div className="vehicle-form-grid">

              <label>
                Vehicle Registration Number *
                <input
                  name="vehicle_number"
                  value={form.vehicle_number}
                  onChange={handleChange}
                  placeholder="Example: KA01AB1234"
                  required
                />
              </label>

              <label>
                Vehicle Type *
                <select
                  name="vehicle_type"
                  value={form.vehicle_type}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select vehicle type</option>
                  <option value="Two Wheeler">Two Wheeler</option>
                  <option value="Car">Car</option>
                  <option value="Heavy Vehicle">Heavy Vehicle</option>
                </select>
              </label>

              <label>
                Vehicle Model *
                <input
                  name="model"
                  value={form.model}
                  onChange={handleChange}
                  placeholder="Example: Maruti Swift"
                  required
                />
              </label>

              <label>
                Vehicle Status
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Available">Available</option>
                  <option value="In Use">In Use</option>
                  <option value="Maintenance">Maintenance</option>
                </select>
              </label>

              <label>
                Registration Date
                <input
                  name="registration_date"
                  type="date"
                  value={form.registration_date}
                  onChange={handleChange}
                />
              </label>

              <label>
                Insurance Expiry Date
                <input
                  name="insurance_expiry"
                  type="date"
                  value={form.insurance_expiry}
                  onChange={handleChange}
                />
              </label>

              <label className="vehicle-full-width">
                Fitness Certificate Expiry
                <input
                  name="fitness_expiry"
                  type="date"
                  value={form.fitness_expiry}
                  onChange={handleChange}
                />
              </label>

            </div>

            <div className="vehicle-form-actions">
              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Vehicle'
                    : 'Register Vehicle'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="cancel-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="vehicle-list-card">

          <div className="vehicle-list-heading">
            <div>
              <h2>Registered Vehicles</h2>
              <p>Total Vehicles: {vehicles.length}</p>
            </div>

            <input
              className="vehicle-search"
              type="search"
              placeholder="Search vehicle number, type, model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p>Loading vehicles...</p>
          ) : filteredVehicles.length === 0 ? (
            <p className="empty-message">No vehicles found.</p>
          ) : (
            <div className="vehicle-table-wrapper">
              <table className="vehicle-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Vehicle Number</th>
                    <th>Type</th>
                    <th>Model</th>
                    <th>Status</th>
                    <th>Insurance Expiry</th>
                    <th>Insurance Status</th>
                    <th>Fitness Expiry</th>
                    <th>Fitness Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredVehicles.map((vehicle) => (
                    <tr key={vehicle.id}>
                      <td>{vehicle.id}</td>
                      <td>{vehicle.vehicle_number}</td>
                      <td>{vehicle.vehicle_type}</td>
                      <td>{vehicle.model}</td>
                      <td>
                        <span className={`vehicle-status ${vehicle.status?.toLowerCase().replace(' ', '-')}`}>
                          {vehicle.status}
                        </span>
                      </td>
                      <td>{formatDate(vehicle.insurance_expiry)}</td>
                      <td>{expiryStatus(vehicle.insurance_expiry)}</td>
                      <td>{formatDate(vehicle.fitness_expiry)}</td>
                      <td>{expiryStatus(vehicle.fitness_expiry)}</td>
                      <td>
                        <div className="vehicle-actions">
                          <button
                            className="edit-button"
                            onClick={() => handleEdit(vehicle)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            disabled={deletingId === vehicle.id}
                            onClick={() => handleDelete(vehicle.id)}
                          >
                            {deletingId === vehicle.id
                              ? 'Deleting...'
                              : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

        </section>

      </main>
    </div>
  );
}
