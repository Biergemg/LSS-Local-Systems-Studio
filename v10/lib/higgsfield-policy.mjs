// V10: regla de consentimiento explícito para Higgsfield. Agnostic to host agent.
// Agent Skills are instructions, not an OS/network permission boundary: callers must run the gate.
// No subscription, paid generation, deployment, billing or third-party requests are performed here.
export const HIGGSFIELD_QUESTION = '¿Quieres que use Higgsfield para esta tarea (puede requerir suscripción o créditos), o lo dejamos y continúo con la arquitectura gold standard de V10?';
export const HIGGSFIELD_FALLBACK = 'Continuar con la arquitectura gold standard V10: dirección de arte, skills de especialistas, CSS/GSAP/Three.js cuando estén justificados, activos con licencia y QA real. No invocar Higgsfield.';

export function evaluateHiggsfieldPermission({ taskId, decision, estimatedUsd, subscription = false } = {}) {
  const blocked = (reason) => ({ status: 'BLOCKED', authorized: false, reason, question: HIGGSFIELD_QUESTION, fallback: HIGGSFIELD_FALLBACK });
  if (!taskId || typeof taskId !== 'string' || taskId.length > 120) return blocked('TASK_ID_REQUIRED');
  if (!decision) return blocked('EXPLICIT_USER_CHOICE_REQUIRED');
  if (decision.choice === 'continue_gold_standard' && decision.taskId === taskId)
    return { status: 'FALLBACK', authorized: false, reason: 'USER_CHOSE_GOLD_STANDARD', fallback: HIGGSFIELD_FALLBACK };
  if (decision.choice !== 'use_higgsfield') return blocked('USER_DID_NOT_OPT_IN');
  if (decision.taskId !== taskId) return blocked('PERMISSION_SCOPE_MISMATCH');
  if (decision.source !== 'direct-user-message' || decision.explicitApproval !== true ||
      typeof decision.userQuote !== 'string' || decision.userQuote.trim().length < 4)
    return blocked('DIRECT_USER_APPROVAL_NOT_EVIDENCED');
  const approvedAt = Date.parse(decision.authorizedAt);
  if (typeof decision.authorizedAt !== 'string' || !Number.isFinite(approvedAt))
    return blocked('APPROVAL_TIMESTAMP_INVALID');
  if (approvedAt > Date.now() + 5 * 60_000 || Date.now() - approvedAt > 72 * 60 * 60_000)
    return blocked('EXPLICIT_CONSENT_EXPIRED');
  if (!Number.isFinite(estimatedUsd) || estimatedUsd < 0 ||
      !Number.isFinite(decision.maxUsd) || decision.maxUsd < 0)
    return blocked('COST_DISCLOSURE_REQUIRED');
  if (decision.priceChecked !== true || decision.maxUsd < estimatedUsd)
    return blocked('BUDGET_NOT_APPROVED');
  if (subscription && (decision.subscriptionApproved !== true || typeof decision.subscriptionUserQuote !== 'string' || decision.subscriptionUserQuote.trim().length < 8))
    return blocked('SUBSCRIPTION_NOT_APPROVED');
  return {
    status: 'ALLOWED_FOR_THIS_TASK_ONLY', authorized: true, taskId, maxUsd: decision.maxUsd,
    subscriptionApproved: subscription && decision.subscriptionApproved === true,
    limitation: 'Registro declarativo: el agente no puede verificar la autoría del mensaje por sí solo; comprobar la conversación.'
  };
}
