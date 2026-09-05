import path from "node:path";

const DEFAULT_SERVER_PORT = 8799;

/**
 * Resolve the opt-in state used by the disposable development desktop.
 *
 * This is intentionally inert for normal development and all packaged builds:
 * the launcher supplies both the profile and the fixture port, so an ordinary
 * `pnpm dev:desktop` keeps its established paths and port.
 */
export function resolveDevIsolation(env = process.env, { isPackaged = false, pathApi = path } = {}) {
  if (isPackaged || !env.OPENMAUSBOT_DEV_PROFILE) {
    return { enabled: false, profile: null, serverPort: DEFAULT_SERVER_PORT };
  }

  const profile = pathApi.resolve(env.OPENMAUSBOT_DEV_PROFILE);
  const parsedPort = Number(env.OMB_PORT);
  if (!Number.isInteger(parsedPort) || parsedPort < 1 || parsedPort > 65_535) {
    throw new Error("OPENMAUSBOT_DEV_PROFILE requires OMB_PORT to be a valid fixture port");
  }

  return {
    enabled: true,
    profile,
    sessionData: pathApi.join(profile, "session-data"),
    logs: pathApi.join(profile, "logs"),
    serverPort: parsedPort,
  };
}
