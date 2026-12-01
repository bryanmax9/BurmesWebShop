exports.handler = async (event) => {
  try {
    if (event.httpMethod === "OPTIONS") {
      return {
        statusCode: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
        },
        body: "",
      };
    }

    if (event.httpMethod !== "POST") {
      return { statusCode: 405, body: "Method Not Allowed" };
    }

    const scriptUrl = process.env.DRIVE_SCRIPT_URL;
    const bucketKey = process.env.DRIVE_BUCKET_KEY;
    const folderId = process.env.DRIVE_FOLDER_ID;

    if (!scriptUrl || !bucketKey || !folderId) {
      return {
        statusCode: 500,
        body: JSON.stringify({
          success: false,
          error: "Missing Netlify env vars: DRIVE_SCRIPT_URL / DRIVE_BUCKET_KEY / DRIVE_FOLDER_ID",
        }),
      };
    }

    const body = JSON.parse(event.body || "{}");
    const action = body.action === "chunk-init" || body.action === "chunk" ? body.action : "upload";

    // Plain upload and chunk pieces carry file data; chunk-init only describes the file.
    if (action !== "chunk-init" && !body.base64) {
      return { statusCode: 400, body: JSON.stringify({ success: false, error: "Missing base64" }) };
    }

    // Only forward known fields, plus the secrets that live in Netlify env vars.
    const payload = {
      action,
      key: bucketKey,
      folderId,
      fileName: body.fileName || `product-${Date.now()}.jpg`,
      mimeType: body.mimeType || "application/octet-stream",
    };
    if (action === "upload") payload.base64 = body.base64;
    if (action === "chunk-init") payload.totalSize = Number(body.totalSize) || 0;
    if (action === "chunk") {
      payload.uploadId = String(body.uploadId || "");
      payload.start = Number(body.start);
      payload.end = Number(body.end);
      payload.totalSize = Number(body.totalSize);
      payload.base64 = body.base64;
    }

    const r = await fetch(scriptUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await r.json().catch(() => null);
    if (!r.ok || !json?.success) {
      return {
        statusCode: 502,
        body: JSON.stringify({ success: false, error: json?.error || `Drive script failed (${r.status})` }),
      };
    }

    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ success: true, fileId: json.fileId, imageUrl: json.imageUrl, uploadId: json.uploadId }),
    };
  } catch (e) {
    return {
      statusCode: 500,
      body: JSON.stringify({ success: false, error: e?.message || "Upload failed" }),
    };
  }
};

