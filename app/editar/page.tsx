import ComparisonView from "@/components/comparison-view";
import { chatGPTSignInPath, chatGPTSignOutPath } from "../chatgpt-auth";
import { getEditorAccess } from "../editor-auth";

export const dynamic = "force-dynamic";

export default async function EditorPage() {
  const access = await getEditorAccess();
  if (access === "editor") {
    return <ComparisonView editing signOutUrl={chatGPTSignOutPath()} />;
  }

  const anonymous = access === "anonymous";
  return (
    <main className="table-view">
      <h1>{anonymous ? "Editar Tablia" : "Acceso de edición restringido"}</h1>
      <div className="view-links">
        {anonymous ? (
          <a className="primary" href={chatGPTSignInPath("/editar")} target="_top">Iniciar sesión con ChatGPT</a>
        ) : (
          <a className="outline" href={chatGPTSignOutPath()} target="_top">Cerrar sesión</a>
        )}
        <a className="outline" href="/">Volver a la tabla</a>
      </div>
    </main>
  );
}
