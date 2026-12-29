import React, { useState } from 'react';
import { adminAuthApi } from '../../api/admin';

export const TwoFactorCard: React.FC = () => {
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [secret, setSecret] = useState('');
  const [msg, setMsg] = useState('');
  const run = async (step: 'setup' | 'enable' | 'disable') => {
    try {
      const res = await adminAuthApi.twoFactor(step, { password, otp });
      if (step === 'setup') setSecret(res.data.secret);
      else { setSecret(''); setOtp(''); }
      setMsg(step === 'setup' ? 'Add this key in Google Authenticator, then enter the code and press Enable.' : `2FA ${step}d.`);
    } catch (e: any) { setMsg(e.message); }
  };
  return (
    <div style={{ padding: 20, border: '1px solid #e5e7eb', borderRadius: 12, display: 'grid', gap: 10, maxWidth: 420 }}>
      <h3>Two-factor authentication</h3>
      <input type="password" placeholder="Current password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button type="button" onClick={() => run('setup')}>Set up 2FA</button>
      {secret && <code style={{ wordBreak: 'break-all' }}>{secret}</code>}
      <input inputMode="numeric" maxLength={6} placeholder="6-digit code" value={otp} onChange={(e) => setOtp(e.target.value)} />
      <button type="button" onClick={() => run('enable')}>Enable</button>
      <button type="button" onClick={() => run('disable')}>Disable</button>
      {msg && <p role="status">{msg}</p>}
    </div>
  );
};
