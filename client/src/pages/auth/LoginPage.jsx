import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useLocation } from 'react-router-dom';
import { GraduationCap, Mail, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { loginSchema } from '../../schemas/authSchema';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

export const LoginPage = () => {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: ''
    }
  });

  const onSubmit = async (data) => {
    try {
      setSubmitting(true);
      await login(data);
      toast.success('Welcome back! Logged in successfully.');
      const from = location.state?.from?.pathname || '/dashboard';
      navigate(from, { replace: true });
    } catch (error) {
      const message =
        error.response?.data?.message || 'Login failed. Please check your credentials.';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFillDemoAdmin = () => {
    setValue('email', 'admin@schoolerp.com', { shouldValidate: true });
    setValue('password', 'Admin@123456', { shouldValidate: true });
    toast.info('Default admin credentials filled.');
  };

  return (
    <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-2xl border border-slate-100">
      {/* Header */}
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-14 h-14 rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-lg shadow-brand-500/30 mb-4">
          <GraduationCap className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Welcome to EduManage</h1>
        <p className="text-xs text-slate-500 mt-1.5">
          Sign in to access the School ERP Administration Portal
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label="Email Address"
          type="email"
          placeholder="admin@schoolerp.com"
          icon={Mail}
          error={errors.email?.message}
          required
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="••••••••"
          icon={Lock}
          error={errors.password?.message}
          required
          {...register('password')}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full mt-2"
          isLoading={submitting}
          icon={ArrowRight}
        >
          Sign In to Portal
        </Button>
      </form>

      {/* Demo Credentials Quick Fill */}
      <div className="mt-8 pt-6 border-t border-slate-100">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
          <span>Phase 1 Initial Admin:</span>
          <button
            type="button"
            onClick={handleFillDemoAdmin}
            className="text-brand-600 hover:text-brand-700 font-semibold cursor-pointer"
          >
            Auto Fill
          </button>
        </div>
        <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 font-mono space-y-1">
          <div><span className="text-slate-400">Email:</span> admin@schoolerp.com</div>
          <div><span className="text-slate-400">Pass:</span> Admin@123456</div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
