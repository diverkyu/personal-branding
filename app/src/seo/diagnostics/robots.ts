// Wildcard matching without constructing an untrusted regular expression.
function matches(rule: string, path: string) {
  const anchored = rule.endsWith("$");
  const pattern = anchored ? rule.slice(0, -1) : `${rule}*`;
  let p = 0, s = 0, star = -1, retry = 0;
  while (s < path.length) {
    if (pattern[p] === "*") { star = p++; retry = s; }
    else if (pattern[p] === path[s]) { p++; s++; }
    else if (star >= 0) { p = star + 1; s = ++retry; }
    else return false;
  }
  while (pattern[p] === "*") p++;
  return p === pattern.length;
}

/** Generic crawler group only; engine-specific directives are recorded as a limitation. */
export function parseRobots(text: string) {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  const sitemaps: string[] = [];
  let group: typeof groups[number] | undefined;
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([\w-]+)\s*:\s*(.*?)\s*$/.exec(line.split("#")[0] ?? "");
    if (!match) continue;
    const key = match[1]!.toLowerCase(), value = match[2]!;
    if (key === "user-agent") {
      if (!group || group.rules.length) { group = { agents: [], rules: [] }; groups.push(group); }
      group.agents.push(value.toLowerCase());
    } else if (key === "sitemap") sitemaps.push(value);
    else if (group && (key === "allow" || key === "disallow")) group.rules.push({ allow: key === "allow", path: value });
  }
  const rules = groups.filter(g => g.agents.includes("*")).flatMap(g => g.rules);
  return { sitemaps, specificAgents: groups.some(g => g.agents.some(a => a !== "*")),
    allowed(path: string) {
      let best = -1, allowed = true;
      for (const rule of rules) {
        if (!rule.path) continue;
        if (!matches(rule.path, path)) continue;
        const length = rule.path.replace(/[*$]/g, "").length;
        if (length > best || (length === best && rule.allow)) { best = length; allowed = rule.allow; }
      }
      return allowed;
    },
  };
}
