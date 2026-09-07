import path from "node:path";

/**
 * Pick the durable OpenMausBot data root for the desktop process and its
 * embedded server.
 *
 * A stable packaged build belongs to the signed-in OS account, not to an
 * inherited HOME/USERPROFILE supplied by a launcher. Development keeps the
 * inherited home on purpose: the disposable DEV launcher uses that boundary
 * to start with an empty fleet. OMB_DATA_DIR remains the explicit escape hatch
 * for packaged smoke tests and other deliberately isolated fixtures.
 */
export function resolveDesktopDataRoot({
  env = process.env,
  isPackaged = false,
  runtimeHome,
  accountHome,
  pathApi = path,
} = {}) {
  const explicit = typeof env.OMB_DATA_DIR === "string" ? env.OMB_DATA_DIR.trim() : "";
  if (explicit) return pathApi.resolve(explicit);

  const selectedHome = isPackaged ? accountHome : runtimeHome;
  if (typeof selectedHome !== "string" || !selectedHome.trim()) {
    throw new Error(isPackaged
      ? "The OS account home is unavailable; refusing to start with a temporary stable data root"
      : "The development home is unavailable");
  }
  return pathApi.join(selectedHome, ".openmausbot");
}
