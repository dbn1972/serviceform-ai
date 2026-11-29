export interface AuthzInput {
  tenant_id: string;
  actor_id: string;
  actor_type: string;
  action: 'FORM_ASSIST_CREATE' | 'FORM_ASSIST_INVOKE' | 'FORM_ASSIST_READ';
}

export interface AuthorizationPort {
  authorize(input: AuthzInput): Promise<boolean>;
}

/** Fail-closed default — host must inject a real OPA PEP. */
export class DenyAllAuthz implements AuthorizationPort {
  async authorize(_input: AuthzInput): Promise<boolean> {
    void _input;
    return false;
  }
}

export class SimulatedAllowAllAuthz implements AuthorizationPort {
  async authorize(_input: AuthzInput): Promise<boolean> {
    void _input;
    return true;
  }
}
