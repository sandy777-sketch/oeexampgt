import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { LogOut, PlayCircle, BarChart2 } from 'lucide-react';

const Dashboard = () => {
    const { user, logout } = useContext(AuthContext);
    const [stats, setStats] = useState(null);
    const [exams, setExams] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        fetchDashboard();
        fetchExams();
    }, []);

    const fetchDashboard = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/analytics/dashboard', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            setStats(data.data);
        } catch (err) {
            console.error(err);
        }
    };

    const fetchExams = async () => {
        try {
            const res = await fetch('http://localhost:5000/api/exams', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            setExams(data);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="container">
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
                <h2>Welcome, {user.name} <span className="badge" style={{background: 'rgba(109, 40, 217, 0.2)', color: 'var(--accent-hover)'}}>{user.role}</span></h2>
                <button className="btn-secondary" onClick={logout} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <LogOut size={18} /> Logout
                </button>
            </header>

            {stats && (
                <div className="grid-2" style={{ marginBottom: '3rem' }}>
                    {user.role === 'student' ? (
                        <>
                            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ background: 'rgba(109, 40, 217, 0.2)', padding: '1rem', borderRadius: '12px' }}>
                                    <PlayCircle color="var(--accent-hover)" size={32} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '2rem' }}>{stats.total_taken}</h3>
                                    <p style={{ margin: 0, color: 'var(--text-muted)' }}>Exams Attempted</p>
                                </div>
                            </div>
                            <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                <div style={{ background: 'rgba(16, 185, 129, 0.2)', padding: '1rem', borderRadius: '12px' }}>
                                    <BarChart2 color="var(--success)" size={32} />
                                </div>
                                <div>
                                    <h3 style={{ margin: 0, fontSize: '2rem' }}>{stats.total_passed}</h3>
                                    <p style={{ margin: 0, color: 'var(--text-muted)' }}>Exams Passed</p>
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                           <div className="card">
                               <h3 style={{ margin: 0, fontSize: '2rem' }}>{stats.total_students}</h3>
                               <p style={{ margin: 0, color: 'var(--text-muted)' }}>Total Students</p>
                           </div>
                           <div className="card">
                               <h3 style={{ margin: 0, fontSize: '2rem' }}>{stats.total_exams}</h3>
                               <p style={{ margin: 0, color: 'var(--text-muted)' }}>Total Exams</p>
                           </div>
                        </>
                    )}
                </div>
            )}

            <div className="glass-panel">
                <h3>{user.role === 'student' ? 'Available Exams' : 'Manage Exams'}</h3>
                {exams.length === 0 ? (
                    <p style={{ color: 'var(--text-muted)' }}>No exams available right now.</p>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
                        {exams.map(exam => (
                            <div key={exam.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.5rem', background: 'rgba(0,0,0,0.2)', borderRadius: '12px', border: '1px solid var(--glass-border)' }}>
                                <div>
                                    <h4 style={{ margin: 0, marginBottom: '0.5rem' }}>{exam.title}</h4>
                                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                        Duration: {exam.duration_minutes} mins | Pass Mark: {exam.pass_marks}
                                    </p>
                                </div>
                                {user.role === 'student' && (
                                    <button className="btn-primary" style={{ width: 'auto' }} onClick={() => navigate(`/exam/${exam.id}`)}>
                                        Take Exam
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {user.role === 'student' && stats?.recent_results?.length > 0 && (
                <div className="glass-panel" style={{ marginTop: '2rem' }}>
                    <h3>Recent Results</h3>
                    <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>Exam</th>
                                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>Score</th>
                                <th style={{ padding: '1rem', color: 'var(--text-muted)' }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {stats.recent_results.map((res, i) => (
                                <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <td style={{ padding: '1rem' }}>{res.title}</td>
                                    <td style={{ padding: '1rem' }}>{res.score} / {res.total_questions}</td>
                                    <td style={{ padding: '1rem' }}>
                                        <span className={`badge ${res.passed ? 'success' : 'error'}`}>
                                            {res.passed ? 'Passed' : 'Failed'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default Dashboard;
