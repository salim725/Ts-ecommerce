import dotenv from "dotenv";
dotenv.config();
interface CorsClient {
  origin: string;
  methods?: string[];
  allowedHeaders?: string[];
}
const clients: CorsClient[] = JSON.parse(process.env.CORS_CLIENTS || "[]");

export const corsOptions = {
  origin: function (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) {
    // allow Postman / mobile (no origin)
    if (!origin) return callback(null, true);

    const client = clients.find((c) => c.origin === origin);

    if (client) {
      callback(null, true);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  methods: function (
    req: { headers: { origin?: string } },
    callback: (err: Error | null, methods?: string[]) => void,
  ) {
    const client = clients.find((c) => c.origin === req.headers.origin);
    callback(null, client?.methods || ["GET"]);
  },
  allowedHeaders: function (
    req: { headers: { origin?: string } },
    callback: (err: Error | null, headers?: string[]) => void,
  ) {
    const client = clients.find((c) => c.origin === req.headers.origin);
    callback(null, client?.allowedHeaders || ["Content-Type"]);
  },
  credentials: true,
  maxAge: 86400,
};
