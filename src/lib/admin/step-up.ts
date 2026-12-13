import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { adminService } from './server';

type Session = { userId: string; sessionId: string };
export const UNLOCK_SECONDS = 10 * 60;
const COOKIE = 'trackmate-admin-unlock';
const AUTHENTICATOR_COOKIE = 'trackmate-admin-authenticator';

export function stepUpSecret() {
  const key = process.env.TRACKMATE_ADMIN_OTP_SECRET;
  return key && key.length >= 32 ? key : null;
}

function signature(key: string, session: Session, deadline: string): string {
  return createHmac('sha256', key).update(`admin-email-v1:${session.userId}:${session.sessionId}:${deadline}`).digest('hex');
}

export async function adminEmailDeadline(session: Session) {
  const key = stepUpSecret();
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!key || !raw || !/^\d{10}\.[a-f0-9]{64}$/.test(raw)) return null;
  const [deadline, proof] = raw.split('.');
  const remaining = Number(deadline) - Math.floor(Date.now() / 1000);
  if (remaining <= 0 || remaining > UNLOCK_SECONDS) return null;
  if (!timingSafeEqual(Buffer.from(proof, 'hex'), Buffer.from(signature(key, session, deadline), 'hex'))) return null;
  return Number(deadline);
}

function factorProof(key: string, session: Session, deadline: number, factorId: string) {
  return createHmac('sha256', key).update(`admin-factor-v1:${session.userId}:${session.sessionId}:${deadline}:${factorId}`).digest('hex');
}

export async function adminFactorVerified(session: Session, deadline: number, factorId: string) {
  const key = stepUpSecret();
  const raw = (await cookies()).get(AUTHENTICATOR_COOKIE)?.value;
  return !!key && !!raw && /^[a-f0-9]{64}$/.test(raw) &&
    timingSafeEqual(Buffer.from(raw, 'hex'), Buffer.from(factorProof(key,session,deadline,factorId),'hex'));
}

export async function markAdminFactorVerified(slug: string,session: Session,deadline: number,factorId: string) {
  const key = stepUpSecret();
  const remaining = deadline - Math.floor(Date.now()/1000);
  if (!key || remaining <= 0 || remaining > UNLOCK_SECONDS) return false;
  (await cookies()).set(AUTHENTICATOR_COOKIE,factorProof(key,session,deadline,factorId),{
    path:`/${slug}`,secure:process.env.NODE_ENV==='production',sameSite:'strict',httpOnly:true,maxAge:remaining,
  });
  return true;
}

export async function markAdminEmailVerified(slug: string, session: Session) {
  const key = stepUpSecret();
  if (!key) return false;
  const deadline = String(Math.floor(Date.now() / 1000) + UNLOCK_SECONDS);
  (await cookies()).set(COOKIE, `${deadline}.${signature(key, session, deadline)}`, {
    path: `/${slug}`, maxAge: UNLOCK_SECONDS, secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict', httpOnly: true,
  });
  return true;
}

export async function updateChallenge(session: Session, action: 'send' | 'verify' | 'cancel', code: string) {
  try {
    const key = stepUpSecret();
    const service = adminService();
    if (!key || !service) return false;
    const proof = createHmac('sha256', key).update(`admin-otp-v1:${session.userId}:${session.sessionId}:${code}`).digest('hex');
    const { data, error } = await service.rpc('trackmate_admin_email_challenge', {
      p_user: session.userId, p_session: session.sessionId, p_action: action, p_proof: proof,
    });
    return !error && data === true;
  } catch { return false; }
}

export async function clearAdminUnlock(slug: string) {
  const jar = await cookies();
  for (const name of [COOKIE, AUTHENTICATOR_COOKIE]) jar.set(name, '', {
    path: `/${slug}`, expires: new Date(0), secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict', httpOnly: true,
  });
}
