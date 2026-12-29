import { Session } from '../lib/index.js';
import * as store from './store.js';
import ora from 'ora';

export function auth(clientId: string | undefined, clientSecret: string | undefined) {
  if (!clientId || !clientSecret) {
    ora().fail("L'authentification nécessite un client_id et un client_secret");
    ora().info('Rendez-vous sur https://www.v2.myelectricaldata.fr (page "Mon compte")');
    throw new Error();
  }

  store.saveClientId(clientId);
  store.saveClientSecret(clientSecret);
  store.clearToken();

  new Session(clientId, clientSecret);

  ora().succeed('Token sauvegardé avec succès');
}
export function getSession({ clientId, clientSecret, prm }: {
  clientId?: string;
  clientSecret?: string;
  prm?: string;
}): Session {
  clientId = clientId || store.getClientId();
  clientSecret = clientSecret || store.getClientSecret();

  if (!clientId || !clientSecret) {
    ora().fail("Vous n'avez aucun identifiant enregistré");
    ora().info("Lancez 'linky auth' ou renseignez --client-id et --client-secret");
    throw new Error();
  }

  return new Session(clientId, clientSecret, prm);
}