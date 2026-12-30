import { BookOpen } from 'lucide-react';
import PagePlaceholder from '../components/PagePlaceholder';

/*
  ResourcesPage.jsx — the Catalog route (/resources).
  Module 7 shows a clean placeholder card. The real search, filters and
  "Request loan" buttons arrive in the next module.
*/
export default function ResourcesPage() {
  return (
    <PagePlaceholder
      eyebrow="Catalog · Next module"
      title="Explore the Library Catalog"
      description="Search every published book, filter by category, see how many copies are on the shelf, and request a loan straight from your account."
      icon={BookOpen}
      accent="purple"
      planned={[
        'Search by title or author',
        'Filter by category and availability',
        'See copies on the shelf before borrowing',
        'Request a loan with one click',
      ]}
      action={{ label: 'Back to Home', to: '/' }}
    />
  );
}
