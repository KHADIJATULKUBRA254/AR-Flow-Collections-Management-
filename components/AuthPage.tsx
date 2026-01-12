import React, { useState } from 'react';
import { auth } from '../services/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { Card, Button, Input, Select } from './UIComponents';
import { ShieldCheck, LogIn, UserPlus, AlertCircle } from 'lucide-react';

const AuthPage: React.FC = () => {
  const { setUserRole } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.ADMIN);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        // Save the selected role to the database
        await setUserRole(userCredential.user.uid, selectedRole);
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/invalid-credential') {
        setError('Invalid email or password.');
      } else if (err.code === 'auth/email-already-in-use') {
        setError('Email is already in use.');
      } else if (err.code === 'auth/weak-password') {
        setError('Password should be at least 6 characters.');
      } else {
        setError('Authentication failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="mx-auto w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-white mb-4 shadow-lg shadow-indigo-200">
            <ShieldCheck size={24} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">AR Flow</h1>
          <p className="text-slate-500 mt-2">Collections Management System</p>
        </div>

        <Card className="shadow-xl border-0">
          <div className="text-center border-b border-slate-100 pb-4 mb-6">
            <h2 className="text-xl font-semibold text-slate-800">
              {isLogin ? 'Sign In to your account' : 'Create a new account'}
            </h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-md text-sm flex items-center gap-2">
                <AlertCircle size={16} />
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
              <Input 
                type="email" 
                required 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <Input 
                type="password" 
                required 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
              />
            </div>

            {!isLogin && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Select Role</label>
                <Select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value as UserRole)}>
                  <option value={UserRole.ADMIN}>Admin (Full Access)</option>
                  <option value={UserRole.AGENT}>Collections Agent (Edit Invoices)</option>
                  <option value={UserRole.VIEWER}>Auditor (View Only)</option>
                </Select>
                <p className="text-xs text-slate-500 mt-1">Select a role to simulate permissions for this demo.</p>
              </div>
            )}

            <Button 
              type="submit" 
              className="w-full mt-4" 
              disabled={loading}
            >
              {loading ? 'Processing...' : (
                <span className="flex items-center gap-2">
                  {isLogin ? <LogIn size={18} /> : <UserPlus size={18} />}
                  {isLogin ? 'Sign In' : 'Create Account'}
                </span>
              )}
            </Button>
          </form>

          <div className="mt-6 text-center text-sm">
            <span className="text-slate-500">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
            </span>
            <button 
              onClick={() => { setIsLogin(!isLogin); setError(''); }}
              className="text-indigo-600 font-medium hover:text-indigo-800 transition-colors"
            >
              {isLogin ? 'Sign Up' : 'Log In'}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AuthPage;