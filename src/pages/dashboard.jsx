
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import './dashboard.css';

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
        console.error(err);
        setError('Unable to load dashboard statistics.');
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
    {
      title: 'Total Students',
      value: stats.students,
      icon: '👨‍🎓',
      path: '/students'
    },
    {
      title: 'Instructors',
      value: stats.instructors,
      icon: '👨‍🏫',
      path: '/instructors'
    },
    {
      title: 'Vehicles',
      value: stats.vehicles,
      icon: '🚗',
      path: '/vehicles'
    },
    {
      title: 'Lessons',
      value: stats.lessons,
      icon: '📅',
      path: '/lessons'
    },
    {
      title: 'Payments',
      value: stats.payments,
      icon: '💳',
      path: '/payments'
    }
  ];

  const modules = [
    ['👨‍🎓', 'Students', 'Manage student records', '/students'],
    ['👨‍🏫', 'Instructors', 'Manage instructors', '/instructors'],
    ['🚗', 'Vehicles', 'Manage school vehicles', '/vehicles'],
    ['📅', 'Lessons', 'Manage lesson schedules', '/lessons'],
    ['💳', 'Payments', 'Track student payments', '/payments']
  ];

  return (
    <div className="dashboard-layout">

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
          <button onClick={handleLogout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="dashboard-main">

        <header className="dashboard-header">
          <div>
            <h1>Dashboard Overview</h1>
            <p>Welcome back! Here's your driving school summary.</p>
          </div>

          <div className="admin-profile">
            <span>👤</span>
            <div>
              <strong>Administrator</strong>
              <small>Admin Account</small>
            </div>
          </div>
        </header>

        <section className="welcome-banner">
          <div>
            <span className="banner-tag">ADMINISTRATION</span>
            <h2>Welcome to DrivePro!</h2>
            <p>Manage your students, instructors, vehicles and lessons in one place.</p>
          </div>
          <div className="banner-emoji">🚘</div>
        </section>

        {error && (
          <div className="dashboard-error" role="alert">
            {error}
          </div>
        )}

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

        <section className="management-section">
          <div className="section-heading">
            <div>
              <h2>Management Modules</h2>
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
                <span className="module-link">Open module →</span>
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
