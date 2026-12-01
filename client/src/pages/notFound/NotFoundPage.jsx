import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import Button from '../../components/common/Button';

export const NotFoundPage = () => {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="text-center max-w-md">
        <h1 className="text-7xl font-extrabold text-brand-600 tracking-tight">404</h1>
        <h2 className="text-xl font-bold text-slate-900 mt-4">Page Not Found</h2>
        <p className="text-xs text-slate-500 mt-2 mb-6">
          The requested page does not exist or has been moved to another section.
        </p>
        <Link to="/dashboard">
          <Button variant="primary" icon={Home}>
            Back to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
};

export default NotFoundPage;
