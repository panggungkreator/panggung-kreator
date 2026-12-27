import { getInterestLabel, type PerformerCard } from "./public-profile";

function normalizeQuery(query: string) {
  return query.trim().replace(/\s+/g, " ");
}

export function filterPerformers(items: readonly PerformerCard[], query: string) {
  const text = normalizeQuery(query).toLocaleLowerCase("id-ID");
  if (!text) return items;

  const tokens = text.split(" ");
  return items.filter((item) => {
    const username = item.username.toLocaleLowerCase("id-ID");
    const fields = [
      item.displayName,
      username,
      item.city,
      item.occupation?.trim().toLowerCase() === "other" ? null : item.occupation,
      ...item.interests.map(getInterestLabel),
    ].join(" ").toLocaleLowerCase("id-ID");

    return tokens.every((token) =>
      token.startsWith("@") ? username.includes(token.slice(1)) : fields.includes(token)
    );
  });
}

export function readDirectoryQuery(params?: URLSearchParams | Record<string, string | string[] | undefined>) {
  const q = params instanceof URLSearchParams ? params.get("q") : params?.q;
  return normalizeQuery((Array.isArray(q) ? q[0] : q) ?? "");
}

function searchSuffix(query: string) {
  const q = normalizeQuery(query);
  return q ? "?" + new URLSearchParams({ q }) : "";
}

export function buildDirectoryHref(query: string) {
  return "/talent" + searchSuffix(query);
}

export function buildPerformerDetailHref(username: string, query: string) {
  return "/talent/" + encodeURIComponent(username) + searchSuffix(query);
}
