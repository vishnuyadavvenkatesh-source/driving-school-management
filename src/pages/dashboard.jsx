
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    students: 0,
    instructors: 0,
    vehicles: 0,
    lessons: 0,
    payments: 0
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadDashboard() {
      const tables = [
        'students',
        'instructors',
        'vehicles',
        'lessons',
        'payments'
      ];

      try {
        const results = await Promise.all(
          tables.map((table) =>
            supabase
              .from(table)
              .select('*', { count: 'exact', head: true })
          )
        );

        const failed = results.find((result) => result.error);

        if (failed) {
          setError(failed.error.message);
          return;
        }

        setStats({
          students: results[0].count ?? 0,
          instructors: results[1].count ?? 0,
          vehicles: results[2].count ?? 0,
          lessons: results[3].count ?? 0,
          payments: results[4].count ?? 0
        });

      } catch (err) {
        setError('Unable to load dashboard statistics.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setError(error.message);
      return;
    }

    navigate('/', { replace: true });
  }

  const cards = [
    { title: 'Total Students', value: stats.students, icon: '👨‍🎓' },
    { title: 'Instructors', value: stats.instructors, icon: '👨‍🏫' },
    { title: 'Vehicles', value: stats.vehicles, icon: '🚗' },
    { title: 'Lessons', value: stats.lessons, icon: '📅' },
    { title: 'Payments', value: stats.payments, icon: '💳' }
  ];

  return (
    <div className="dashboard-page">

      <header className="dashboard-header">
        <div>
          <h1>Driving School</h1>
          <p>Management Dashboard</p>
        </div>

        <button className="logout-button" onClick={handleLogout}>
          Logout
        </button>
      </header>

      <main className="dashboard-content">

        <div className="welcome-section">
          <h2>Welcome, Administrator!</h2>
          <p>Here's an overview of your driving school.</p>
        </div>

        {error && (
          <div className="dashboard-error" role="alert">
            {error}
          </div>
        )}

        <section className="stats-grid">
          {cards.map((card) => (
            <div className="stat-card" key={card.title}>
              <div className="stat-icon">{card.icon}</div>
              <div>
                <p>{card.title}</p>
                <h2>
                  {loading ? '...' : card.value}
                </h2>
              </div>
            </div>
          ))}
        </section>

        <section className="management-section">
          <h2>Management Modules</h2>

          <div className="module-grid">
            {[
              ['👨‍🎓', 'Students', 'Manage student records'],
              ['👨‍🏫', 'Instructors', 'Manage instructors'],
              ['🚗', 'Vehicles', 'Manage school vehicles'],
              ['📅', 'Lessons', 'Manage lesson schedules'],
              ['💳', 'Payments', 'Track student payments']
            ].map(([icon, title, description]) => (
              <div className="module-card" key={title}>
                <span>{icon}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            ))}
          </div>
        </section>

      </main>
    </div>
  );
}
