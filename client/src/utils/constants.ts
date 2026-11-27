export const API_PATH = import.meta.env.PROD ? "/api" : "http://localhost:8080/api";
export const GEN_ERROR_MESSAGE = "Something went wrong!";

export const WS_PATH = import.meta.env.PROD
  ? `${window.location.protocol === "https:" ? "wss" : "ws"}://${window.location.host}/ws`
  : "ws://localhost:8080/ws";
