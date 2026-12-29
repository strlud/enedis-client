import Conf from 'conf';
import { pkg } from './pkg.js';

const CLIENT_ID = 'clientId';
const CLIENT_SECRET = 'clientSecret';
const TOKEN = 'token';
const TOKEN_EXPIRY = 'tokenExpiry';
const TOKEN_CLIENT_ID = 'tokenClientId';

const store = new Conf({
  projectName: 'linky',
  projectVersion: pkg.version,
  migrations: {
    '>=2.0.0': (store: any) => { store.clear(); },
  },
});

export function getClientId() {
  return store.get(CLIENT_ID, undefined) as string | undefined;
}

export function saveClientId(clientId: string) {
  return store.set(CLIENT_ID, clientId);
}

export function getClientSecret() {
  return store.get(CLIENT_SECRET, undefined) as string | undefined;
}

export function saveClientSecret(clientSecret: string) {
  return store.set(CLIENT_SECRET, clientSecret);
}

export function getToken(): { token: string; expiry: number; clientId: string } | null {
  const token = store.get(TOKEN, undefined) as string | undefined;
  const expiry = store.get(TOKEN_EXPIRY, 0) as number;
  const clientId = store.get(TOKEN_CLIENT_ID, undefined) as string | undefined;

  if (!token || !expiry || !clientId || Date.now() >= expiry) {
    return null;
  }

  return { token, expiry, clientId };
}

export function saveToken(token: string, expiry: number, clientId: string) {
  store.set(TOKEN, token);
  store.set(TOKEN_EXPIRY, expiry);
  store.set(TOKEN_CLIENT_ID, clientId);
}

export function clearToken() {
  store.delete(TOKEN);
  store.delete(TOKEN_EXPIRY);
  store.delete(TOKEN_CLIENT_ID);
}