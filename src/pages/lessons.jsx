
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './lessons.css';

const emptyForm = {
  student_id: '',
  instructor_id: '',
  vehicle_id: '',
  lesson_date: '',
  start_time: '',
  end_time: '',
  status: 'Scheduled',
  notes: ''
};

function Lessons() {
  const navigate = useNavigate();

  const [lessons, setLessons] = useState([]);
  const [students, setStudents] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError('');

    try {
      const results = await Promise.all([
        supabase.from('students').select('id, full_name'),
        supabase.from('instructors').select('id, full_name'),
        supabase.from('vehicles').select('id, vehicle_number, model'),
        supabase.from('lessons').select('*').order('created_at', {
          ascending: false
        })
      ]);

      const [studentResult, instructorResult, vehicleResult, lessonResult] = results;
      const failed = results.find((result) => result.error);

      if (failed) throw failed.error;

      setStudents(studentResult.data || []);
      setInstructors(instructorResult.data || []);
      setVehicles(vehicleResult.data || []);
      setLessons(lessonResult.data || []);
    } catch (err) {
      setError(err.message || 'Unable to load lesson information.');
    } finally {
      setLoading(false);
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (form.end_time <= form.start_time) {
      setError('End time must be later than start time.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...form,
        student_id: Number(form.student_id),
        instructor_id: Number(form.instructor_id),
        vehicle_id: Number(form.vehicle_id)
      };

      const result = editingId
        ? await supabase.from('lessons').update(payload).eq('id', editingId)
        : await supabase.from('lessons').insert([payload]);

      if (result.error) throw result.error;

      setMessage(
        editingId
          ? 'Lesson updated successfully.'
          : 'Lesson scheduled successfully.'
      );

      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to save lesson.');
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(lesson) {
    setEditingId(lesson.id);
    setForm({
      student_id: String(lesson.student_id),
      instructor_id: String(lesson.instructor_id),
      vehicle_id: String(lesson.vehicle_id),
      lesson_date: lesson.lesson_date || '',
      start_time: lesson.start_time?.slice(0, 5) || '',
      end_time: lesson.end_time?.slice(0, 5) || '',
      status: lesson.status || 'Scheduled',
      notes: lesson.notes || ''
    });

    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id) {
    if (!window.confirm('Are you sure you want to delete this lesson?')) {
      return;
    }

    setMessage('');
    setError('');

    try {
      const { error: deleteError } = await supabase
        .from('lessons')
        .delete()
        .eq('id', id);

      if (deleteError) throw deleteError;

      setMessage('Lesson deleted successfully.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Unable to delete lesson.');
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage('');
    setError('');
  }

  const filteredLessons = lessons.filter((lesson) => {
    const student = students.find((item) => item.id === lesson.student_id);
    const instructor = instructors.find(
      (item) => item.id === lesson.instructor_id
    );
    const vehicle = vehicles.find((item) => item.id === lesson.vehicle_id);

    const searchText = [
      student?.full_name,
      instructor?.full_name,
      vehicle?.vehicle_number,
      lesson.status,
      lesson.lesson_date
    ]
      .join(' ')
      .toLowerCase();

    return searchText.includes(search.toLowerCase());
  });

  const scheduledCount = lessons.filter(
    (lesson) => lesson.status === 'Scheduled'
  ).length;

  const completedCount = lessons.filter(
    (lesson) => lesson.status === 'Completed'
  ).length;

  const cancelledCount = lessons.filter(
    (lesson) => lesson.status === 'Cancelled'
  ).length;

  return (
    <div className="lessons-page">
      <header className="lessons-header">
        <div>
          <h1>Lessons Management</h1>
          <p>Schedule and manage driving lessons</p>
        </div>

        <button
          className="lesson-back-button"
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="lessons-container">
        <section className="lesson-stats">
          <div className="lesson-stat-card">
            <h3>Total Lessons</h3>
            <strong>{lessons.length}</strong>
          </div>

          <div className="lesson-stat-card">
            <h3>Scheduled</h3>
            <strong>{scheduledCount}</strong>
          </div>

          <div className="lesson-stat-card">
            <h3>Completed</h3>
            <strong>{completedCount}</strong>
          </div>

          <div className="lesson-stat-card">
            <h3>Cancelled</h3>
            <strong>{cancelledCount}</strong>
          </div>
        </section>

        <section className="lesson-form-card">
          <h2>{editingId ? 'Update Lesson' : 'Schedule New Lesson'}</h2>

          {message && <div className="lesson-success">{message}</div>}
          {error && <div className="lesson-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="lesson-form-grid">
              <label>
                Student *
                <select
                  name="student_id"
                  value={form.student_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Student</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>
                      {student.full_name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Instructor *
                <select
                  name="instructor_id"
                  value={form.instructor_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Instructor</option>
                  {instructors.map((instructor) => (
                    <option key={instructor.id} value={instructor.id}>
                      {instructor.full_name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Vehicle *
                <select
                  name="vehicle_id"
                  value={form.vehicle_id}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select Vehicle</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.vehicle_number} - {vehicle.model}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Lesson Date *
                <input
                  type="date"
                  name="lesson_date"
                  value={form.lesson_date}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Start Time *
                <input
                  type="time"
                  name="start_time"
                  value={form.start_time}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                End Time *
                <input
                  type="time"
                  name="end_time"
                  value={form.end_time}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Lesson Status
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </label>

              <label className="lesson-notes">
                Notes
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={handleChange}
                  placeholder="Enter lesson notes..."
                  rows="3"
                />
              </label>
            </div>

            <div className="lesson-form-actions">
              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Lesson'
                    : 'Schedule Lesson'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="lesson-cancel-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="lesson-list-card">
          <div className="lesson-list-heading">
            <h2>Scheduled Lessons</h2>

            <input
              type="search"
              placeholder="Search student, instructor, vehicle..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {loading ? (
            <p>Loading lessons...</p>
          ) : (
            <div className="lesson-table-wrapper">
              <table className="lesson-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Instructor</th>
                    <th>Vehicle</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLessons.map((lesson) => {
                    const student = students.find(
                      (item) => item.id === lesson.student_id
                    );
                    const instructor = instructors.find(
                      (item) => item.id === lesson.instructor_id
                    );
                    const vehicle = vehicles.find(
                      (item) => item.id === lesson.vehicle_id
                    );

                    return (
                      <tr key={lesson.id}>
                        <td>{student?.full_name || 'Unknown'}</td>
                        <td>{instructor?.full_name || 'Unknown'}</td>
                        <td>{vehicle?.vehicle_number || 'Unknown'}</td>
                        <td>{lesson.lesson_date}</td>
                        <td>
                          {lesson.start_time?.slice(0, 5)} -{' '}
                          {lesson.end_time?.slice(0, 5)}
                        </td>
                        <td>
                          <span className={`lesson-status ${lesson.status?.toLowerCase()}`}>
                            {lesson.status}
                          </span>
                        </td>
                        <td>
                          <div className="lesson-actions">
                            <button onClick={() => handleEdit(lesson)}>
                              Edit
                            </button>
                            <button
                              className="lesson-delete-button"
                              onClick={() => handleDelete(lesson.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredLessons.length === 0 && (
                    <tr>
                      <td colSpan="7" className="lesson-empty">
                        No lessons found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Lessons;
