import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

type Session = { userId: string; sessionId: string };
const UNLOCK_SECONDS = 10 * 60;
const AUTHENTICATOR_COOKIE = 'trackmate-admin-authenticator';

export function stepUpSecret() {
  const key = process.env.TRACKMATE_ADMIN_OTP_SECRET;
  return key && key.length >= 32 ? key : null;
}

function factorProof(key: string, session: Session, deadline: number, factorId: string) {
  return createHmac('sha256', key).update(`admin-authenticator-only-v2:${session.userId}:${session.sessionId}:${deadline}:${factorId}`).digest('hex');
}

export async function adminFactorDeadline(session: Session, factorId: string): Promise<number | null> {
  const key = stepUpSecret();
  const raw = (await cookies()).get(AUTHENTICATOR_COOKIE)?.value;
  if (!key || !raw || !/^\d{10}\.[a-f0-9]{64}$/.test(raw)) return null;
  const [deadlineString, proof] = raw.split('.');
  const deadline = Number(deadlineString);
  const remaining = deadline - Math.floor(Date.now()/1000);
  if (remaining <= 0 || remaining > UNLOCK_SECONDS) return null;
  return timingSafeEqual(Buffer.from(proof,'hex'),Buffer.from(factorProof(key,session,deadline,factorId),'hex')) ? deadline : null;
}

export async function markAdminFactorVerified(slug: string, session: Session, factorId: string) {
  const key = stepUpSecret();
  if (!key) return false;
  const deadline = Math.floor(Date.now()/1000) + UNLOCK_SECONDS;
  (await cookies()).set(AUTHENTICATOR_COOKIE,`${deadline}.${factorProof(key,session,deadline,factorId)}`,{
    path:`/${slug}`, secure:process.env.NODE_ENV==='production', sameSite:'strict', httpOnly:true, maxAge:UNLOCK_SECONDS,
  });
  return true;
}

export async function clearAdminUnlock(slug: string) {
  const jar = await cookies();
  for (const name of ['trackmate-admin-unlock', AUTHENTICATOR_COOKIE]) jar.set(name, '', {
    path: `/${slug}`, expires: new Date(0), secure: process.env.NODE_ENV === 'production', sameSite: 'strict', httpOnly: true,
  });
}
