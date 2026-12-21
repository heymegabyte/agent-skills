function twilioAuthorization(credentials: string | { keySid?: string; keySecret?: string; accessToken?: string }): string {
  const { keySid, keySecret, accessToken } = typeof credentials === 'string' ? { accessToken: credentials } : credentials;
  if (keySid !== undefined || keySecret !== undefined) {
    if (!keySid || !/^SK[0-9a-fA-F]{32}$/.test(keySid) || !keySecret || !/^[!-~]+$/.test(keySecret)) {
      throw new TypeError('Twilio requires a complete API key SID and secret.');
    }
    return 'Basic ' + btoa(keySid + ':' + keySecret);
  }
  if (!accessToken || !/^[!-~]+$/.test(accessToken)) throw new TypeError('Twilio requires an OAuth access token or API key pair.');
  return 'Bearer ' + accessToken;
}
