import serverless from "serverless-http";
import { app } from "../../server";

const expressHandler = serverless(app);

export const handler = async (event: any, context: any) => {
  if (event && typeof event.path === "string") {
    if (event.path.startsWith("/.netlify/functions/api")) {
      const stripped = event.path.slice("/.netlify/functions/api".length) || "/";
      event.path = stripped.startsWith("/api")
        ? stripped
        : `/api${stripped.startsWith("/") ? "" : "/"}${stripped}`;
    } else if (!event.path.startsWith("/api")) {
      event.path = `/api${event.path.startsWith("/") ? "" : "/"}${event.path}`;
    }
  }

  if (event && typeof event.rawUrl === "string") {
    event.rawUrl = event.rawUrl.replace("/.netlify/functions/api", "/api");
  }

  return expressHandler(event, context);
};
