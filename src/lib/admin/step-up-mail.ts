import 'server-only';

export async function sendAdminCode(email: string, code: string): Promise<boolean> {
  const key = process.env.BREVO_API_KEY;
  const sender = process.env.BREVO_SENDER_EMAIL;
  if (!key || !sender) return false;
  const text = `Your TrackMate admin code is ${code}. It expires in 10 minutes and can only be used once. If you didn’t request it, you can ignore this email. Do not share this code.`;
  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      redirect: 'error',
      headers: { 'api-key': key, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ sender: { name: 'TrackMate', email: sender }, to: [{ email }], subject: 'Your TrackMate admin code', textContent: text }),
      cache: 'no-store', signal: AbortSignal.timeout(8000),
    });
    return response.ok;
  } catch { return false; }
}
