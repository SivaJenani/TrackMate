'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { trackMateSiteOrigin } from '@/lib/supabase/site-origin';
import { isAdminSlug, ownerPasswordSession } from './server';
import { adminEmailDeadline, markAdminFactorVerified } from './step-up';
import { authenticatorKey, authRpc, backupCodes, factorState, makeSetup, recoveryProof, renderSetup, verifyStep } from './authenticator';

export type FactorForm = {
  message?: string;
  qr?: string;
  manualKey?: string;
  backup?: string[];
};

export async function authenticatorAction(slug:string, _prev: FactorForm, form:FormData):Promise<FactorForm> {
  const origin = trackMateSiteOrigin();
  const key = authenticatorKey();
  if (!isAdminSlug(slug) || !key || !origin || (await headers()).get('origin')!==origin) return {message:'Verification is unavailable.'};
  const session = await ownerPasswordSession(await createServerSupabaseClient());
  const deadline = session && await adminEmailDeadline(session);
  if (!session || !deadline) return {message:'Your email verification expired. Reload and request a fresh code.'};
  const state = await factorState(session);
  if (!state) return {message:'Verification is temporarily unavailable.'};
  const action = form.get('action');
  const code = String(form.get('code') || '').trim();
  const backup = /^[0-9A-Fa-f]{5}(?:-?[0-9A-Fa-f]{5}){3}$/.test(code);
  const error = 'That code did not work. Check the current code and try again.';
  if (action === 'begin' || action === 'resume' || action === 'recover') {
    const recovery = action === 'recover';
    if (action === 'resume' && state.setup) return renderSetup(key,session.userId,state.setup);
    if (state.factor && (!recovery || !backup)) return {message:'Enter a saved backup code to set up a replacement phone.'};
    if (!state.factor && recovery) return {message:'No authenticator is set up yet.'};
    if (!(await authRpc<boolean>('attempt',{p_user:session.userId}))) return {message:'Too many tries. Wait 10 minutes and start again.'};
    const setup = makeSetup(key,session.userId);
    const proof = state.factor ? recoveryProof(key,session.userId,state.factor.factorId,code) : null;
    const created = await authRpc<boolean>('setup',{p_user:session.userId,p_session:session.sessionId,p_setup:setup.id,p_encrypted:setup.encrypted,p_recovery_proof:proof});
    if (!created) return {message:'Could not start setup. Check your backup code and try again.'};
    return renderSetup(key,session.userId,{setupId:setup.id,encryptedSeed:setup.encrypted,replacement:recovery});
  }
  if (!/^\d{6}$/.test(code)) return {message:'Enter all six digits.'};
  if (!(await authRpc<boolean>('attempt',{p_user:session.userId}))) return {message:'Too many tries. Wait 10 minutes and start again.'};
  if (action === 'confirm' && state.setup) {
    const {setupId, encryptedSeed} = state.setup;
    const step = verifyStep(key,session.userId,setupId,encryptedSeed,code);
    if (step === null) return {...await renderSetup(key,session.userId,state.setup),message:error};
    const {codes,proofs} = backupCodes(key,session.userId,setupId);
    const ok = await authRpc<boolean>('confirm',{p_user:session.userId,p_session:session.sessionId,p_setup:setupId,p_step:step,p_backup_proofs:proofs});
    return ok ? {backup:codes} : {message:'Setup expired or was already finished. Reload to check.'};
  }
  if (action === 'verify' && state.factor) {
    const {factorId, encryptedSeed} = state.factor;
    const step = verifyStep(key,session.userId,factorId,encryptedSeed,code);
    if (step === null || !(await authRpc<boolean>('accept',{p_user:session.userId,p_factor:factorId,p_step:step}))) return {message:error};
    if (await markAdminFactorVerified(slug,session,deadline,factorId)) redirect(`/${slug}`);
    return {message:'Your email verification expired. Reload and request a fresh code.'};
  }
  return {message:'This verification step expired. Reload and try again.'};
}
