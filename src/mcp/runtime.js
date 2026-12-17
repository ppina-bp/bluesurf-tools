import { loadRuntimeContext } from "../runtime-context.js";
import { createSessionClient } from "../session.js";
import { userHome } from "../paths.js";

export async function withSurfClient(
  { cwd, project_code: projectCode, projectCode: legacyProjectCode, home = userHome() },
  fn,
) {
  const ctx = await loadRuntimeContext({
    cwd,
    projectCode: projectCode ?? legacyProjectCode,
    home,
  });
  const client = await createSessionClient({
    origin: ctx.origin,
    headless: true,
    session: ctx.session,
  });
  try {
    return await fn(ctx, client);
  } finally {
    await client.close();
  }
}