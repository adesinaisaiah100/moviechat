import { getMissingEnvVars, validateServerEnv } from "@/lib/constants/env";
import { log } from "@/server/utils/logger";

export async function getHealthStatus(requestId: string): Promise<{
  ok: boolean;
  service: string;
  timestamp: string;
  missingEnvVars: string[];
}> {
  validateServerEnv(process.env);
  const missingEnvVars = getMissingEnvVars(process.env);

  log("info", {
    requestId,
    message: "Health check executed",
    metadata: {
      missingEnvVarCount: missingEnvVars.length,
    },
  });

  return {
    ok: true,
    service: "moviechat-api",
    timestamp: new Date().toISOString(),
    missingEnvVars,
  };
}
