
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './payments.css';

const emptyForm = {
  student_id: '',
  amount: '',
  payment_date: '',
  payment_method: 'UPI',
  payment_status: 'Paid',
  transaction_reference: '',
};

function Payments() {
  const navigate = useNavigate();

  const [payments, setPayments] = useState([]);
  const [students, setStudents] = useState([]);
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

    const [studentResult, paymentResult] = await Promise.all([
      supabase.from('students').select('id, full_name'),
      supabase.from('payments').select('*').order('created_at', {
        ascending: false,
      }),
    ]);

    if (studentResult.error) {
      setError(studentResult.error.message);
    } else if (paymentResult.error) {
      setError(paymentResult.error.message);
    } else {
      setStudents(studentResult.data || []);
      setPayments(paymentResult.data || []);
    }

    setLoading(false);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setError('');

    if (!Number.isFinite(Number(form.amount)) || Number(form.amount) <= 0) {
      setError('Enter a valid payment amount greater than zero.');
      return;
    }

    if (!form.student_id) {
      setError('Please select a student.');
      return;
    }

    setSaving(true);

    const payload = {
      student_id: Number(form.student_id),
      amount: Number(form.amount),
      payment_date: form.payment_date,
      payment_method: form.payment_method,
      payment_status: form.payment_status,
      transaction_reference: form.transaction_reference.trim() || null,
    };

    const result = editingId
      ? await supabase
          .from('payments')
          .update(payload)
          .eq('id', editingId)
      : await supabase.from('payments').insert([payload]);

    if (result.error) {
      setError(result.error.message);
    } else {
      setMessage(
        editingId
          ? 'Payment updated successfully.'
          : 'Payment recorded successfully.'
      );

      setForm(emptyForm);
      setEditingId(null);
      await loadData();
    }

    setSaving(false);
  }

  function handleEdit(payment) {
    setEditingId(payment.id);

    setForm({
      student_id: String(payment.student_id),
      amount: String(payment.amount),
      payment_date: payment.payment_date || '',
      payment_method: payment.payment_method || 'UPI',
      payment_status: payment.payment_status || 'Paid',
      transaction_reference: payment.transaction_reference || '',
    });

    setMessage('');
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleDelete(id) {
    if (!window.confirm('Are you sure you want to delete this payment?')) {
      return;
    }

    setMessage('');
    setError('');

    const { error: deleteError } = await supabase
      .from('payments')
      .delete()
      .eq('id', id);

    if (deleteError) {
      setError(deleteError.message);
    } else {
      setMessage('Payment deleted successfully.');
      await loadData();
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage('');
    setError('');
  }

  const paidPayments = payments.filter(
    (payment) => payment.payment_status === 'Paid'
  );

  const pendingPayments = payments.filter(
    (payment) => payment.payment_status === 'Pending'
  );

  const failedPayments = payments.filter(
    (payment) => payment.payment_status === 'Failed'
  );

  const totalCollection = paidPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  );

  const pendingAmount = pendingPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  );

  const filteredPayments = payments.filter((payment) => {
    const student = students.find(
      (item) => String(item.id) === String(payment.student_id)
    );

    const searchText = [
      student?.full_name,
      payment.payment_method,
      payment.payment_status,
      payment.transaction_reference,
      payment.payment_date,
    ]
      .join(' ')
      .toLowerCase();

    return searchText.includes(search.toLowerCase());
  });

  const formatAmount = (amount) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(Number(amount || 0));

  return (
    <div className="payments-page">
      <header className="payments-header">
        <div>
          <h1>Payments Management</h1>
          <p>Manage student fees and payment transactions</p>
        </div>

        <button
          className="payment-back-button"
          onClick={() => navigate('/dashboard')}
        >
          Back to Dashboard
        </button>
      </header>

      <main className="payments-container">
        <section className="payment-stats">
          <div className="payment-stat-card">
            <h3>Total Transactions</h3>
            <strong>{payments.length}</strong>
          </div>

          <div className="payment-stat-card">
            <h3>Total Collections</h3>
            <strong>{formatAmount(totalCollection)}</strong>
          </div>

          <div className="payment-stat-card">
            <h3>Pending Amount</h3>
            <strong>{formatAmount(pendingAmount)}</strong>
          </div>

          <div className="payment-stat-card">
            <h3>Failed Payments</h3>
            <strong>{failedPayments.length}</strong>
          </div>
        </section>

        <section className="payment-form-card">
          <h2>{editingId ? 'Update Payment' : 'Record New Payment'}</h2>

          {message && <div className="payment-success">{message}</div>}
          {error && <div className="payment-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="payment-form-grid">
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
                Payment Amount (₹) *
                <input
                  type="number"
                  name="amount"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter amount"
                  value={form.amount}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Payment Date *
                <input
                  type="date"
                  name="payment_date"
                  value={form.payment_date}
                  onChange={handleChange}
                  required
                />
              </label>

              <label>
                Payment Method *
                <select
                  name="payment_method"
                  value={form.payment_method}
                  onChange={handleChange}
                  required
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </label>

              <label>
                Payment Status *
                <select
                  name="payment_status"
                  value={form.payment_status}
                  onChange={handleChange}
                  required
                >
                  <option value="Paid">Paid</option>
                  <option value="Pending">Pending</option>
                  <option value="Failed">Failed</option>
                </select>
              </label>

              <label>
                Transaction Reference
                <input
                  type="text"
                  name="transaction_reference"
                  placeholder="Enter transaction ID or reference"
                  value={form.transaction_reference}
                  onChange={handleChange}
                />
              </label>
            </div>

            <div className="payment-form-actions">
              <button type="submit" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Payment'
                    : 'Record Payment'}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="payment-cancel-button"
                  onClick={cancelEdit}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="payment-list-card">
          <div className="payment-list-heading">
            <h2>Payment History</h2>

            <input
              type="search"
              placeholder="Search student, method, reference..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          {loading ? (
            <p>Loading payments...</p>
          ) : (
            <div className="payment-table-wrapper">
              <table className="payment-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Amount</th>
                    <th>Date</th>
                    <th>Method</th>
                    <th>Status</th>
                    <th>Reference</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredPayments.map((payment) => {
                    const student = students.find(
                      (item) =>
                        String(item.id) === String(payment.student_id)
                    );

                    return (
                      <tr key={payment.id}>
                        <td>{student?.full_name || 'Unknown'}</td>
                        <td>{formatAmount(payment.amount)}</td>
                        <td>{payment.payment_date}</td>
                        <td>{payment.payment_method}</td>
                        <td>
                          <span
                            className={`payment-status ${payment.payment_status?.toLowerCase()}`}
                          >
                            {payment.payment_status}
                          </span>
                        </td>
                        <td>{payment.transaction_reference || '-'}</td>
                        <td>
                          <div className="payment-actions">
                            <button onClick={() => handleEdit(payment)}>
                              Edit
                            </button>

                            <button
                              className="payment-delete-button"
                              onClick={() => handleDelete(payment.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}

                  {filteredPayments.length === 0 && (
                    <tr>
                      <td colSpan="7" className="payment-empty">
                        No payments found.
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

export default Payments;
