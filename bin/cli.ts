import meow from 'meow';
import { auth } from './auth.js';
import { type MeteringFlags, type Format, MeteringHandler } from './metering.js';
import chalk from 'chalk';
import ora from 'ora';
import updateNotifier from 'update-notifier';
import dayjs from 'dayjs';
import { pkg } from './pkg.js';

function exit(e: any) {
  if (e.message) {
    ora().fail(e.message);
  }
  process.exitCode = 1;
}

const mainHelp = `
 linky <commande> [options]
Commandes:
  linky auth             Crée une connexion à un compte MyElectricalData.
                         Vos identifiants sont sur https://www.v2.myelectricaldata.fr
  linky daily            Récupère la consommation quotidienne
  linky loadcurve        Récupère la courbe de charge de consommation
  linky dailyprod        Récupère la production quotidienne
  linky loadcurveprod    Récupère la courbe de charge de production

Options:
  linky auth:
    --client-id       Client ID de MyElectricalData
    --client-secret   Client Secret de MyElectricalData

  linky (daily|loadcurve|dailyprod|loadcurveprod):
    --start -s        Date de début (AAAA-MM-JJ). Par défaut: hier
    --end -e          Date de fin (AAAA-MM-JJ). Par défaut: aujourd'hui
    --prm -p          Numéro de PRM/PDL
    --client-id       Client ID (sinon utilise celui enregistré)
    --client-secret   Client Secret (sinon utilise celui enregistré)
    --format -f       Format: pretty, json, csv. Par défaut: pretty
    --quiet -q        N'affiche pas les messages
    --output -o       Fichier de sortie

Exemples:
  linky auth --client-id xxx --client-secret yyy
  linky daily
  linky loadcurve -s 2026-01-01 -e 2026-01-08 --format json
`;

const authCommand = 'auth';
const dailyConsumptionCommand = 'daily';
const dailyProductionCommand = 'dailyprod';
const loadCurveCommand = 'loadcurve';
const loadCurveProductionCommand = 'loadcurveprod';

const today = dayjs().format('YYYY-MM-DD');
const yesterday = dayjs().subtract(1, 'day').format('YYYY-MM-DD');

const cli = meow(mainHelp, {
  importMeta: import.meta,
  description: false,
  flags: {
    prm: { type: 'string', shortFlag: 'p' },
    clientId: { type: 'string' },
    clientSecret: { type: 'string' },
    start: { type: 'string', shortFlag: 's', default: yesterday },
    end: { type: 'string', shortFlag: 'e', default: today },
    output: { type: 'string', shortFlag: 'o' },
    format: { type: 'string', shortFlag: 'f', default: 'pretty' },
    quiet: { type: 'boolean', shortFlag: 'q', default: false },
  },
});

const meteringFlags: MeteringFlags = {
  start: cli.flags.start,
  end: cli.flags.end,
  output: cli.flags.output,
  quiet: cli.flags.quiet,
  format: cli.flags.format as Format,
  prm: cli.flags.prm,
  clientId: cli.flags.clientId,
  clientSecret: cli.flags.clientSecret,
};

const notifier = updateNotifier({ pkg });
notifier.notify({
  message: 'Mise à jour disponible: ' + chalk.dim('{currentVersion}') + ' → ' + chalk.green('{latestVersion}') +
    '\nLancez ' + chalk.cyan('npm i -g linky') + ' pour mettre à jour',
});

switch (cli.input[0]) {
  case authCommand:
    try {
      auth(cli.flags.clientId, cli.flags.clientSecret);
    } catch (e) {
      exit(e);
    }
    break;
  case dailyConsumptionCommand:
    try {
      await new MeteringHandler(meteringFlags).daily();
    } catch (e) {
      exit(e);
    }
    break;
  case loadCurveCommand:
    try {
      await new MeteringHandler(meteringFlags).loadCurve();
    } catch (e) {
      exit(e);
    }
    break;
  case dailyProductionCommand:
    try {
      await new MeteringHandler(meteringFlags).dailyProduction();
    } catch (e) {
      exit(e);
    }
    break;
  case loadCurveProductionCommand:
    try {
      await new MeteringHandler(meteringFlags).loadCurveProduction();
    } catch (e) {
      exit(e);
    }
    break;
  default:
    cli.showHelp();
}