import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { adminService, ownerPasswordSession, isAdminSlug } from '@/lib/admin/server';
import { type AdminReport, reportFilters } from '@/lib/admin/report';
import AdminPanel from '@/components/admin/AdminPanel';
import AdminAuthenticatorGate from '@/components/admin/AdminAuthenticatorGate';
import { authenticatorKey, factorState } from '@/lib/admin/authenticator';
import AdminEmailGate from '@/components/admin/AdminEmailGate';
import ExpiringAdmin from '@/components/admin/ExpiringAdmin';
import { adminEmailDeadline, adminFactorVerified, stepUpSecret } from '@/lib/admin/step-up';

export const dynamic = 'force-dynamic';

type RouteProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[]; q?: string | string[] }>;
};

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  if (!isAdminSlug((await params).slug)) return {};
  return { robots: { index: false, follow: false }, referrer: 'no-referrer' };
}

export default async function AdminPage({ params, searchParams }: RouteProps) {
  const { slug } = await params;
  if (!isAdminSlug(slug)) notFound();
  const supabase = await createServerSupabaseClient();
  const session = await ownerPasswordSession(supabase);
  if (!session || !stepUpSecret() || !authenticatorKey()) notFound();
  const deadline = await adminEmailDeadline(session);
  if (!deadline) return <AdminEmailGate slug={slug} />;
  const factor = await factorState(session);
  if (!factor) return <main className="min-h-screen bg-[#090D19] px-6 py-16 text-[#edf2f8]"><h1 className="text-2xl font-semibold">Admin verification unavailable</h1><p className="mt-2 text-sm text-[#a6b2c5]">Try again in a moment. No account data has been loaded.</p></main>;
  if (!factor.factor || !(await adminFactorVerified(session, deadline, factor.factor.factorId))) return <AdminAuthenticatorGate slug={slug} enrolled={!!factor.factor} pending={!!factor.setup} />;
  const { page, q } = reportFilters(await searchParams);
  const service = adminService();
  const result = service && await service.rpc('trackmate_admin_report', { p_page: page, p_search: q });
  if (!result?.data || result.error) return <main className="min-h-screen bg-[#090D19] px-6 py-16 text-[#edf2f8]"><h1 className="text-2xl font-semibold">Admin report unavailable</h1><p className="mt-2 text-sm text-[#a6b2c5]">No account data could be loaded. Try again in a moment.</p></main>;
  return <ExpiringAdmin deadline={deadline}><AdminPanel adminPath={`/${slug}`} report={result.data as AdminReport} query={q} page={page} analytics={process.env.NEXT_PUBLIC_TRACKMATE_ANALYTICS === 'true'} /></ExpiringAdmin>;
}
