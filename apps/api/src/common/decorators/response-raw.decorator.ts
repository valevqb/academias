import { SetMetadata } from "@nestjs/common";

import { RESPONSE_RAW_KEY } from "../constants/metadata-keys";

/** No envolver la respuesta en `{ data }` (p. ej. health check). */
export const ResponseRaw = () => SetMetadata(RESPONSE_RAW_KEY, true);
