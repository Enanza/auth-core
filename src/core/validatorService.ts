import http from "http";

export async function validate(
    data: Record<string, any>,
    schema: Record<string, string>
): Promise<any[]> {

    console.log("🟦 [ValidatorClient] validate() called");
    console.log("📦 Data:", data);
    console.log("📜 Schema:", schema);

    return new Promise((resolve) => {
        const body = JSON.stringify({ data, schema });

        console.log("➡️  Sending request to validator service:", body);

        const req = http.request(
            {
                hostname: process.env.VALIDATOR_HOST || "localhost",
                port: Number(process.env.VALIDATOR_PORT) || 4600,
                path: "/validate",
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Content-Length": Buffer.byteLength(body),
                },
            },
            (res) => {
                console.log("🟩 Validator service responded with status:", res.statusCode);

                let chunks = "";

                res.on("data", (c) => {
                    chunks += c;
                    console.log("📥 Received chunk:", c.toString());
                });

                res.on("end", () => {
                    console.log("📨 Full response:", chunks);

                    try {
                        const parsed = JSON.parse(chunks);

                        console.log("✔ Parsed response:", parsed);

                        // Se vier no formato { valid, errors }
                        if (parsed && parsed.errors) {
                            console.log("🔍 Extracted errors:", parsed.errors);
                            return resolve(parsed.errors);
                        }

                        // Se vier array
                        if (Array.isArray(parsed)) {
                            console.log("🔍 Response already errors array");
                            return resolve(parsed);
                        }

                        console.log("🔹 No errors detected");
                        return resolve([]);
                    } catch (e) {
                        console.error("❌ Failed to parse validator response:", e);
                        return resolve([{ message: "Invalid response from validator" }]);
                    }
                });
            }
        );

        req.on("error", (err) => {
            console.error("🚨 Validator service unreachable:", err.message);
            console.warn("⚠️  Returning fallback offline error response");
            return resolve([{ message: "Validator offline" }]);
        });

        req.write(body);
        req.end();
    });
}