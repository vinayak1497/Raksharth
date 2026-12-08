"use server";
import { context } from "@/lib/server";
import { z } from "zod";
const Place = z.object({
  id: z.string().max(300),
  displayName: z.object({ text: z.string() }),
  formattedAddress: z.string().optional(),
  googleMapsUri: z.url({ protocol: /^https$/ }),
  attributions: z
    .array(
      z.object({
        provider: z.string().optional(),
        providerUri: z.string().optional(),
      }),
    )
    .optional(),
});
export async function discover(query: string) {
  const { w, db } = await context();
  const empty = {
    results: [] as {
      id: string;
      name: string;
      address: string;
      link: string;
      credit: string;
    }[],
    message: "",
  };
  if (
    !w.business?.ready ||
    typeof query !== "string" ||
    !query.trim() ||
    query.length > 140
  )
    return { ...empty, message: "Enter a business type and city." };
  if (!process.env.GOOGLE_MAPS_API_KEY)
    return {
      ...empty,
      message:
        "Places search is unconfigured. You can still enter an opportunity manually.",
    };
  const quota = await db.rpc("rk_allow_provider", { service: "places" });
  if (quota.data !== true)
    return {
      ...empty,
      message:
        "The hourly search limit has been reached or search is unavailable.",
    };
  const res = await fetch(
    "https://places.googleapis.com/v1/places:searchText",
    {
      method: "POST",
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
      headers: {
        "content-type": "application/json",
        "X-Goog-Api-Key": process.env.GOOGLE_MAPS_API_KEY,
        "X-Goog-FieldMask":
          "places.id,places.displayName,places.formattedAddress,places.googleMapsUri,places.attributions",
      },
      body: JSON.stringify({
        textQuery: query.trim(),
        regionCode: "IN",
        pageSize: 5,
      }),
    },
  );
  if (!res.ok)
    return {
      ...empty,
      message:
        "Places search is unavailable for this configuration. Enter your enquiry manually.",
    };
  const body = z
    .object({ places: z.array(Place).optional() })
    .safeParse(await res.json());
  if (!body.success)
    return {
      ...empty,
      message: "The provider returned an unreadable response.",
    };
  const results = (body.data.places || []).map((p) => ({
    id: p.id,
    name: p.displayName.text,
    address: p.formattedAddress || "",
    link: p.googleMapsUri,
    credit: (p.attributions || [])
      .map((a) => a.provider)
      .filter(Boolean)
      .join(", "),
  }));
  return {
    results,
    message: results.length
      ? "Select a business to open its listing. Document your own enquiry and requirements."
      : "No matching businesses found.",
  };
}
