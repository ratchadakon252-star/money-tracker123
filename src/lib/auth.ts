import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { firebaseAuth } from './firebase';

const google = () => {
  const p = new GoogleAuthProvider();
  p.setCustomParameters({ prompt: 'select_account' });
  return p;
};

export async function signInGoogle(): Promise<void> {
  try {
    await signInWithPopup(firebaseAuth(), google());
  } catch (e) {
    const blocked =
      codeOf(e) === 'auth/popup-blocked' || codeOf(e) === 'auth/operation-not-supported-in-this-environment';
    // Inside AI Studio's preview frame a redirect cannot work either: the app must open in its own tab.
    if (blocked && inFrame()) throw Object.assign(new Error('open-new-tab'), { code: 'app/open-new-tab' });
    // Installed apps on phones often block popups. A full-page redirect always works there.
    if (blocked) {
      await signInWithRedirect(firebaseAuth(), google());
      return;
    }
    throw e;
  }
}

export async function signInEmail(email: string, password: string): Promise<void> {
  await signInWithEmailAndPassword(firebaseAuth(), email.trim(), password);
}

export async function signUpEmail(name: string, email: string, password: string): Promise<void> {
  const cred = await createUserWithEmailAndPassword(firebaseAuth(), email.trim(), password);
  if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() });
}

export async function resetPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(firebaseAuth(), email.trim());
}

export async function signOut(): Promise<void> {
  await fbSignOut(firebaseAuth());
}

export function usesPassword(user: User): boolean {
  return user.providerData.some((p) => p.providerId === 'password');
}

/** Firebase only lets you delete an account right after signing in, so we ask again first. */
export async function confirmIdentity(user: User, password?: string): Promise<void> {
  if (usesPassword(user)) {
    if (!user.email || !password) throw new Error('missing-password');
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else {
    await reauthenticateWithPopup(user, google());
  }
}

export async function deleteAccount(user: User): Promise<void> {
  await deleteUser(user);
}

/**
 * True inside the installed Android app (Capacitor) or Windows app (Tauri).
 * Google's sign-in window cannot report back there, so only email sign-in is offered.
 */
export function inNativeShell(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean }; __TAURI_INTERNALS__?: unknown };
  return Boolean(w.Capacitor?.isNativePlatform?.()) || w.__TAURI_INTERNALS__ !== undefined || location.hostname === 'tauri.localhost';
}

export function inFrame(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function codeOf(e: unknown): string {
  return typeof e === 'object' && e !== null && 'code' in e ? String((e as { code: unknown }).code) : '';
}

const MESSAGES: Record<string, string> = {
  'auth/invalid-email': 'อีเมลไม่ถูกต้อง',
  'auth/invalid-credential': 'อีเมลหรือรหัสผ่านไม่ถูก',
  'auth/wrong-password': 'อีเมลหรือรหัสผ่านไม่ถูก',
  'auth/user-not-found': 'อีเมลหรือรหัสผ่านไม่ถูก',
  'auth/email-already-in-use': 'อีเมลนี้มีบัญชีแล้ว ลองเข้าระบบแทน',
  'auth/weak-password': 'รหัสผ่านต้องยาวอย่างน้อย 8 ตัว',
  'auth/too-many-requests': 'ลองหลายครั้งเกินไป รอสักครู่แล้วลองใหม่',
  'auth/network-request-failed': 'ไม่มีเน็ต ลองใหม่อีกครั้ง',
  'auth/popup-closed-by-user': 'ปิดหน้าต่างก่อนเข้าระบบเสร็จ',
  'auth/cancelled-popup-request': 'ปิดหน้าต่างก่อนเข้าระบบเสร็จ',
  'auth/requires-recent-login': 'ต้องเข้าระบบใหม่ก่อน แล้วลองอีกครั้ง',
  'auth/user-mismatch': 'ต้องใช้บัญชีเดิมที่เข้าอยู่',
  'auth/unauthorized-domain': 'เว็บนี้ยังไม่ได้รับอนุญาต ให้เพิ่มโดเมนใน Firebase > Authentication > Settings',
  'auth/operation-not-allowed': 'ยังไม่ได้เปิดวิธีเข้าระบบนี้ใน Firebase > Authentication',
  'app/open-new-tab': 'หน้าพรีวิวเปิดหน้าต่าง Google ไม่ได้ ให้กดเปิดแอปในแท็บใหม่ก่อน',
};

export function authMessage(e: unknown): string {
  return MESSAGES[codeOf(e)] ?? 'มีบางอย่างผิดพลาด ลองใหม่อีกครั้ง';
}
