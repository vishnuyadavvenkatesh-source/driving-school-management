
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './Students.css';

const emptyForm = {
  full_name: '',
  phone: '',
  email: '',
  address: '',
  date_of_birth: '',
  licence_type: '',
  joining_date: new Date().toISOString().slice(0, 10)
};

export default function Students() {
  const navigate = useNavigate();

  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadStudents();
  }, []);

  async function loadStudents() {
    setLoading(true);
    setError('');

    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setStudents(data || []);
    } catch (err) {
      setError(err.message || 'Unable to load students.');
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

    const studentData = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim() || null,
      address: form.address.trim() || null,
      date_of_birth: form.date_of_birth || null,
      licence_type: form.licence_type || null,
      joining_date: form.joining_date || null
    };

    try {
      let result;

      if (editingId) {
        result = await supabase
          .from('students')
          .update(studentData)
          .eq('id', editingId);
      } else {
        result = await supabase
          .from('students')
          .insert([studentData]);
      }

      if (result.error) throw result.error;

      setMessage(
        editingId
          ? 'Student updated successfully!'
          : 'Student added successfully!'
      );

      setForm({
        ...emptyForm,
        joining_date: new Date().toISOString().slice(0, 10)
      });

      setEditingId(null);

      await loadStudents();
    } catch (err) {
      setError(err.message || 'Unable to save student.');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(student) {
    setEditingId(student.id);

    setForm({
      full_name: student.full_name || '',
      phone: student.phone || '',
      email: student.email || '',
      address: student.address || '',
      date_of_birth: student.date_of_birth || '',
      licence_type: student.licence_type || '',
      joining_date: student.joining_date || ''
    });

    setMessage('');
    setError('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this student?'
    );

    if (!confirmed) return;

    setDeletingId(id);
    setMessage('');
    setError('');

    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setMessage('Student deleted successfully!');

      if (editingId === id) {
        cancelEdit();
      }

      await loadStudents();
    } catch (err) {
      setError(err.message || 'Unable to delete student.');
    } finally {
      setDeletingId(null);
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      joining_date: new Date().toISOString().slice(0, 10)
    });
    setMessage('');
    setError('');
  }

  const term = search.trim().toLowerCase();

  const filteredStudents = students.filter((student) =>
    [
      student.full_name,
      student.phone,
      student.email,
      student.licence_type
    ].some((value) => value?.toLowerCase().includes(term))
  );

  return (
    <div className="students-page">

      <header className="students-header">
        <div>
          <h1>Students Management</h1>
          <p>Manage your driving school students</p>
        </div>

        <button
          className="back-button"
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="students-content">

        <section className="student-form-card">
          <h2>
            {editingId ? 'Edit Student' : 'Register New Student'}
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
            <div className="student-form-grid">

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
                Date of Birth
                <input
                  name="date_of_birth"
                  type="date"
                  value={form.date_of_birth}
                  onChange={handleChange}
                />
              </label>

              <label>
                Licence Type
                <select
                  name="licence_type"
                  value={form.licence_type}
                  onChange={handleChange}
                >
                  <option value="">Select licence type</option>
                  <option value="Two Wheeler">Two Wheeler</option>
                  <option value="LMV">LMV - Car</option>
                  <option value="LMV + Two Wheeler">
                    LMV + Two Wheeler
                  </option>
                  <option value="Transport">Transport</option>
                </select>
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

              <label className="full-width">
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

            <div className="student-form-actions">
              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Student'
                    : 'Add Student'}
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

        <section className="student-list-card">

          <div className="student-list-heading">
            <div>
              <h2>Registered Students</h2>
              <p>Total Students: {students.length}</p>
            </div>

            <input
              className="student-search"
              type="search"
              placeholder="Search by name, phone, email or licence..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <p>Loading students...</p>
          ) : filteredStudents.length === 0 ? (
            <p className="empty-message">
              No students found.
            </p>
          ) : (
            <div className="student-table-wrapper">
              <table className="student-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Phone</th>
                    <th>Email</th>
                    <th>Licence</th>
                    <th>Joining Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id}>
                      <td>{student.id}</td>
                      <td>{student.full_name}</td>
                      <td>{student.phone}</td>
                      <td>{student.email || '-'}</td>
                      <td>{student.licence_type || '-'}</td>
                      <td>{student.joining_date || '-'}</td>
                      <td>
                        <div className="student-actions">
                          <button
                            className="edit-button"
                            onClick={() => handleEdit(student)}
                          >
                            Edit
                          </button>

                          <button
                            className="delete-button"
                            disabled={deletingId === student.id}
                            onClick={() => handleDelete(student.id)}
                          >
                            {deletingId === student.id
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
