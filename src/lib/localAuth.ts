import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { cookies } from 'next/headers';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

interface StoredUser extends AuthUser {
  passwordHash: string;
  salt: string;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const SESSION_COOKIE = 'recetas_session';
const SESSION_SECRET =
  process.env.AUTH_SECRET || 'recetas-local-dev-secret-change-in-prod';

async function readUsers(): Promise<StoredUser[]> {
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeUsers(users: StoredUser[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf-8');
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function signToken(payload: AuthUser): string {
  const data = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(data)
    .digest('base64url');
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(data, 'base64url').toString('utf-8')) as AuthUser;
  } catch {
    return null;
  }
}

export async function registerLocalUser(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ user?: AuthUser; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const name = params.name.trim();
  const password = params.password;

  if (!name || !email || password.length < 6) {
    return {
      error: 'Completá tu nombre, email válido y una contraseña de al menos 6 caracteres.',
    };
  }

  const users = await readUsers();
  if (users.some((u) => u.email === email)) {
    return { error: 'Ya existe una cuenta registrada con ese email.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const newUser: StoredUser = {
    id: `usr-${crypto.randomUUID()}`,
    name,
    email,
    salt,
    passwordHash: hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };

  await writeUsers([...users, newUser]);

  return {
    user: { id: newUser.id, email: newUser.email, name: newUser.name },
  };
}

export async function loginLocalUser(params: {
  email: string;
  password: string;
}): Promise<{ user?: AuthUser; error?: string }> {
  const email = params.email.trim().toLowerCase();
  const users = await readUsers();
  const found = users.find((u) => u.email === email);
  if (!found) {
    return { error: 'Email o contraseña incorrectos.' };
  }

  const computed = hashPassword(params.password, found.salt);
  if (
    !crypto.timingSafeEqual(
      Buffer.from(computed, 'hex'),
      Buffer.from(found.passwordHash, 'hex')
    )
  ) {
    return { error: 'Email o contraseña incorrectos.' };
  }

  return {
    user: { id: found.id, email: found.email, name: found.name },
  };
}

export async function setSessionCookie(user: AuthUser): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, signToken(user), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getLocalSessionUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifyToken(token);
}
