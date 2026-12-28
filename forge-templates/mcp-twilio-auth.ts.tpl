function twilioAuthorization(credentials: string | { keySid?: string; keySecret?: string; accessToken?: string }): string {
  const { keySid, keySecret, accessToken } = typeof credentials === 'string' ? { accessToken: credentials } : credentials;
  if (keySid !== undefined || keySecret !== undefined) {
    if (typeof keySid !== 'string' || !/^SK[0-9a-fA-F]{32}$/.test(keySid) ||
        typeof keySecret !== 'string' || !/^[!-~]+$/.test(keySecret)) {
      throw new TypeError('Twilio requires a complete API key SID and secret.');
    }
    return 'Basic ' + btoa(keySid + ':' + keySecret);
  }
  // RFC 6750 section 2.1 permits padding only at the end of a Bearer credential.
  if (typeof accessToken !== 'string' || !/^[A-Za-z0-9._~+\/-]+=*$/.test(accessToken)) throw new TypeError('Twilio requires an OAuth access token or API key pair.');
  return 'Bearer ' + accessToken;
}
