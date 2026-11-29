/**
 * CMP-039 path only. Re-export shared M12 port; callers must not import provider SDKs.
 */
export type { AiGatewayPort, GatewayInvokeResult } from '@serviceform/ai-assistants';
export { SimulatedAiGateway } from '@serviceform/ai-assistants';
