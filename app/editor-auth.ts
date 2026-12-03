import { env } from "cloudflare:workers";
import { getChatGPTUser } from "./chatgpt-auth";

export async function getEditorAccess() {
  const user = await getChatGPTUser();
  if (!user) return "anonymous";
  const editorId = env.TABLIA_EDITOR_USER_ID?.trim();
  return editorId && user.userId === editorId ? "editor" : "forbidden";
}

export async function rejectUnauthorizedEditor(request: Request) {
  const access = await getEditorAccess();
  if (access === "editor" && request.headers.get("sec-fetch-site") !== "cross-site") {
    return null;
  }
  const status = access === "anonymous" ? 401 : 403;
  const error = status === 401 ? "Inicia sesión para editar Tablia." : "Tu cuenta no tiene permiso para editar Tablia.";
  return Response.json({ error }, { status });
}
