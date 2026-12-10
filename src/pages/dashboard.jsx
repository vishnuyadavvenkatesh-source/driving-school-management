
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './dashboard.css';

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatMoney = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const formatDate = (value) => {
  if (!value) return '-';

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN');
};

function getExpiryStatus(value) {
  if (!value) return 'Not set';

  const expiry = new Date(`${value}T00:00:00`);
  const current = new Date(`${getToday()}T00:00:00`);
  const days = Math.ceil(
    (expiry.getTime() - current.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (days < 0) return 'Expired';
  if (days <= 30) return 'Expiring soon';

  return 'Valid';
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    students: 0,
    instructors: 0,
    vehicles: 0,
    lessons: 0,
    payments: 0,
  });

  const [financials, setFinancials] = useState({
    collections: 0,
    pending: 0,
    failed: 0,
  });

  const [recentPayments, setRecentPayments] = useState([]);
  const [upcomingLessons, setUpcomingLessons] = useState([]);
  const [vehicleAlerts, setVehicleAlerts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const modules = [
    ['👨‍🎓', 'Students', 'Manage student records', '/students'],
    ['👨‍🏫', 'Instructors', 'Manage instructors', '/instructors'],
    ['🚗', 'Vehicles', 'Manage school vehicles', '/vehicles'],
    ['📅', 'Lessons', 'Manage lesson schedules', '/lessons'],
    ['💳', 'Payments', 'Track student payments', '/payments'],
  ];

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');

      try {
        const currentDate = getToday();

        const [
          studentsResult,
          instructorsResult,
          vehiclesResult,
          lessonsResult,
          paymentsResult,
          recentResult,
          upcomingResult,
          vehicleResult,
        ] = await Promise.all([
          supabase
            .from('students')
            .select('*', { count: 'exact', head: true }),

          supabase
            .from('instructors')
            .select('*', { count: 'exact', head: true }),

          supabase
            .from('vehicles')
            .select('*', { count: 'exact', head: true }),

          supabase
            .from('lessons')
            .select('*', { count: 'exact', head: true }),

          // Fetch actual payment records for financial calculations.
          supabase
            .from('payments')
            .select('amount, payment_status', { count: 'exact' }),

          supabase
            .from('payments')
            .select(
              'id, student_id, amount, payment_date, payment_method, payment_status'
            )
            .order('payment_date', { ascending: false })
            .limit(5),

          supabase
            .from('lessons')
            .select(
              'id, student_id, instructor_id, vehicle_id, lesson_date, start_time, end_time, status'
            )
            .eq('status', 'Scheduled')
            .gte('lesson_date', currentDate)
            .order('lesson_date', { ascending: true })
            .order('start_time', { ascending: true })
            .limit(5),

          supabase
            .from('vehicles')
            .select(
              'id, vehicle_number, model, insurance_expiry, fitness_expiry'
            ),
        ]);

        const results = [
          studentsResult,
          instructorsResult,
          vehiclesResult,
          lessonsResult,
          paymentsResult,
          recentResult,
          upcomingResult,
          vehicleResult,
        ];

        const failed = results.find((result) => result.error);

        if (failed) {
          throw failed.error;
        }

        if (!active) return;

        const paymentRecords = paymentsResult.data || [];
        const recentRecords = recentResult.data || [];
        const lessonRecords = upcomingResult.data || [];
        const vehicleRecords = vehicleResult.data || [];

        setStats({
          students: studentsResult.count ?? 0,
          instructors: instructorsResult.count ?? 0,
          vehicles: vehiclesResult.count ?? 0,
          lessons: lessonsResult.count ?? 0,
          payments: paymentsResult.count ?? 0,
        });

        const paidPayments = paymentRecords.filter(
          (payment) => payment.payment_status === 'Paid'
        );

        const pendingPayments = paymentRecords.filter(
          (payment) => payment.payment_status === 'Pending'
        );

        const failedPayments = paymentRecords.filter(
          (payment) => payment.payment_status === 'Failed'
        );

        setFinancials({
          collections: paidPayments.reduce(
            (sum, payment) => sum + Number(payment.amount || 0),
            0
          ),

          pending: pendingPayments.reduce(
            (sum, payment) => sum + Number(payment.amount || 0),
            0
          ),

          failed: failedPayments.length,
        });

        setRecentPayments(recentRecords);
        setUpcomingLessons(lessonRecords);

        const alerts = [];

        vehicleRecords.forEach((vehicle) => {
          [
            ['Insurance', vehicle.insurance_expiry],
            ['Fitness', vehicle.fitness_expiry],
          ].forEach(([type, expiry]) => {
            const status = getExpiryStatus(expiry);

            if (
              status === 'Expired' ||
              status === 'Expiring soon' ||
              status === 'Not set'
            ) {
              alerts.push({
                id: `${vehicle.id}-${type}`,
                vehicle: vehicle.vehicle_number,
                model: vehicle.model,
                type,
                expiry,
                status,
              });
            }
          });
        });

        setVehicleAlerts(alerts);
      } catch (err) {
        console.error('Dashboard loading error:', err);

        if (active) {
          setError(
            err.message || 'Unable to load dashboard information.'
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, []);

  async function handleLogout() {
    const { error: logoutError } = await supabase.auth.signOut();

    if (logoutError) {
      setError(logoutError.message);
      return;
    }

    navigate('/', { replace: true });
  }

  const cards = [
    {
      title: 'Total Students',
      value: stats.students,
      icon: '👨‍🎓',
      path: '/students',
    },
    {
      title: 'Instructors',
      value: stats.instructors,
      icon: '👨‍🏫',
      path: '/instructors',
    },
    {
      title: 'Vehicles',
      value: stats.vehicles,
      icon: '🚗',
      path: '/vehicles',
    },
    {
      title: 'Lessons',
      value: stats.lessons,
      icon: '📅',
      path: '/lessons',
    },
    {
      title: 'Payments',
      value: stats.payments,
      icon: '💳',
      path: '/payments',
    },
  ];

  return (
    <div className="dashboard-layout">

      {/* Sidebar */}
      <aside className="dashboard-sidebar">
        <div className="sidebar-brand">
          <span className="brand-icon">🚘</span>
          <div>
            <h2>DrivePro</h2>
            <p>Management System</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <p className="nav-label">MAIN MENU</p>

          <button
            className="nav-item active"
            onClick={() => navigate('/dashboard')}
          >
            <span>▦</span> Dashboard
          </button>

          {modules.map(([icon, title, , path]) => (
            <button
              className="nav-item"
              key={title}
              onClick={() => navigate(path)}
            >
              <span>{icon}</span> {title}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <p>Driving School Admin</p>
          <button onClick={handleLogout}>↪ Logout</button>
        </div>
      </aside>

      {/* Main dashboard */}
      <main className="dashboard-main">

        <header className="dashboard-header">
          <div>
            <h1>Dashboard Overview</h1>
            <p>
              Welcome back! Here's your driving school summary.
            </p>
          </div>

          <div className="admin-profile">
            <span>👤</span>
            <div>
              <strong>Administrator</strong>
              <small>Admin Account</small>
            </div>
          </div>
        </header>

        {/* Welcome banner */}
        <section className="welcome-banner">
          <div>
            <span className="banner-tag">ADMINISTRATION</span>
            <h2>Welcome to DrivePro!</h2>
            <p>
              Manage your students, instructors, vehicles,
              lessons and payments in one place.
            </p>
          </div>

          <div className="banner-emoji">🚘</div>
        </section>

        {error && (
          <div className="dashboard-error" role="alert">
            {error}
          </div>
        )}

        {/* School statistics */}
        <section className="stats-section">
          <div className="section-heading">
            <div>
              <h2>School Statistics</h2>
              <p>Overview of your school's records</p>
            </div>
          </div>

          <div className="stats-grid">
            {cards.map((card) => (
              <button
                className="stat-card"
                key={card.title}
                onClick={() => navigate(card.path)}
              >
                <span className="stat-icon">{card.icon}</span>
                <span className="stat-title">{card.title}</span>

                <strong className="stat-value">
                  {loading ? '...' : card.value}
                </strong>

                <span className="stat-link">View details →</span>
              </button>
            ))}
          </div>
        </section>

        {/* Financial overview */}
        <section className="dashboard-financial-section">
          <div className="section-heading">
            <div>
              <h2>Financial Overview</h2>
              <p>Payment summary from recorded transactions</p>
            </div>

            <button onClick={() => navigate('/payments')}>
              View Payments →
            </button>
          </div>

          <div className="dashboard-financial-grid">
            <article className="dashboard-info-card">
              <span>💰 Total Collections</span>
              <strong>
                {loading ? '...' : formatMoney(financials.collections)}
              </strong>
              <small>Payments marked Paid</small>
            </article>

            <article className="dashboard-info-card">
              <span>⏳ Pending Amount</span>
              <strong>
                {loading ? '...' : formatMoney(financials.pending)}
              </strong>
              <small>Payments marked Pending</small>
            </article>

            <article className="dashboard-info-card">
              <span>⚠️ Failed Payments</span>
              <strong>
                {loading ? '...' : financials.failed}
              </strong>
              <small>Transactions marked Failed</small>
            </article>
          </div>
        </section>

        {/* Recent payments and upcoming lessons */}
        <section className="dashboard-detail-grid">

          <article className="dashboard-detail-card">
            <div className="dashboard-detail-heading">
              <div>
                <h2>Recent Payments</h2>
                <p>Latest recorded transactions</p>
              </div>

              <button onClick={() => navigate('/payments')}>
                View all →
              </button>
            </div>

            {loading ? (
              <p>Loading payments...</p>
            ) : recentPayments.length === 0 ? (
              <p className="dashboard-empty">
                No payments recorded yet.
              </p>
            ) : (
              <div className="dashboard-record-list">
                {recentPayments.map((payment) => (
                  <div className="dashboard-record" key={payment.id}>
                    <div>
                      <strong>{formatMoney(payment.amount)}</strong>
                      <small>
                        {formatDate(payment.payment_date)} ·{' '}
                        {payment.payment_method}
                      </small>
                    </div>

                    <span
                      className={`dashboard-status ${payment.payment_status?.toLowerCase()}`}
                    >
                      {payment.payment_status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>

          <article className="dashboard-detail-card">
            <div className="dashboard-detail-heading">
              <div>
                <h2>Upcoming Lessons</h2>
                <p>Next scheduled driving sessions</p>
              </div>

              <button onClick={() => navigate('/lessons')}>
                View all →
              </button>
            </div>

            {loading ? (
              <p>Loading lessons...</p>
            ) : upcomingLessons.length === 0 ? (
              <p className="dashboard-empty">
                No upcoming scheduled lessons.
              </p>
            ) : (
              <div className="dashboard-record-list">
                {upcomingLessons.map((lesson) => (
                  <div className="dashboard-record" key={lesson.id}>
                    <div>
                      <strong>{formatDate(lesson.lesson_date)}</strong>
                      <small>
                        {lesson.start_time?.slice(0, 5)} –{' '}
                        {lesson.end_time?.slice(0, 5)}
                      </small>
                    </div>

                    <span className="dashboard-status scheduled">
                      Scheduled
                    </span>
                  </div>
                ))}
              </div>
            )}
          </article>

        </section>

        {/* Vehicle expiry alerts */}
        <section className="dashboard-detail-card dashboard-vehicle-section">
          <div className="dashboard-detail-heading">
            <div>
              <h2>Vehicle Expiry Alerts</h2>
              <p>
                Expired, missing or soon-to-expire documents
              </p>
            </div>

            <button onClick={() => navigate('/vehicles')}>
              Manage Vehicles →
            </button>
          </div>

          {loading ? (
            <p>Checking vehicle documents...</p>
          ) : vehicleAlerts.length === 0 ? (
            <p className="dashboard-empty">
              No vehicle document alerts.
            </p>
          ) : (
            <div className="dashboard-record-list">
              {vehicleAlerts.map((alert) => (
                <div className="dashboard-record" key={alert.id}>
                  <div>
                    <strong>
                      {alert.vehicle} · {alert.type}
                    </strong>

                    <small>
                      {alert.model || 'Vehicle'} · Expiry:{' '}
                      {formatDate(alert.expiry)}
                    </small>
                  </div>

                  <span
                    className={`dashboard-status ${
                      alert.status === 'Expired' ? 'failed' : 'pending'
                    }`}
                  >
                    {alert.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Quick actions */}
        <section className="management-section">
          <div className="section-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Quick access to all school operations</p>
            </div>
          </div>

          <div className="module-grid">
            {modules.map(([icon, title, description, path]) => (
              <button
                className="module-card"
                key={title}
                onClick={() => navigate(path)}
              >
                <span className="module-icon">{icon}</span>
                <h3>{title}</h3>
                <p>{description}</p>
                <span className="module-link">
                  Open module →
                </span>
              </button>
            ))}
          </div>
        </section>

        <footer className="dashboard-footer">
          DrivePro Management System · All rights reserved
        </footer>

      </main>
    </div>
  );
}
