// Spec 04 task 4.3: the SAM template holds the least-privilege role and the cost guards (04:6.3 to 6.5, 04:7.1 to 7.5).
import { readFileSync } from 'node:fs';
import { DEFAULT_MODEL_ID } from '@what-haunts/records';
import { describe, expect, it } from 'vitest';

const raw = readFileSync(new URL('../../../infra/template.json', import.meta.url), 'utf8');
const t = JSON.parse(raw) as { Transform?: string; Parameters: Record<string, { Default?: unknown }>; Conditions: Record<string, unknown>; Resources: Record<string, { Type: string; Condition?: string; Properties: Record<string, any> }> };

function byType(type: string) {
  return Object.values(t.Resources).filter((r) => r.Type === type);
}

const fn = byType('AWS::Serverless::Function');
const role = byType('AWS::IAM::Role');
const statements = (): Array<{ Effect: string; Action: string | string[]; Resource: unknown; Condition?: unknown }> =>
  role.flatMap((r) => (r.Properties.Policies ?? []).flatMap((p: { PolicyDocument: { Statement: unknown[] } }) => p.PolicyDocument.Statement as never[]));

describe('infra/template.json', () => {
  it('04:6.3 is a SAM template with one function and one role', () => {
    expect(t.Transform).toBe('AWS::Serverless-2016-10-31');
    expect(fn).toHaveLength(1);
    expect(role).toHaveLength(1);
    expect(fn[0]!.Properties.Handler).toBe('index.handler');
    expect(fn[0]!.Properties.CodeUri).toBe('../packages/lambda/dist');
  });

  it('04:6.4 the role allows only bedrock:InvokeModel on the one model, and writing its own logs', () => {
    expect(role[0]!.Properties.ManagedPolicyArns).toBeUndefined();
    const actions = statements().flatMap((s) => (Array.isArray(s.Action) ? s.Action : [s.Action]));
    expect([...new Set(actions)].sort()).toEqual(['bedrock:InvokeModel', 'logs:CreateLogStream', 'logs:PutLogEvents']);
    for (const s of statements()) expect(s.Effect).toBe('Allow');
    const bedrock = JSON.stringify(statements().filter((s) => JSON.stringify(s.Action).includes('bedrock:')));
    expect(bedrock).not.toContain('"*"');
    expect(bedrock).toContain('inference-profile/${ModelProfileId}');
    expect(bedrock).toContain('foundation-model/${FoundationModelId}');
    expect(t.Parameters.ModelProfileId!.Default).toBe(DEFAULT_MODEL_ID);
    expect(t.Parameters.FoundationModelId!.Default).toBe('anthropic.claude-haiku-5-5');
    const logs = JSON.stringify(statements().filter((s) => JSON.stringify(s.Action).includes('logs:')));
    expect(logs).toContain('LogGroup');
    expect(logs).not.toContain('"*"');
    expect(JSON.stringify(role[0]!.Properties.AssumeRolePolicyDocument)).toContain('lambda.amazonaws.com');
  });

  it('04:6.5 the log group keeps its lines for 1 day, and the function writes to it', () => {
    const lg = byType('AWS::Logs::LogGroup');
    expect(lg).toHaveLength(1);
    expect(lg[0]!.Properties.RetentionInDays).toBe(1);
    expect(fn[0]!.Properties.LoggingConfig.LogGroup).toEqual({ Ref: 'LogGroup' });
  });

  it('05:3.5 the platform start, end and report lines are dropped: JSON logs, system level WARN, app level INFO', () => {
    expect(fn[0]!.Properties.LoggingConfig).toEqual({ LogGroup: { Ref: 'LogGroup' }, LogFormat: 'JSON', SystemLogLevel: 'WARN', ApplicationLogLevel: 'INFO' });
  });

  it('05:3.6 the model parameters cannot widen the role: no wildcard fits their pattern', () => {
    for (const name of ['ModelProfileId', 'FoundationModelId']) {
      const p = t.Parameters[name] as { Default?: string; AllowedPattern?: string };
      expect(p.AllowedPattern).toBe('^[a-z0-9][a-z0-9.:-]*$');
      const re = new RegExp(p.AllowedPattern!);
      expect(re.test(String(p.Default))).toBe(true);
      for (const bad of ['*', 'us.anthropic.*', 'anthropic.claude-haiku-5-5/*', '']) expect(re.test(bad)).toBe(false);
    }
  });

  it('04:7.1 and 04:7.2 reserved concurrency 2 and a 15 second timeout', () => {
    expect(fn[0]!.Properties.ReservedConcurrentExecutions).toBe(2);
    expect(fn[0]!.Properties.Timeout).toBe(15);
  });

  it('04:7.4 the function URL allows CORS from https://usv240.github.io only, for POST', () => {
    const url = fn[0]!.Properties.FunctionUrlConfig;
    expect(url.AuthType).toBe('NONE');
    expect(url.Cors.AllowOrigins).toEqual(['https://usv240.github.io']);
    expect(url.Cors.AllowMethods).toEqual(['POST']);
    expect(url.Cors.AllowHeaders).toEqual(['content-type']);
    expect(url.Cors.AllowCredentials).toBe(false);
  });

  it('04:7.5 a 10 US dollar monthly budget, made only when an alert address is given, with no address in the file', () => {
    const b = byType('AWS::Budgets::Budget');
    expect(b).toHaveLength(1);
    expect(b[0]!.Condition).toBe('HasAlertEmail');
    expect(b[0]!.Properties.Budget.BudgetLimit).toEqual({ Amount: 10, Unit: 'USD' });
    expect(b[0]!.Properties.Budget.TimeUnit).toBe('MONTHLY');
    expect(b[0]!.Properties.Budget.BudgetType).toBe('COST');
    expect(t.Parameters.AlertEmail!.Default).toBe('');
    expect(raw).not.toMatch(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  });
});
