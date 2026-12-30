import { UserRound } from 'lucide-react';
import PagePlaceholder from '../components/PagePlaceholder';
import { useAuth } from '../context/AuthContext';

/*
  ProfilePage.jsx — the My Profile route (/profile), protected.
  Module 7 shows who is logged in. Editing name and phone arrives later.
*/
export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <PagePlaceholder
      eyebrow="My Account · Next module"
      title="Your Library Profile"
      description={`Signed in as ${user?.email || 'a library member'}. This page will let you update your details and see your account at a glance.`}
      icon={UserRound}
      accent="purple"
      planned={[
        'Update your name and phone number',
        'See your role and account status',
        'Quick links to loans and visits',
        'Sign out from any device',
      ]}
      action={{ label: 'Back to Home', to: '/' }}
    />
  );
}
