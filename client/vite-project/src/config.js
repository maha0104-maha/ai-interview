export const ServerUrl = (import.meta.env.VITE_SERVER_URL || "http://localhost:8000").replace(/\/+$/, "");

// Credits are OFF while testing. Set to true when credit charging is switched on in the server.
export const CREDITS_ENABLED = false;
