/** Browse the wraps a gift box can ship in. */

import type { HttpClient } from "../http-client.js";
import type { ApiRecord, BoxWrapCatalog } from "../models.js";
import { parseBoxWrap } from "../models.js";

export class BoxWrapsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get the box wraps available to your account, for all your gift boxes or
   * only for `bundleId`.
   *
   * `defaults` maps each gift box ID to the wrap used when an order passes
   * `bundleId` without `boxWrapId`. Returns no wraps if your account is not
   * allowed to purchase gift boxes.
   */
  async list(options: { bundleId?: number } = {}): Promise<BoxWrapCatalog> {
    const params = options.bundleId != null ? { bundle_id: options.bundleId } : undefined;
    const data = (await this.http.get("box-wraps", params)) as ApiRecord;
    const defaults: Record<number, number> = {};
    for (const [bundleId, wrapId] of Object.entries((data.defaults ?? {}) as ApiRecord)) {
      defaults[Number(bundleId)] = Number(wrapId);
    }
    return { wraps: ((data.wraps ?? []) as ApiRecord[]).map(parseBoxWrap), defaults };
  }
}
