
export default {
  async fetch(request) {
    const path = new URL(request.url).pathname;

    // Route requests based on the URL path
    const routes = {
      "/entity.json": "https://example.com/gas/entity",
      "/sitemap.json": "https://example.com/gas/sitemap",
      "/reserve.json": "https://example.com/gas/reserve"
    };

    const targetUrl = routes[path];

    // Return 404 for undefined paths
    if (!targetUrl) {
      return new Response(
        JSON.stringify({ error: "Not Found" }),
        {
          status: 404,
          headers: {
            "Content-Type": "application/json; charset=utf-8"
          }
        }
      );
    }

    // Fetch data from the destination
    const res = await fetch(targetUrl, {
      redirect: "follow"
    });

    const body = await res.text();

    // Return the response as JSON
    return new Response(body, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store"
      }
    });
  }
};
