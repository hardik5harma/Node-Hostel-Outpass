// client/src/App.js
import React, { useState, useEffect, useMemo } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';

// --- Styling ---
const styles = {
    body: { fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif", backgroundColor: '#f4f7f6', margin: 0, padding: 0 },
    container: { maxWidth: '900px', margin: '2rem auto', padding: '1rem 2rem', backgroundColor: 'white', boxShadow: '0 4px 8px rgba(0,0,0,0.1)', borderRadius: '8px' },
    form: { display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' },
    input: { padding: '0.8rem', border: '1px solid #ccc', borderRadius: '4px', fontSize: '1rem' },
    button: { padding: '0.8rem 1.2rem', backgroundColor: '#0056b3', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '1rem', transition: 'background-color 0.3s' },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #eee', paddingBottom: '1rem', marginBottom: '2rem' },
    list: { listStyle: 'none', padding: 0 },
    listItem: { padding: '1rem', border: '1px solid #e0e0e0', borderRadius: '6px', marginBottom: '1rem', backgroundColor: '#fff' },
    listItemHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    error: { color: '#c82333', textAlign: 'center', marginTop: '1rem' },
    nav: { backgroundColor: '#004085', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'white' },
    navTitle: { fontSize: '1.5rem', color: 'white', textDecoration: 'none' },
    landingContainer: { textAlign: 'center', padding: '4rem 2rem' },
    sectionTitle: { borderBottom: '2px solid #0056b3', paddingBottom: '0.5rem', marginBottom: '1.5rem', color: '#004085' },
    collapsibleHeader: { cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0' },
    dateLabel: { fontWeight: 'bold', marginBottom: '-0.5rem', fontSize: '0.9rem', color: '#555' },
    statusBadge: (status) => ({
        padding: '0.3rem 0.8rem',
        borderRadius: '12px',
        color: 'white',
        fontWeight: 'bold',
        backgroundColor: status === 'approved' ? '#28a745' : status === 'rejected' ? '#dc3545' : status === 'used' ? '#6c757d' : '#ffc107',
    })
};

// --- Helper Functions & Components ---
const getAuthHeaders = (token) => ({ headers: { Authorization: `Bearer ${token}` } });
const formatDate = (dateString) => new Date(dateString).toLocaleDateString();

const CollapsibleSection = ({ title, children }) => {
    const [isOpen, setIsOpen] = useState(true);
    return (
        <div>
            <div style={styles.collapsibleHeader} onClick={() => setIsOpen(!isOpen)}>
                <h3 style={styles.sectionTitle}>{title}</h3>
                <span>{isOpen ? '▲' : '▼'}</span>
            </div>
            {isOpen && children}
        </div>
    );
};

const SearchBar = ({ onSearch, placeholder }) => (
    <input
        type="text"
        style={{...styles.input, marginBottom: '1rem'}}
        placeholder={placeholder}
        onChange={(e) => onSearch(e.target.value)}
    />
);


// --- Main Components ---

const LandingPage = () => (
    <div style={styles.landingContainer}>
        <h1 style={{ color: '#004085', fontSize: '3rem' }}>Outpass Management System</h1>
        <p style={{ fontSize: '1.2rem', color: '#333' }}>A seamless solution for managing student outpasses efficiently.</p>
        <Link to="/login" style={{...styles.button, textDecoration: 'none', display: 'inline-block', marginTop: '2rem'}}>Login to Continue</Link>
    </div>
);

const AppNavbar = ({ user, onLogout }) => (
    <nav style={styles.nav}>
        <Link to="/" style={styles.navTitle}>OutpassApp</Link>
        <div>
            {user ? (
                <button onClick={onLogout} style={{...styles.button, backgroundColor: '#c82333', border: 'none', cursor: 'pointer'}}>Logout</button>
            ) : (
                <Link to="/login" style={{...styles.button, backgroundColor: 'transparent', border: '1px solid white'}}>Login</Link>
            )}
        </div>
    </nav>
);

const Login = ({ setToken, setUser }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        try {
            const response = await axios.post('/api/login', { username, password });
            const { token, user } = response.data;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            setToken(token);
            setUser(user);
            navigate('/dashboard');
        } catch (err) {
            setError('Login failed. Please check your credentials.');
        }
    };

    return (
        <div style={styles.container}>
            <h2 style={styles.sectionTitle}>Login</h2>
            <form onSubmit={handleSubmit} style={styles.form}>
                <input style={styles.input} type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" required />
                <input style={styles.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
                <button style={styles.button} type="submit">Login</button>
                {error && <p style={styles.error}>{error}</p>}
            </form>
        </div>
    );
};

const DashboardHeader = ({ username, role }) => (
    <div style={styles.header}>
        <div>
            <h2>{role.charAt(0).toUpperCase() + role.slice(1)} Dashboard</h2>
            <p>Welcome, {username}</p>
        </div>
    </div>
);

const AdminDashboard = ({ token, user }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState('student');
    const [email, setEmail] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await axios.post('/api/admin/create-user', { username, password, role, email }, getAuthHeaders(token));
            alert('User created successfully');
            setUsername(''); setPassword(''); setRole('student'); setEmail('');
        } catch (error) {
            alert('Failed to create user.');
        }
    };

    return (
        <div style={styles.container}>
            <DashboardHeader username={user.username} role={user.role} />
            <CollapsibleSection title="Create New User">
                <form onSubmit={handleSubmit} style={styles.form}>
                    <input style={styles.input} type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Username" required />
                    <input style={styles.input} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" required />
                    <input style={styles.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required />
                    <select style={styles.input} value={role} onChange={(e) => setRole(e.target.value)}>
                        <option value="student">Student</option> <option value="warden">Warden</option> <option value="guard">Guard</option>
                    </select>
                    <button style={styles.button} type="submit">Create User</button>
                </form>
            </CollapsibleSection>
        </div>
    );
};

const StudentDashboard = ({ token, user }) => {
    const [outpasses, setOutpasses] = useState([]);
    const [reason, setReason] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [searchQuery, setSearchQuery] = useState('');

    const fetchOutpasses = async () => {
        const response = await axios.get('/api/student/outpasses', getAuthHeaders(token));
        setOutpasses(response.data);
    };

    useEffect(() => { if (token) fetchOutpasses(); }, [token]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        await axios.post('/api/student/request-outpass', { reason, fromDate, toDate }, getAuthHeaders(token));
        alert('Outpass requested!');
        fetchOutpasses();
        setReason(''); setFromDate(''); setToDate('');
    };
    
    const filteredOutpasses = useMemo(() => {
        return outpasses.filter(op => 
            formatDate(op.fromDate).includes(searchQuery) ||
            op.reason.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [outpasses, searchQuery]);

    const { pending, approved, history } = useMemo(() => {
        return filteredOutpasses.reduce((acc, op) => {
            if (op.status === 'pending') acc.pending.push(op);
            else if (op.status === 'approved') acc.approved.push(op);
            else if (['rejected', 'used'].includes(op.status)) acc.history.push(op);
            return acc;
        }, { pending: [], approved: [], history: [] });
    }, [filteredOutpasses]);

    return (
        <div style={styles.container}>
            <DashboardHeader username={user.username} role={user.role} />
            <CollapsibleSection title="Request New Outpass">
                <form onSubmit={handleSubmit} style={styles.form}>
                    <textarea style={styles.input} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for outpass" required></textarea>
                    <div>
                        <p style={styles.dateLabel}>Leave Date</p>
                        <input style={styles.input} type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required />
                    </div>
                    <div>
                        <p style={styles.dateLabel}>Return Date</p>
                        <input style={styles.input} type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} required />
                    </div>
                    <button style={styles.button} type="submit">Submit Request</button>
                </form>
            </CollapsibleSection>

            <SearchBar onSearch={setSearchQuery} placeholder="Search by reason or leave date..." />

            <CollapsibleSection title={`Approved Outpasses (${approved.length})`}>
                <ul style={styles.list}>{approved.map(op => <li key={op._id} style={styles.listItem}><div style={styles.listItemHeader}><div><strong>{op.reason}</strong><p>Dates: {formatDate(op.fromDate)} to {formatDate(op.toDate)}</p></div><img src={op.qrCode} alt="QR Code" style={{width: '100px', height: '100px'}} /></div></li>)}</ul>
            </CollapsibleSection>
            
            <CollapsibleSection title={`Pending Requests (${pending.length})`}>
                <ul style={styles.list}>{pending.map(op => <li key={op._id} style={styles.listItem}><div style={styles.listItemHeader}><div><strong>{op.reason}</strong><p>Dates: {formatDate(op.fromDate)} to {formatDate(op.toDate)}</p></div><div style={styles.statusBadge(op.status)}>{op.status}</div></div></li>)}</ul>
            </CollapsibleSection>

            <CollapsibleSection title={`History (${history.length})`}>
                <ul style={styles.list}>{history.map(op => <li key={op._id} style={styles.listItem}><div style={styles.listItemHeader}><div><strong>{op.reason}</strong><p>Dates: {formatDate(op.fromDate)} to {formatDate(op.toDate)}</p></div><div style={styles.statusBadge(op.status)}>{op.status}</div></div></li>)}</ul>
            </CollapsibleSection>
        </div>
    );
};

const WardenDashboard = ({ token, user }) => {
    const [pending, setPending] = useState([]);
    const [history, setHistory] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchData = async () => {
        const [pendingRes, historyRes] = await Promise.all([
            axios.get('/api/warden/outpasses', getAuthHeaders(token)),
            axios.get('/api/warden/outpasses/history', getAuthHeaders(token))
        ]);
        setPending(pendingRes.data);
        setHistory(historyRes.data);
    };

    useEffect(() => { if (token) fetchData(); }, [token]);

    const handleAction = async (id, action) => {
        await axios.post(`/api/warden/${action}-outpass/${id}`, {}, getAuthHeaders(token));
        alert(`Outpass ${action}d!`);
        fetchData();
    };

    const filteredHistory = useMemo(() => history.filter(op => 
        op.studentId.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        formatDate(op.fromDate).includes(searchQuery)
    ), [history, searchQuery]);

    return (
        <div style={styles.container}>
            <DashboardHeader username={user.username} role={user.role} />
            <CollapsibleSection title={`Pending Requests (${pending.length})`}>
                <ul style={styles.list}>{pending.map(op => (
                    <li key={op._id} style={styles.listItem}>
                        <div><strong>{op.studentId.username}</strong>: {op.reason}<p>Dates: {formatDate(op.fromDate)} to {formatDate(op.toDate)}</p></div>
                        <div>
                            <button style={{...styles.button, backgroundColor: '#28a745', marginRight: '10px'}} onClick={() => handleAction(op._id, 'approve')}>Approve</button>
                            <button style={{...styles.button, backgroundColor: '#dc3545'}} onClick={() => handleAction(op._id, 'reject')}>Reject</button>
                        </div>
                    </li>
                ))}</ul>
            </CollapsibleSection>

            <CollapsibleSection title="Processed Outpasses History">
                <SearchBar onSearch={setSearchQuery} placeholder="Search by student name or leave date..." />
                <ul style={styles.list}>{filteredHistory.map(op => (
                    <li key={op._id} style={styles.listItem}>
                        <div style={styles.listItemHeader}>
                            <div><strong>{op.studentId.username}</strong>: {op.reason}<p>Dates: {formatDate(op.fromDate)} to {formatDate(op.toDate)}</p></div>
                            <div style={styles.statusBadge(op.status)}>{op.status}</div>
                        </div>
                    </li>
                ))}</ul>
            </CollapsibleSection>
        </div>
    );
};

const GuardDashboard = ({ token, user }) => {
    const [qrData, setQrData] = useState('');
    const [history, setHistory] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchHistory = async () => {
        const response = await axios.get('/api/guard/outpasses/history', getAuthHeaders(token));
        setHistory(response.data);
    };

    useEffect(() => { if (token) fetchHistory(); }, [token]);

    const handleVerify = async () => {
        try {
            const response = await axios.post('/api/guard/verify-outpass', { qrCodeData }, getAuthHeaders(token));
            alert(response.data.message);
            setQrData('');
            fetchHistory();
        } catch (error) {
            alert(error.response?.data?.error || 'Verification Failed');
        }
    };

    const filteredHistory = useMemo(() => history.filter(op => 
        op.studentId.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
        formatDate(op.updatedAt).includes(searchQuery)
    ), [history, searchQuery]);

    return (
        <div style={styles.container}>
            <DashboardHeader username={user.username} role={user.role} />
            <CollapsibleSection title="Verify Outpass">
                <div style={styles.form}>
                    <input style={styles.input} type="text" value={qrData} onChange={(e) => setQrData(e.target.value)} placeholder="Paste Scanned QR Code Data Here" />
                    <button style={styles.button} onClick={handleVerify}>Verify</button>
                </div>
            </CollapsibleSection>

            <CollapsibleSection title="Recently Verified History">
                <SearchBar onSearch={setSearchQuery} placeholder="Search by student name or verification date..." />
                <ul style={styles.list}>{filteredHistory.map(op => (
                    <li key={op._id} style={styles.listItem}>
                        <div style={styles.listItemHeader}>
                            <div><strong>{op.studentId.username}</strong>: {op.reason}</div>
                            <span>Verified: {new Date(op.updatedAt).toLocaleString()}</span>
                        </div>
                    </li>
                ))}</ul>
            </CollapsibleSection>
        </div>
    );
};

const Dashboard = ({ token, user }) => {
    switch (user?.role) {
        case 'admin': return <AdminDashboard token={token} user={user} />;
        case 'student': return <StudentDashboard token={token} user={user} />;
        case 'warden': return <WardenDashboard token={token} user={user} />;
        case 'guard': return <GuardDashboard token={token} user={user} />;
        default: return <Navigate to="/login" />;
    }
};

const App = () => {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [user, setUser] = useState(JSON.parse(localStorage.getItem('user')));
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setToken(null);
        setUser(null);
        navigate('/');
    };
    
    useEffect(() => {
        document.body.style.fontFamily = styles.body.fontFamily;
        document.body.style.backgroundColor = styles.body.backgroundColor;
        document.body.style.margin = styles.body.margin;
        document.body.style.padding = styles.body.padding;
    }, []);

    return (
        <>
            <AppNavbar user={user} onLogout={handleLogout} />
            <main>
                <Routes>
                    <Route path="/" element={!token ? <LandingPage /> : <Navigate to="/dashboard" />} />
                    <Route path="/login" element={!token ? <Login setToken={setToken} setUser={setUser} /> : <Navigate to="/dashboard" />} />
                    <Route path="/dashboard" element={token ? <Dashboard token={token} user={user} /> : <Navigate to="/login" />} />
                </Routes>
            </main>
        </>
    );
};

const Root = () => <Router><App /></Router>;
export default Root;

