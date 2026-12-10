import { Link, useLocation } from 'react-router-dom';
import { Loader2, Trophy } from 'lucide-react';
import { useAuth } from '../../core/auth/AuthProvider';

export default function AccountMenu() {
  const { profile, loading, profileLoading } = useAuth();
  const location = useLocation();
  const isProfilePage = location.pathname.startsWith('/client/profile');

  if (loading || profileLoading) {
    return (
      <span className="account-loading">
        <Loader2 size={18} className="spin-icon" />
      </span>
    );
  }

  return (
    <Link
      to="/client/profile"
      className={`account-chip${isProfilePage ? ' hide-on-mobile' : ''}`}
    >
      <Trophy size={16} />
      {profile?.nickname ?? '本地学员'}
    </Link>
  );
}
