import { createAuthClient } from "better-auth/react";

import { clientEnv } from "./client-env.js";

export const authClient = createAuthClient({
  ...(clientEnv.apiUrl ? { baseURL: clientEnv.apiUrl } : {}),
});
