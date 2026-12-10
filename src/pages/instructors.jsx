
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './Instructors.css';

const initialForm = {
  full_name: '',
  phone: '',
  email: '',
  license_number: '',
  address: '',
  experience: '',
  joining_date: new Date().toISOString().slice(0, 10)
};

export default function Instructors() {
  const navigate = useNavigate();

  const [instructors, setInstructors] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadInstructors();
  }, []);

  async function loadInstructors() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('instructors')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setInstructors(data || []);
    } catch (err) {
      setError(err.message || 'Unable to load instructors.');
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

    const instructorData = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      license_number: form.license_number.trim() || null,
      address: form.address.trim() || null,
      experience: form.experience === ''
        ? null
        : Number(form.experience),
      joining_date: form.joining_date || null
    };

    try {
      let result;

      if (editingId) {
        result = await supabase
          .from('instructors')
          .update(instructorData)
          .eq('id', editingId);
      } else {
        result = await supabase
          .from('instructors')
          .insert([instructorData]);
      }

      if (result.error) throw result.error;

      setMessage(
        editingId
          ? 'Instructor updated successfully!'
          : 'Instructor added successfully!'
      );

      setForm({
        ...initialForm,
        joining_date: new Date().toISOString().slice(0, 10)
      });

      setEditingId(null);
      await loadInstructors();
    } catch (err) {
      setError(err.message || 'Unable to save instructor.');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(instructor) {
    setEditingId(instructor.id);

    setForm({
      full_name: instructor.full_name || '',
      phone: instructor.phone || '',
      email: instructor.email || '',
      license_number: instructor.license_number || '',
      address: instructor.address || '',
      experience: instructor.experience ?? '',
      joining_date: instructor.joining_date || ''
    });

    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({
      ...initialForm,
      joining_date: new Date().toISOString().slice(0, 10)
    });
    setMessage('');
    setError('');
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this instructor?'
    );

    if (!confirmed) return;

    setDeletingId(id);
    setMessage('');
    setError('');

    try {
      const { error } = await supabase
        .from('instructors')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setMessage('Instructor deleted successfully!');

      if (editingId === id) {
        cancelEdit();
      }

      await loadInstructors();
    } catch (err) {
      setError(err.message || 'Unable to delete instructor.');
    } finally {
      setDeletingId(null);
    }
  }

  const term = search.trim().toLowerCase();

  const filteredInstructors = instructors.filter((instructor) =>
    [
      instructor.full_name,
      instructor.phone,
      instructor.email,
      instructor.license_number
    ].some((value) => value?.toLowerCase().includes(term))
  );

  return (
    <div className="instructors-page">
      <header className="instructors-header">
        <div>
          <h1>Instructors Management</h1>
          <p>Manage your driving school instructors</p>
        </div>

        <button
          className="back-button"
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="instructors-content">
        <section className="instructor-form-card">
          <h2>
            {editingId ? 'Edit Instructor' : 'Register New Instructor'}
          </h2>

          {message && (
            <p className="success-message" role="status">{message}</p>
          )}

          {error && (
            <p className="error-message" role="alert">{error}</p>
          )}

          <form onSubmit={handleSubmit}>
            <div className="instructor-form-grid">
              <label>
                Full Name *
                <input
                  name="full_name"
                  value={form.full_name}
                  onChange={handleChange}
                  placeholder="Enter full name"
                  required
                />
              </label>

              <label>
                Phone Number *
                <input
                  name="phone"
                  type="tel"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  required
                />
              </label>

              <label>
                Email Address
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="Enter email"
                />
              </label>

              <label>
                Driving Licence Number
                <input
                  name="license_number"
                  value={form.license_number}
                  onChange={handleChange}
                  placeholder="Enter licence number"
                />
              </label>

              <label>
                Experience (Years)
                <input
                  name="experience"
                  type="number"
                  min="0"
                  max="60"
                  value={form.experience}
                  onChange={handleChange}
                  placeholder="Years of experience"
                />
              </label>

              <label>
                Joining Date
                <input
                  name="joining_date"
                  type="date"
                  value={form.joining_date}
                  onChange={handleChange}
                />
              </label>

              <label className="instructor-full-width">
                Address
                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Enter full address"
                  rows="3"
                />
              </label>
            </div>

            <div className="instructor-form-actions">
              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Instructor'
                    : 'Add Instructor'}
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

        <section className="instructor-list-card">
          <div className="instructor-list-heading">
            <div>
              <h2>Registered Instructors</h2>
              <p>Total Instructors: {instructors.length}</p>
            </div>

            <input
              className="instructor-search"
              type="search"
              placeholder="Search by name, phone, email or licence..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p>Loading instructors...</p>
          ) : filteredInstructors.length === 0 ? (
            <p className="empty-message">No instructors found.</p>
          ) : (
            <div className="instructor-table-wrapper">
              <table className="instructor-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Licence Number</th>
                    <th>Experience</th>
                    <th>Joining Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredInstructors.map((instructor) => (
                    <tr key={instructor.id}>
                      <td>{instructor.id}</td>
                      <td>{instructor.full_name}</td>
                      <td>{instructor.phone}</td>
                      <td>{instructor.email || '-'}</td>
                      <td>{instructor.license_number || '-'}</td>
                      <td>
                        {instructor.experience == null
                          ? '-'
                          : `${instructor.experience} years`}
                      </td>
                      <td>{instructor.joining_date || '-'}</td>
                      <td>
                        <div className="instructor-actions">
                          <button
                            className="edit-button"
                            onClick={() => handleEdit(instructor)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            disabled={deletingId === instructor.id}
                            onClick={() => handleDelete(instructor.id)}
                          >
                            {deletingId === instructor.id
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
