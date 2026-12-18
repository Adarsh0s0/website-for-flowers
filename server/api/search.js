const allowedOrigin = () => process.env.FRONTEND_ORIGIN || "";
function corsHeaders(origin) {
  const allowed = allowedOrigin();
  return {
    "Access-Control-Allow-Origin": allowed && origin === allowed ? allowed : "null",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}
export default {
  async fetch(request) {
    const origin = request.headers.get("origin") || "";
    const headers = corsHeaders(origin);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (request.method !== "GET") return Response.json({error:"Use GET."},{status:405,headers});
    if (allowedOrigin() && origin !== allowedOrigin()) return Response.json({error:"This website origin is not allowed."},{status:403,headers});
    const query = new URL(request.url).searchParams.get("q")?.trim();
    if (!query || query.length < 2 || query.length > 80) return Response.json({error:"Enter a name between 2 and 80 characters."},{status:400,headers});
    try {
      const url = new URL("https://api.gbif.org/v1/species/suggest");
      url.searchParams.set("q", query);
      url.searchParams.set("rank", "SPECIES");
      url.searchParams.set("limit", "8");
      const upstream = await fetch(url, {headers:{"Accept":"application/json"}});
      if (!upstream.ok) return Response.json({error:"The taxonomy search service is unavailable."},{status:502,headers});
      const rows = await upstream.json();
      const results = rows.filter(x => x.kingdom === "Plantae").slice(0,8).map(x => ({
        scientificName:x.scientificName,
        canonicalName:x.canonicalName,
        rank:x.rank,
        family:x.family,
        status:x.status
      }));
      return Response.json({results},{headers});
    } catch {
      return Response.json({error:"Could not search plant names right now."},{status:500,headers});
    }
  }
};