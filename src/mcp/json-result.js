export function jsonToolResult(data) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function surfToolError(error) {
  const status = error?.status;
  const message = error?.message ?? String(error);
  const sessionExpired =
    status === 401 || /session expired/i.test(message);

  const payload = sessionExpired
    ? {
        error: "session_expired",
        message,
        action: "bluesurf login",
      }
    : { error: "surf_error", message };

  return {
    isError: true,
    content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  };
}