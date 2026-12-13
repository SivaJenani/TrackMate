import { redirect } from 'next/navigation';

// Preserve formerly bookmarked URLs. Settings is the only consent screen.
export default function PrivacyChoicesRedirect() {
  redirect('/settings?section=privacy');
}
