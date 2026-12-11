import serverless from "serverless-http";
import { app } from "../../server";

const expressHandler = serverless(app);

export const handler = async (event: any, context: any) => {
  if (event && typeof event.path === "string") {
    if (event.path.startsWith("/.netlify/functions/api")) {
      const stripped = event.path.slice("/.netlify/functions/api".length) || "/";
      if (stripped.startsWith("/api") || stripped.startsWith("/.well-known")) {
        event.path = stripped;
      } else {
        event.path = `/api${stripped.startsWith("/") ? "" : "/"}${stripped}`;
      }
    } else if (!event.path.startsWith("/api") && !event.path.startsWith("/.well-known")) {
      event.path = `/api${event.path.startsWith("/") ? "" : "/"}${event.path}`;
    }
  }

  if (event && typeof event.rawUrl === "string") {
    event.rawUrl = event.rawUrl.replace("/.netlify/functions/api", "");
  }

  return expressHandler(event, context);
};
