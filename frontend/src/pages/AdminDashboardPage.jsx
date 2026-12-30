import { ShieldCheck } from 'lucide-react';
import PagePlaceholder from '../components/PagePlaceholder';

/*
  AdminDashboardPage.jsx — the Dashboard route (/admin), guarded by AdminRoute
  and by the backend (protect + authorize('admin')).
  The live statistics and management tables arrive in a later module.
*/
export default function AdminDashboardPage() {
  return (
    <PagePlaceholder
      eyebrow="Staff Area · Next module"
      title="Admin Dashboard"
      description="The librarian's desk. This page will show live library numbers and the tools to manage books, loans, visits and members."
      icon={ShieldCheck}
      accent="forest"
      planned={[
        'Live stats: resources, members, loans and today’s visits',
        'Approve, reject, lend and receive loans',
        'Add, edit, publish and delete resources',
        'Activate users and change roles',
      ]}
      action={{ label: 'Back to Home', to: '/' }}
    />
  );
}
