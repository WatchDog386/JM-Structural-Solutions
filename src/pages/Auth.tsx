import { useState, useEffect } from 'react';
import { useSearchParams, Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Wrench, ArrowLeft, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ThemeToggle } from '@/components/ThemeToggle';
import { toast } from '@/hooks/use-toast';
import { Eye, EyeOff } from "lucide-react";

const Auth = () => {
  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState(searchParams.get('mode') || 'signin');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    name: ''
  });
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const { user, profile, signIn, signUp, signInWithGoogle } = useAuth();

  useEffect(() => {
    if (!sessionStorage.getItem('profile_reloaded')) {
      sessionStorage.setItem('profile_reloaded', 'true');
      window.location.reload();
    }
  }, []);

    const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError('');
  setSuccess('');
  setLoading(true);

  try {
    // Sign up validation
    if (mode === 'signup') {
      if (formData.password !== formData.confirmPassword) {
        throw new Error('Passwords do not match');
      }
      if (formData.password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      await signUp(formData.email, formData.password, formData.name);
      setSuccess(
        'Account created successfully! Please check your email to verify your account.'
      );
    }

    // Sign in flow
    if (mode === 'signin') {
      await signIn(formData.email, formData.password);
    }

  } catch (err: any) {
    console.error('Auth error:', err);

    // Default fallback
    let friendlyMessage = 'Something went wrong. Please try again.';
    const msg = (err.message).toLowerCase();

    // Match against common cases
    if (msg.includes('passwords do not match')) {
      friendlyMessage = 'Your passwords do not match.';
      throw new Error(friendlyMessage);
    } else if (msg.includes('at least 6 characters')) {
      friendlyMessage = 'Password must be at least 6 characters long.';
      throw new Error(friendlyMessage);
    } else if (msg.includes('invalid login') || msg.includes('invalid credentials')) {
      friendlyMessage = 'Invalid email or password. Please try again.';
      throw new Error(friendlyMessage);
    } else if (msg.includes('user not found')) {
      friendlyMessage = 'No account found with that email.';
      throw new Error(friendlyMessage);
    } else if (msg.includes('email already in use')) {
      friendlyMessage = 'This email is already registered. Try signing in.';
      throw new Error(friendlyMessage);
    } else if (msg.includes('network')) {
      friendlyMessage = 'Network error. Please check your internet connection.';
      throw new Error(friendlyMessage);
    }

    // Show toast notification
    toast({
      title: 'Authentication Error',
      description: friendlyMessage,
      variant: 'destructive'
    });

    // Show inline error below the header
    setError(friendlyMessage);

  } finally {
    setLoading(false);
  }
};


  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  // Redirect to dashboard if authenticated
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div 
      className="min-h-screen animate-fade-in flex items-center justify-center p-4 smooth-transition relative"
      style={{
        backgroundImage: `url('/log.jpg')`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Dark overlay for better readability */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/70 to-black/80"></div>
      
      {/* Theme Toggle */}
      <div className="fixed top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      {/* Back to Home Button - Moved to top left */}
      <div className="fixed top-4 left-4 z-50">
        <Button onClick={() => navigate("/")} className="inline-flex items-center bg-blue-900/80 backdrop-blur-sm hover:bg-blue-800 text-white border border-blue-700/30 transition-all duration-300 rounded-lg px-4 py-2">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>
      </div>

      <div className="w-full max-w-md z-10">
        {/* Header */}
        <div className="text-center mb-8 fade-in">
            <div className="flex items-center justify-center mb-6">
              <div className="p-3 rounded-xl bg-blue-900/80 backdrop-blur-sm border border-blue-700/30 shadow-2xl">
                <Wrench className="w-10 h-10 text-blue-300" />
              </div>
            <span className="text-3xl font-bold bg-gradient-to-r from-blue-300 to-blue-100 bg-clip-text text-transparent ml-4">Constructly</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            {mode === 'signin' ? 'Welcome Back' : 'Get Started'}
          </h1>
          <p className="text-blue-100/90">
            {mode === 'signin' 
              ? 'Sign in to your construction management account' 
              : 'Create your account and start building quotes'
            }
          </p>
        </div>

        {/* Auth Form */}
        <Card className="bg-blue-900/60 backdrop-blur-lg border border-blue-700/30 rounded-2xl shadow-2xl slide-up">
          <CardHeader className="border-b border-blue-700/30 pb-4">
            <CardTitle className="text-center text-2xl text-white">
              {mode === 'signin' ? 'Sign In' : 'Create Account'}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            {error && (
              <Alert className="mb-4 bg-red-500/20 border-red-400/30 backdrop-blur-sm">
                <AlertDescription className="text-red-100">{error}</AlertDescription>
              </Alert>
            )}
            {success && (
              <Alert className="mb-4 bg-green-500/20 border-green-400/30 backdrop-blur-sm">
                <AlertDescription className="text-green-100">{success}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {mode === 'signup' && (
                <div>
                  <Label htmlFor="name" className="text-blue-100 mb-2 block">Full Name</Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    placeholder="John Doe"
                    className="bg-blue-800/30 border-blue-600/40 text-white placeholder:text-blue-200/50 rounded-xl h-11 focus:border-blue-400"
                  />
                </div>
              )}
              
              <div>
                <Label htmlFor="email" className="text-blue-100 mb-2 block">Email</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  required
                  placeholder="you@example.com"
                  className="bg-blue-800/30 border-blue-600/40 text-white placeholder:text-blue-200/50 rounded-xl h-11 focus:border-blue-400"
                />
              </div>
              
              <div className="relative">
                <Label htmlFor="password" className="text-blue-100 mb-2 block">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleInputChange}
                  required
                  placeholder="••••••••"
                  className="bg-blue-800/30 border-blue-600/40 text-white placeholder:text-blue-200/50 rounded-xl h-11 pr-10 focus:border-blue-400"
                />

                {/* Eye icon toggle */}
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-[38px] text-blue-200/50 hover:text-blue-100 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>  

              {mode === 'signup' && (
                <div className='relative'>
                  <Label htmlFor="confirmPassword" className="text-blue-100 mb-2 block">Confirm Password</Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    required
                    placeholder="••••••••"
                    className="bg-blue-800/30 border-blue-600/40 text-white placeholder:text-blue-200/50 rounded-xl h-11 pr-10 focus:border-blue-400"
                  />
                  {/* Eye icon toggle */}
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-[38px] text-blue-200/50 hover:text-blue-100 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
                </div>
              )}

              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-blue-600 to-blue-800 hover:from-blue-500 hover:to-blue-700 text-white rounded-xl h-11 font-medium text-base shadow-lg hover:shadow-xl transition-all duration-300 border-0"
                disabled={loading}
              >
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </Button>
            </form>
            
              <div className="my-5 relative text-center">
                <span className="absolute left-0 top-1/2 w-full border-t border-blue-700/30"></span>
                <span className="relative bg-transparent px-3 text-sm text-blue-200/70">
                  OR
                </span>
              </div>

              <Button
                type="button"
                onClick={signInWithGoogle}
                className="w-full bg-blue-800/40 hover:bg-blue-700/50 text-white border border-blue-600/40 rounded-xl h-11 font-medium shadow-md transition-all flex items-center justify-center gap-3"
                disabled={loading}
              >
                <img src="https://www.svgrepo.com/show/355037/google.svg" alt="Google" className="w-5 h-5" />
                Continue with Google
              </Button>


            <div className="mt-6 text-center">
              <p className="text-blue-200/70">
                {mode === 'signin' ? "Don't have an account? " : "Already have an account? "}
                <button
                  onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}
                  className="text-blue-300 font-medium hover:text-white transition-colors"
                  disabled={loading}
                >
                  {mode === 'signin' ? 'Sign up' : 'Sign in'}
                </button>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Auth;