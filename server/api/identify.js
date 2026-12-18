const allowedOrigin = () => process.env.FRONTEND_ORIGIN || "";

function corsHeaders(origin) {
  const allowed = allowedOrigin();
  return {
    "Access-Control-Allow-Origin": allowed && origin === allowed ? allowed : "null",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

export default {
  async fetch(request) {
    const origin = request.headers.get("origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== "POST") {
      return Response.json({ error: "Use POST for image identification." }, { status: 405, headers });
    }
    if (!process.env.PLANTNET_API_KEY) {
      return Response.json({ error: "The server is missing its Pl@ntNet API key." }, { status: 500, headers });
    }
    const allowed = allowedOrigin();
    if (allowed && origin !== allowed) {
      return Response.json({ error: "This website origin is not allowed." }, { status: 403, headers });
    }

    try {
      const incoming = await request.formData();
      const image = incoming.get("image");
      if (!(image instanceof File)) {
        return Response.json({ error: "Please attach one image." }, { status: 400, headers });
      }
      const validTypes = ["image/jpeg", "image/png", "image/webp"];
      if (!validTypes.includes(image.type)) {
        return Response.json({ error: "Use a JPG, PNG or WEBP image." }, { status: 415, headers });
      }
      if (image.size > 10 * 1024 * 1024) {
        return Response.json({ error: "Image must be 10 MB or smaller." }, { status: 413, headers });
      }

      const form = new FormData();
      // Pl@ntNet documents JPEG and PNG input. Convert WEBP in the browser before upload
      // or use JPEG/PNG files for this first version.
      if (image.type === "image/webp") {
        return Response.json({ error: "Pl@ntNet accepts JPEG or PNG. Please upload a JPG or PNG image." }, { status: 415, headers });
      }
      form.append("images", image, image.name || "flower.jpg");
      form.append("organs", "flower");

      const endpoint = new URL("https://my-api.plantnet.org/v2/identify/all");
      endpoint.searchParams.set("api-key", process.env.PLANTNET_API_KEY);

      const upstream = await fetch(endpoint, { method: "POST", body: form });
      const body = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const message = upstream.status === 401 || upstream.status === 403
          ? "Pl@ntNet rejected the API key. Check your Vercel environment variable."
          : upstream.status === 429
            ? "The Pl@ntNet request quota has been reached. Please try again later."
            : `Pl@ntNet returned an error (${upstream.status}).`;
        return Response.json({ error: message }, { status: upstream.status, headers });
      }
      return Response.json(body, { status: 200, headers });
    } catch (error) {
      return Response.json({ error: "Could not process this image. Please try again." }, { status: 500, headers });
    }
  }
};