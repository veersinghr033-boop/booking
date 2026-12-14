import React from 'react'
import { Link } from 'react-router-dom';
import { Building2, ArrowLeft } from 'lucide-react';
import { Button } from 'antd';

export const UnauthorizedPage: React.FC = () => {
    return (
        <div className="min-h-[75vh] flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-6">
                <Building2 className="w-8 h-8" />
            </div>
            <h1 className="text-6xl font-black text-slate-900 tracking-tight">403</h1>
            <h2 className="text-xl font-bold text-slate-800 mt-2">Unauthorized Access</h2>
            <p className="text-slate-500 text-sm max-w-sm mt-2 mb-8">
                You do not have permission to access this page. Please contact the administrator if you believe this is an error.
            </p>
            <Link to="/">
                <Button
                    type="primary"
                    size="large"
                    icon={<ArrowLeft className="w-4 h-4" />}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-700 font-bold"
                >
                    Return to Homepage
                </Button>
            </Link>
        </div>
    )
}


