import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FiMail, FiLock } from 'react-icons/fi';
import { FaEye, FaEyeSlash } from 'react-icons/fa6';
import './login.css';
import { useAuth } from '../../../contexts/AuthContext';
import { postLogin } from '../../../api/login/Login.api';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const { setAuthAfterLogin, isAuthenticated } = useAuth();
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {

    console.log({ isAuthenticated });

    e.preventDefault();
    setError('');

    // Validate empty fields
    if (!email.trim()) {
      setError('Please enter your email address');
      return;
    }
    if (!password.trim()) {
      setError('Please enter your password');
      return;

    }

    // Delegate authentication to context


    try {
      const response = await postLogin({ email, password });
      console.log('Login successful:', response);
      if (response.data?.accessToken) {
        setAuthAfterLogin({
          token: response.data.accessToken,

        });

      }
      if (response?.statusCode === 2000 || response?.statusCode === 200) {
        navigate('/dashboard');
      }

    } catch (error) {
      console.error('Login failed:', error);
      setError('Login failed. Please check your credentials and try again.');
    }
  };



  return (
    <div className="container">
      <div className="login-card">
        {/* Logo & Title */}
        <div className="logo-section">
          <div className="logo">
            <img src="/src/assets/logo.png" alt="Mr. PHO" style={{ width: '100px', height: '250px', objectFit: 'contain' }} />
          </div>
          <h1 className="title">Mr. PHO</h1>
          <p className="subtitle tamil-font ">நாங்க யாழ்ப்பாணீஸ்</p>
        </div>

        {/* Error Message */}
        {error && <div className="error-message">{error}</div>}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          {/* Email Field */}
          <div className="form-group">
            <label className="form-label">Enter your email</label>
            <div className="input-wrapper">
              <span className="input-icon"><FiMail size={18} /></span>
              <input
                type="email"
                className="input-field"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="form-group">
            <label className="form-label">Enter your password</label>
            <div className="input-wrapper">
              <span className="input-icon"><FiLock size={18} /></span>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input-field password-input"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <FaEyeSlash size={18} /> : <FaEye size={18} />}
              </button>
            </div>
          </div>

          {/* Forgot Password */}
          <div className="forgot-password">
            <Link to="/forgot-password" className="forgot-link">
              Forgot Password?
            </Link>
          </div>

          {/* Login Button */}
          <button type="submit" className="login-btn">
            Login
          </button>
        </form>

        {/* Footer */}
        <div className="footer">
          <p className="footer-text">
            Powered by <span className="footer-highlight">Mr. PHO</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;

