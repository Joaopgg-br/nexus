export const passwordRecoveryPath = 'redefinir-senha';

interface RecoveryTokens {
  access_token: string;
  refresh_token: string;
}

let recoveryTokens: RecoveryTokens | undefined;

export function capturePasswordRecovery(location: Location, history: History): void {
  const params = new URLSearchParams(location.hash.slice(1));
  if (params.get('type') !== 'recovery') { return; }

  const accessToken = params.get('access_token');
  const refreshToken = params.get('refresh_token');
  if (accessToken && refreshToken && !params.has('error') && !params.has('error_code')) {
    recoveryTokens = { access_token: accessToken, refresh_token: refreshToken };
  }

  // Consume the redirect before the regular auth client can turn it into a login.
  history.replaceState(history.state, '', `/${passwordRecoveryPath}`);
}

export function takeRecoveryTokens(): RecoveryTokens | undefined {
  const tokens = recoveryTokens;
  recoveryTokens = undefined;
  return tokens;
}
