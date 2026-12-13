import 'server-only';
import { createCipheriv, createDecipheriv, createHmac, randomBytes, randomUUID } from 'node:crypto';
import QRCode from 'qrcode';
import { Secret, TOTP } from 'otpauth';
import { adminService } from './server';

export type OwnerSession = { userId: string; sessionId: string; email: string };
export type FactorState = {
  factor: { factorId: string; encryptedSeed: string } | null;
  setup: { setupId: string; encryptedSeed: string; replacement: boolean } | null;
};
const ns = 'trackmate-admin-v1';

export function authenticatorKey() {
  const raw = process.env.TRACKMATE_ADMIN_TOTP_KEY;
  return raw && /^[0-9a-f]{64}$/i.test(raw) ? Buffer.from(raw,'hex') : null;
}

function bind(userId: string, id: string) {
  return Buffer.from(`${ns}:${userId}:${id}`);
}

function encryptSeed(key: Buffer, userId: string, id: string, seed: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm',key,iv);
  cipher.setAAD(bind(userId,id));
  const encrypted = Buffer.concat([cipher.update(seed,'utf8'),cipher.final()]);
  return [iv,cipher.getAuthTag(),encrypted].map((item)=>item.toString('base64url')).join('.');
}

function decryptSeed(key: Buffer,userId: string,id: string,value: string) {
  const [iv,tag,body] = value.split('.').map((part)=>Buffer.from(part,'base64url'));
  const decipher = createDecipheriv('aes-256-gcm',key,iv);
  decipher.setAAD(bind(userId,id));
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body),decipher.final()]).toString('utf8');
}

function totp(key: Buffer, userId: string, id: string, encrypted: string) {
  return new TOTP({ issuer:'TrackMate', label:'TrackMate Admin', algorithm:'SHA1', digits:6, period:30,
    secret: Secret.fromBase32(decryptSeed(key,userId,id,encrypted)) });
}

export function makeSetup(key: Buffer, userId: string) {
  const id = randomUUID();
  const seed = new Secret({size:20}).base32;
  return {id,encrypted:encryptSeed(key,userId,id,seed)};
}

export async function renderSetup(key: Buffer, userId: string, setup: NonNullable<FactorState['setup']>) {
  const instance = totp(key,userId,setup.setupId,setup.encryptedSeed);
  return { manualKey:instance.secret.base32, qr:await QRCode.toDataURL(instance.toString(),{width:224,margin:3,errorCorrectionLevel:'M'}) };
}

export function verifyStep(key: Buffer, userId: string, id: string, encrypted: string, token: string) {
  try {
    const timestamp = Date.now();
    const delta = totp(key,userId,id,encrypted).validate({ token, window:1, timestamp });
    return delta === null ? null : Math.floor(timestamp/30000)+delta;
  } catch { return null; }
}

export function recoveryProof(key: Buffer, userId: string, factor: string, code: string) {
  return createHmac('sha256',key).update(`backup:${ns}:${userId}:${factor}:${code.replace(/-/g,'').toUpperCase()}`).digest('hex');
}

export function backupCodes(key: Buffer, userId: string, factor: string) {
  const codes = Array.from({length:8},()=>randomBytes(10).toString('hex').toUpperCase().match(/.{5}/g)!.join('-'));
  return {codes, proofs:codes.map((code)=>recoveryProof(key,userId,factor,code))};
}

type RpcValue = string | number | string[] | null;
export async function authRpc<T>(operation: string, args: Record<string,RpcValue>): Promise<T | null> {
  try {
    const service = adminService();
    if (!service) return null;
    const { data, error } = await service.rpc(`trackmate_authenticator_${operation}`,args);
    return error ? null : data as T;
  } catch { return null; }
}

export function factorState(session: OwnerSession) {
  return authRpc<FactorState>('state',{p_user:session.userId,p_session:session.sessionId});
}
