import { NextRequest } from "next/server";

import { getHealthStatus } from "@/server/services/health-service";
import { okJson } from "@/server/utils/http";
import { createRequestId } from "@/server/utils/request";

export async function GET(_request: NextRequest) {
  const requestId = createRequestId();
  const health = await getHealthStatus(requestId);
  return okJson({ ...health, requestId });
}
