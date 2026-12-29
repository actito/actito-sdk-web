import type { ActitoOptions } from 'actito-web/core';

export function getInboxApplicationOptions(): ActitoOptions {
  return {
    applicationKey: getEnvVariable('INBOX_APPLICATION_KEY'),
    applicationSecret: getEnvVariable('INBOX_APPLICATION_SECRET'),
    hosts: getHosts(),
  };
}

export function getUserInboxApplicationOptions(): ActitoOptions {
  return {
    applicationKey: getEnvVariable('USER_INBOX_APPLICATION_KEY'),
    applicationSecret: getEnvVariable('USER_INBOX_APPLICATION_SECRET'),
    hosts: getHosts(),
  };
}

function getHosts() {
  return { cloudApi: getEnvVariable('CLOUD_API_HOST'), restApi: getEnvVariable('REST_API_HOST') };
}

function getEnvVariable(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing '${name}' in e2e/.env. See DEVELOPMENT.md.`);
  return value;
}
