import { redirect } from 'next/navigation';

export default function DashboardRedirect() {
  // Redirect to the default locale
  redirect('/en/dashboard');
}