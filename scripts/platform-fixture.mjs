import {request as httpRequest} from "node:http";

export function platformRequest(base, operatorToken, path, fields, json = false) {
  const body = fields ? (json ? JSON.stringify(fields) : new URLSearchParams(fields).toString()) : undefined;
  const host = process.env.PLATFORM_ADMIN_HOST || "platform.localhost:3000";
  return new Promise((resolve, reject) => {
    const request = httpRequest(base + path, {
      method: fields ? "POST" : "GET",
      headers: {
        host,
        origin: "http://" + host,
        cookie: "bos_platform=" + operatorToken,
        ...(body ? {
          "content-type": json ? "application/json" : "application/x-www-form-urlencoded",
          "content-length": Buffer.byteLength(body),
        } : {}),
      },
    }, (response) => {
      let text = "";
      response.setEncoding("utf8");
      response.on("data", (chunk) => { text += chunk; });
      response.on("end", () => {
        try {
          resolve({ status: response.statusCode, data: response.headers["content-type"]?.includes("application/json") ? JSON.parse(text) : null });
        } catch (error) { reject(error); }
      });
    });
    request.setTimeout(10_000, () => request.destroy(new Error("Platform access check timed out")));
    request.on("error", reject);
    request.end(body);
  });
}

export async function provisionFixtureWorkspace(db, base, request, {name, slug, email, password, adminName}) {
  return request("auth",{action:"signup",companyName:name,slug,email,password,fullName:adminName},201);
}

