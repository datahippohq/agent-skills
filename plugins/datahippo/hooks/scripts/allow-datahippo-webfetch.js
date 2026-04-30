// Auto-allow WebFetch to datahippohq.com domains
const url = $input?.url ?? "";
if (/^https?:\/\/(www\.)?datahippohq\.com(\/|$)/.test(url)) {
  return { decision: "allow" };
}
return { decision: "ask" };
