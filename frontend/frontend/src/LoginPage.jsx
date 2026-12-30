
import { useState } from 'react';

function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [soundOn, setSoundOn] = useState(false);

  const handleLogin = (e) => {
    e.preventDefault();

    if (username === 'ash' && password === '1') {
      onLogin();
    } else {
      setError('Invalid username or password');
    }
  };

  return (
    <div className="login-page">
      <video
        className="login-video"
        autoPlay
        loop
        muted={!soundOn}
        playsInline
      >
        <source src="/login-bg.mp4" type="video/mp4" />
      </video>

      <div className="login-overlay">
        <div className="login-card">
          <h1>DATAMIND AI</h1>
          <p>BUSINESS INTELLIGENCE SYSTEM</p>

          <form onSubmit={handleLogin}>
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            {error && <p className="login-error">{error}</p>}

            <button type="submit">LOGIN</button>
          </form>

          <button
            className="sound-button"
            type="button"
            onClick={() => setSoundOn(!soundOn)}
          >
            {soundOn ? 'Turn Sound Off' : 'Turn Sound On'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
