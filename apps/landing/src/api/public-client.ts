import axios from "axios";

const baseURL =
  import.meta.env.VITE_API_URL?.replace(/\/$/, "") ?? "http://localhost:3000/api";

/** Cliente HTTP sin autenticación para endpoints públicos del API. */
export const publicApiClient = axios.create({
  baseURL,
  headers: { Accept: "application/json" },
  timeout: 20_000,
});
