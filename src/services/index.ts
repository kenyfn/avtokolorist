import type { Backend } from "./backend";
import { localBackend } from "./localBackend";

/**
 * Единая точка доступа к данным. Чтобы подключить сервер, создайте httpBackend,
 * реализующий интерфейс Backend (fetch к вашему API), и замените строку ниже.
 */
export const api: Backend = localBackend;

export { AppError, errorMessage } from "./errors";
export { DEMO_CREDENTIALS, DEMO_WORKSPACE_ID } from "./localBackend";
