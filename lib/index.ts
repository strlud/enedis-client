import axios, { AxiosError } from 'axios';
import * as store from '../bin/store.js';

const API_HOST = 'https://www.v2.myelectricaldata.fr/api';
const TOKEN_URL = 'https://www.v2.myelectricaldata.fr/api/accounts/token';

// export enum DataType {
//   daily_consumption = 'daily_consumption',
//   consumption_load_curve = 'consumption_load_curve',
//   consumption_max_power = 'consumption_max_power',
//   daily_production = 'daily_production',
//   production_load_curve = 'production_load_curve',
// }

export enum DataType {
  daily_consumption = 'consumption/detail',
  consumption_load_curve = 'consumption/detail/batch',
  daily_production = 'production/detail',
  production_load_curve = 'production/detail/batch',
}

export type APIResponse = {
  idPrm: string;
  etapeMetier: string;
  periode: {
    dateDebut: string;
    dateFin: string;
  };
  typeValeur: string;
  modeCalcul: string;
  pas: string;
  grandeur: Array<{
    grandeurMetier: string;
    grandeurPhysique: string;
    unite: string;
    points: Array<{ v: string | null; d: string }>;
    calendrier: unknown[];
  }>;
  contexte: unknown[];
};

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

export class APIError extends Error {
  constructor(public err: AxiosError, public code: string, public response: any) {
    super('MyElectricalData API a répondu avec une erreur');
  }

  toString() {
    return (
      `MyElectricalData API a répondu avec une erreur\nCode: ${this.code}\nRéponse : ` +
      JSON.stringify(this.response, null, 4)
    );
  }
}

export class Session {
  private accessToken: string | null = null;
  private tokenExpiry = 0;
  public userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0';

  constructor(private clientId: string, private clientSecret: string, private prm?: string) {}

  private authenticate(): Promise<string> {
    if (this.accessToken && Date.now() < this.tokenExpiry) {
      return Promise.resolve(this.accessToken);
    }

    const params = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret,
    });

    return axios
      .post<TokenResponse>(TOKEN_URL, params, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
      .then((res) => {
        const token = res.data.access_token;
        // Decoder JWT pour l'expiry
        const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
        const expiresIn = decoded.exp - Math.floor(Date.now() / 1000);
        store.saveToken(token, Date.now() + (expiresIn - 60) * 1000, this.clientId);
        return token;
      })
      .catch((err) => {
        if (err.response) {
          throw new APIError(err, err.response.status, err.response.data);
        }
        throw new Error(`Impossible d'authentifier: ${err.message}`);
      });
  }

  async getDailyConsumption(start: string, end: string): Promise<APIResponse> {
    return this.callApi(DataType.daily_consumption, start, end);
  }

  async getLoadCurve(start: string, end: string): Promise<APIResponse> {
    return this.callApi(DataType.consumption_load_curve, start, end);
  }

  async getDailyProduction(start: string, end: string): Promise<APIResponse> {
    return this.callApi(DataType.daily_production, start, end);
  }

  async getProductionLoadCurve(start: string, end: string): Promise<APIResponse> {
    return this.callApi(DataType.production_load_curve, start, end);
  }

  private async callApi<T>(
    type: DataType,
    start: string,
    end: string,
    optionalParams: { mesuresPas?: string; grandeurPhysique?: string } = {}
  ): Promise<T> {
    if (!this.prm) {
      return Promise.reject(new Error('PRM/PDL non fourni'));
    }

    const url = `${API_HOST}/enedis/${type}/${this.prm}`;
    const params = new URLSearchParams({ start, end });

    if (optionalParams.mesuresPas) {
      params.set('mesuresPas', optionalParams.mesuresPas);
    }
    if (optionalParams.grandeurPhysique) {
      params.set('grandeurPhysique', optionalParams.grandeurPhysique);
    }

    return this.authenticate()
      .then((token) =>
        axios.get<T>(url, {
          params,
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
            'X-MED-Format': '2026',
            'User-Agent': this.userAgent,
          },
        })
      )
      .then((res: any) => {
      // Unwrap l'enveloppe v2 {success, data, error}
        const envelope = res.data;
        if (envelope.success === false) {
          throw new Error(`API error: ${JSON.stringify(envelope.error)}`);
        }
        return envelope.data;
      })
      .catch((err) => {
        if (err.response) {
          throw new APIError(err, err.response.status, err.response.data);
        }
        if (err.request) {
          throw new Error(`Aucune réponse de MyElectricalData\nRequête : ` + JSON.stringify(err.request, null, 4));
        }
        throw new Error(`Impossible d'appeler MyElectricalData\nErreur : ${err.message}`);
      });
  }
}
