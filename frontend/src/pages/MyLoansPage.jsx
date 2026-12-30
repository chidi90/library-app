import { BookMarked } from 'lucide-react';
import PagePlaceholder from '../components/PagePlaceholder';
import { useAuth } from '../context/AuthContext';

/*
  MyLoansPage.jsx — the My Loans route (/loans), protected by ProtectedRoute.
  The full borrowing history and cancel button arrive in a later module.
*/
export default function MyLoansPage() {
  const { user } = useAuth();

  return (
    <PagePlaceholder
      eyebrow="My Loans · Next module"
      title="Your Borrowing Slip"
      description={`Hello ${user?.name?.split(' ')[0] || 'reader'} — this page will show every book you have requested or borrowed, with clear status labels and due dates.`}
      icon={BookMarked}
      accent="gold"
      planned={[
        'Active loans with Pending, Approved and Borrowed labels',
        'Due dates and an overdue warning',
        'Cancel a Pending request',
        'Full borrowing history',
      ]}
      action={{ label: 'Browse the Catalog', to: '/resources' }}
    />
  );
}
