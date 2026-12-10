import {
  createRemoteJWKSet,
  decodeJwt,
  decodeProtectedHeader,
  jwtVerify,
  type JWTVerifyGetKey,
} from "jose";
import { ApiError } from "./validation";

export interface AuthEnv {
  FIREBASE_PROJECT_ID?: string;
  FIREBASE_API_KEY?: string;
  FIREBASE_AUTH_DOMAIN?: string;
  FIREBASE_APP_ID?: string;
  AUTH_EMULATOR?: string;
  LOCAL_DEV?: string;
}
const googleKeys = createRemoteJWKSet(
  new URL(
    "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com",
  ),
  { timeoutDuration: 8000 },
);

export function isLocalEmulator(request: Request, env: AuthEnv) {
  return (
    env.LOCAL_DEV === "1" &&
    env.AUTH_EMULATOR === "1" &&
    env.FIREBASE_PROJECT_ID === "demo-heckle" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(new URL(request.url).hostname)
  );
}
export function authConfig(request: Request, env: AuthEnv) {
  const configured = !!(
    env.FIREBASE_PROJECT_ID &&
    env.FIREBASE_API_KEY &&
    env.FIREBASE_AUTH_DOMAIN &&
    env.FIREBASE_APP_ID
  );
  return {
    configured,
    ...(configured
      ? {
          firebase: {
            projectId: env.FIREBASE_PROJECT_ID!,
            apiKey: env.FIREBASE_API_KEY!,
            authDomain: env.FIREBASE_AUTH_DOMAIN!,
            appId: env.FIREBASE_APP_ID!,
          },
        }
      : {}),
    emulator: isLocalEmulator(request, env),
  };
}

/** The optional resolver is for isolated signature tests; the HTTP handler always uses Google keys. */
export async function verifyFirebaseJwt(
  token: string,
  projectId: string,
  keys: JWTVerifyGetKey = googleKeys,
) {
  const { payload } = await jwtVerify(token, keys, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
    requiredClaims: ["sub", "iat", "exp", "auth_time"],
    clockTolerance: 5,
  });
  const now = Math.floor(Date.now() / 1000);
  if (
    typeof payload.sub !== "string" ||
    !payload.sub ||
    payload.sub.length > 128 ||
    typeof payload.iat !== "number" ||
    payload.iat > now + 5 ||
    typeof payload.auth_time !== "number" ||
    payload.auth_time > now + 5 ||
    typeof payload.firebase !== "object" ||
    payload.firebase === null ||
    !["password", "google.com"].includes(
      String((payload.firebase as Record<string, unknown>).sign_in_provider),
    )
  ) {
    throw new Error("Invalid account claims.");
  }
  return payload.sub;
}
export async function firebaseUid(
  request: Request,
  env: AuthEnv,
  token: string,
) {
  if (!env.FIREBASE_PROJECT_ID || token.length > 8192)
    throw new ApiError(401, "Please sign in again to continue.");
  try {
    if (isLocalEmulator(request, env)) {
      const claims = decodeJwt(token),
        header = decodeProtectedHeader(token);
      const now = Math.floor(Date.now() / 1000);
      if (
        header.alg !== "none" ||
        claims.aud !== "demo-heckle" ||
        claims.iss !== "https://securetoken.google.com/demo-heckle" ||
        !claims.sub ||
        claims.sub.length > 128 ||
        typeof claims.exp !== "number" ||
        claims.exp <= now ||
        typeof claims.iat !== "number" ||
        claims.iat > now + 5
      )
        throw new Error("Invalid emulator token.");
      return claims.sub;
    }
    return await verifyFirebaseJwt(token, env.FIREBASE_PROJECT_ID);
  } catch {
    throw new ApiError(
      401,
      "Your sign-in expired or could not be verified. Please sign in again.",
    );
  }
}
