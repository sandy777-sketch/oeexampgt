import { useContext, useEffect, useState, useRef } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertCircle, Clock, Video } from 'lucide-react';

const ExamEngine = () => {
    const { examId } = useParams();
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    
    const [questions, setQuestions] = useState([]);
    const [answers, setAnswers] = useState({});
    const [timeLeft, setTimeLeft] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [proctoringLog, setProctoringLog] = useState([]);
    const [stream, setStream] = useState(null);
    
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        let activeStream = null;

        const init = async () => {
            activeStream = await setupProctoring();
            await setupExam();
        };
        
        init();
        
        return () => {
            if (activeStream) {
                activeStream.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const setupProctoring = async () => {
        let mediaStream = null;
        try {
            mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (err) {
            console.error('Webcam error:', err);
            logProctoringEvent('webcam_denied');
        }

        const handleVisibilityChange = () => {
            if (document.hidden) {
                logProctoringEvent('tab_switch');
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return mediaStream;
    };

    const logProctoringEvent = (type) => {
        let snapshot = null;
        if (videoRef.current && canvasRef.current) {
            const canvas = canvasRef.current;
            const video = videoRef.current;
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            snapshot = canvas.toDataURL('image/jpeg', 0.5);
        }
        
        setProctoringLog(prev => [...prev, {
            event_type: type,
            timestamp: new Date().toISOString(),
            image_snapshot_url: snapshot
        }]);
    };

    const setupExam = async () => {
        try {
            const examsRes = await fetch('http://localhost:5000/api/exams', {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const exams = await examsRes.json();
            const exam = exams.find(e => e.id === parseInt(examId, 10));
            
            if (exam) {
                setTimeLeft(exam.duration_minutes * 60);
            }
            
            const res = await fetch(`http://localhost:5000/api/exams/${examId}/questions`, {
                headers: { 'Authorization': `Bearer ${user.token}` }
            });
            const data = await res.json();
            setQuestions(data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        if (timeLeft === null) return;
        if (timeLeft <= 0) {
            handleSubmit();
            return;
        }
        
        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);
        
        return () => clearInterval(timer);
    }, [timeLeft]);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const handleAnswer = (qId, option) => {
        setAnswers(prev => ({ ...prev, [qId]: option }));
    };

    const handleSubmit = async (e) => {
        if (e) e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch(`http://localhost:5000/api/exams/${examId}/submit`, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({ answers, proctoringLog })
            });
            
            if (res.ok) {
                navigate('/dashboard');
            }
        } catch (err) {
            console.error(err);
        }
        setSubmitting(false);
    };

    return (
        <div className="container" style={{ display: 'flex', gap: '2rem' }}>
            <div style={{ flex: 1 }}>
                <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                    <h2>Exam In Progress</h2>
                    <div className="badge" style={{ background: 'rgba(239, 68, 68, 0.2)', color: 'var(--error)', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem', padding: '0.5rem 1rem' }}>
                        <Clock size={18} /> {timeLeft !== null ? formatTime(timeLeft) : 'Loading...'}
                    </div>
                </header>

                <div className="glass-panel">
                    {questions.map((q, i) => (
                        <div key={q.id} style={{ marginBottom: '2rem', paddingBottom: '2rem', borderBottom: '1px solid var(--glass-border)' }}>
                            <h3 style={{ fontSize: '1.2rem', marginBottom: '1.5rem' }}>{i + 1}. {q.question_text}</h3>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {['A', 'B', 'C', 'D'].map(opt => {
                                    const text = opt === 'A' ? q.option_a : opt === 'B' ? q.option_b : opt === 'C' ? q.option_c : q.option_d;
                                    return (
                                        <label key={opt} style={{ 
                                            display: 'flex', alignItems: 'center', gap: '1rem', 
                                            padding: '1rem', background: 'rgba(0,0,0,0.2)', 
                                            borderRadius: '8px', cursor: 'pointer',
                                            border: answers[q.id] === opt ? '1px solid var(--accent-hover)' : '1px solid transparent'
                                        }}>
                                            <input 
                                                type="radio" 
                                                name={`question-${q.id}`} 
                                                checked={answers[q.id] === opt}
                                                onChange={() => handleAnswer(q.id, opt)}
                                                style={{ accentColor: 'var(--accent-hover)' }}
                                            />
                                            {text}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                    
                    <button className="btn-primary" onClick={handleSubmit} disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Exam'}
                    </button>
                </div>
            </div>

            <div style={{ width: '300px' }}>
                <div className="glass-panel" style={{ sticky: 'top', position: 'sticky', top: '2rem', padding: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--text-muted)' }}>
                        <Video size={18} />
                        <span style={{ fontSize: '0.9rem' }}>Live Proctoring</span>
                    </div>
                    <div style={{ background: '#000', borderRadius: '8px', overflow: 'hidden', aspectRatio: '4/3', marginBottom: '1rem' }}>
                        <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        <canvas ref={canvasRef} style={{ display: 'none' }} />
                    </div>
                    
                    {proctoringLog.length > 0 && (
                        <div style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '8px', color: 'var(--error)', fontSize: '0.9rem', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                            <div>
                                <strong>Warning!</strong>
                                <p style={{ margin: 0, marginTop: '0.25rem' }}>Suspicious activity detected ({proctoringLog.length} times).</p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ExamEngine;
