const { useState } = React;

const App = () => {
    const [currentPage, setCurrentPage] = useState('login');
    const [loginType, setLoginType] = useState(null);
    const [loginForm, setLoginForm] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLoginTypeSelect = (type) => {
        setLoginType(type);
        setError('');
        setLoginForm({ username: '', password: '' });
    };

    const handleBack = () => {
        setLoginType(null);
        setError('');
        setLoginForm({ username: '', password: '' });
    };

    const handleInputChange = (e) => {
        setLoginForm({
            ...loginForm,
            [e.target.name]: e.target.value
        });
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        let endpoint = '';
        let loginData = {};

        if (loginType === 'admin') {
            endpoint = '/auth/admin/login';
            loginData = { username: loginForm.username, password: loginForm.password };
        } else if (loginType === 'ogrenci') {
            endpoint = '/auth/ogrenci/login';
            loginData = { username: loginForm.username, password: loginForm.password };
        } else if (loginType === 'ogretmen') {
            endpoint = '/auth/ogretmen/login';
            loginData = { email: loginForm.username, password: loginForm.password };
        }

        const result = await apiCall(endpoint, 'POST', loginData);
        setLoading(false);

        if (result.success) {
            localStorage.setItem('token', result.token);
            localStorage.setItem('user', JSON.stringify(result.user));
            
            if (result.user.type === 'admin') {
                window.location.href = '/admin.html';
            } else if (result.user.type === 'ogrenci') {
                window.location.href = '/ogrenci.html';
            } else if (result.user.type === 'ogretmen') {
                window.location.href = '/ogretmen.html';
            }
        } else {
            setError(result.message || 'Giriş başarısız!');
        }
    };

    const renderLoginOptions = () => (
        <div className="login-options">
            <div className="login-card" onClick={() => handleLoginTypeSelect('admin')}>

                <h3>Admin Girişi</h3>
                <p>Sistem yöneticisi girişi</p>
            </div>
            <div className="login-card" onClick={() => handleLoginTypeSelect('ogrenci')}>

                <h3>Öğrenci Girişi</h3>
                <p>Öğrenci paneli girişi</p>
            </div>
            <div className="login-card" onClick={() => handleLoginTypeSelect('ogretmen')}>

                <h3>Öğretim Üyesi Girişi</h3>
                <p>Öğretim görevlisi girişi</p>
            </div>
        </div>
    );

    const renderLoginForm = () => {
        let title = '';
        let usernamePlaceholder = '';
        let testInfo = '';

        if (loginType === 'admin') {
            title = 'Admin Girişi';
            usernamePlaceholder = 'Kullanıcı Adı';
            testInfo = 'Yönetici kullanıcı adı ve şifrenizle giriş yapın.';
        } else if (loginType === 'ogrenci') {
            title = 'Öğrenci Girişi';
            usernamePlaceholder = 'Öğrenci No / Email';
            testInfo = 'Admin tarafından verilen şifrenizle giriş yapın';
        } else if (loginType === 'ogretmen') {
            title = 'Öğretim Üyesi Girişi';
            usernamePlaceholder = 'Email';
            testInfo = 'Admin tarafından verilen şifrenizle giriş yapın';
        }

        return (
            <div className="login-form-container">
                <button className="back-btn" onClick={handleBack}>← Geri Dön</button>
                <div className="form-header">
                    <h2>{title}</h2>
                </div>
                <div className="space-y-4">
                    <div className="form-group">
                        <label>{usernamePlaceholder}</label>
                        <input
                            type="text"
                            name="username"
                            value={loginForm.username}
                            onChange={handleInputChange}
                            placeholder={usernamePlaceholder}
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label>Şifre</label>
                        <input
                            type="password"
                            name="password"
                            value={loginForm.password}
                            onChange={handleInputChange}
                            placeholder="Şifre"
                            required
                        />
                    </div>
                    {error && <div className="error-message">{error}</div>}
                    <button onClick={handleLogin} className="submit-btn" disabled={loading}>
                        {loading ? 'Giriş yapılıyor...' : 'Giriş Yap'}
                    </button>
                </div>
                <div className="test-accounts">
                    <p>{testInfo}</p>
                </div>
            </div>
        );
    };

    return (
        <div className="login-container">
            <div className="login-wrapper">
                <div className="login-header">
                    <img 
                        src="Marmara_Üniversitesi_logo.png" 
                        alt="Marmara Üniversitesi Logo" 
                        className={loginType ? "university-logo" : "university-logo university-logo-large"} 
                    />
                    <h1>Üniversite Bilgi Yönetim Sistemi</h1>
                    <p>Giriş yapmak için kullanıcı tipini seçiniz</p>
                </div>
                {!loginType ? renderLoginOptions() : renderLoginForm()}
            </div>
        </div>
    );
};

ReactDOM.render(<App />, document.getElementById('app'));