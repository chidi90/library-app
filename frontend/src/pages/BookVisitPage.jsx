import { CalendarDays } from 'lucide-react';
import PagePlaceholder from '../components/PagePlaceholder';

/*
  BookVisitPage.jsx — the Book a Visit route (/book-visit), protected.
  This page will use the visits API: availability per slot, booking,
  and cancelling a booked visit.
*/
export default function BookVisitPage() {
  return (
    <PagePlaceholder
      eyebrow="Book a Visit · Next module"
      title="Reserve a Seat in the Reading Room"
      description="Pick a date up to 30 days ahead, choose a two-hour time slot, and optionally link a book you want to study while you are here."
      icon={CalendarDays}
      accent="forest"
      planned={[
        'See seats left for each of the 4 daily slots',
        'Choose a date up to 30 days ahead',
        'Link a catalog resource to your visit',
        'Cancel a booked visit',
      ]}
      action={{ label: 'Back to Home', to: '/' }}
    />
  );
}
