# AWS MCP server: read-only check of the deployed stack

Date: 2026-12-03. Engine: v3. Run status: success, end_turn.

Written by scripts/run-record.ts from the run's own `--output-format stream-json` events. Account ids, email addresses, home folder names, keys and IP addresses are removed. Long tool outputs are cut at 2,500 characters.

## Command

```
kiro-cli chat --no-interactive --trust-all-tools --trust-workspace --model claude-sonnet-5.5 --output-format stream-json PROMPT
```

## Prompt

Use the aws-mcp MCP server's run_script tool (not the shell) for one read-only check of the deployed stack "what-haunts-this-house" in us-east-1. In one script, read: the Lambda function "what-haunts-this-house-routes" (reserved concurrency from GetFunctionConcurrency, and from GetFunctionConfiguration only MemorySize, Timeout, Runtime, Architectures and LoggingConfig), the function URL config (AuthType and Cors), the log group "/aws/lambda/what-haunts-this-house-routes" (retentionInDays only), and whether a budget named "what-haunts-this-house-10usd" exists with its limit amount (DescribeBudget only; do not call any notification or subscriber API, and do not print any email address or account id). Then report each value in a short plain table, and say whether each matches: reserved concurrency 2, timeout 15, memory 512, retention 1 day, LogFormat JSON with SystemLogLevel WARN, CORS origin https://usv240.github.io only, budget 10 USD. Make no change to any resource.

## Tool calls (2)

### 1. Tool Load

Status: completed

Input:

```json
{
  "id": "tool::aws-mcp::aws___run_script"
}
```

Output: the tool schema, not shown.

### 2. @aws-mcp/aws___run_script

Status: completed

Input:

```json
{
  "code": "R='us-east-1'\nFN='what-haunts-this-house-routes'\nasync def c(svc, op, **p):\n    try:\n        return await call_boto3(service_name=svc, operation_name=op, region_name=R, params=p)\n    except Exception as e:\n        return {'_error': type(e).__name__ + ': ' + str(e)[:200]}\n\nconc, conf, url, logs, ident = await asyncio.gather(\n    c('lambda','GetFunctionConcurrency',FunctionName=FN),\n    c('lambda','GetFunctionConfiguration',FunctionName=FN),\n    c('lambda','GetFunctionUrlConfig',FunctionName=FN),\n    c('logs','DescribeLogGroups',logGroupNamePrefix='/aws/lambda/'+FN),\n    c('sts','GetCallerIdentity'),\n)\nacct = ident.get('Account')\nbud = await c('budgets','DescribeBudget',AccountId=acct,BudgetName='what-haunts-this-house-10usd') if acct else {'_error':'no account'}\n\nlg = [g for g in logs.get('logGroups', []) if g.get('logGroupName')=='/aws/lambda/'+FN]\nb = bud.get('Budget', {})\nresult = {\n  'concurrency': {'ReservedConcurrentExecutions': conc.get('ReservedConcurrentExecutions'), 'error': conc.get('_error')},\n  'config': {k: conf.get(k) for k in ['MemorySize','Timeout','Runtime','Architectures','LoggingConfig']} | {'error': conf.get('_error')},\n  'url': {'AuthType': url.get('AuthType'), 'Cors': url.get('Cors'), 'error': url.get('_error')},\n  'logGroup': {'found': bool(lg), 'retentionInDays': lg[0].get('retentionInDays') if lg else None, 'error': logs.get('_error')},\n  'budget': {'found': bool(b), 'BudgetName': b.get('BudgetName'), 'BudgetLimit': b.get('BudgetLimit'), 'TimeUnit': b.get('TimeUnit'), 'BudgetType': b.get('BudgetType'), 'error': bud.get('_error')},\n}\nresult"
}
```

Output:

```
{"status": "success", "stdout": "", "stderr": null, "return_value": {"concurrency": {"ReservedConcurrentExecutions": 2, "error": null}, "config": {"MemorySize": 512, "Timeout": 15, "Runtime": "nodejs24.x", "Architectures": ["arm64"], "LoggingConfig": {"LogFormat": "JSON", "ApplicationLogLevel": "INFO", "SystemLogLevel": "WARN", "LogGroup": "/aws/lambda/what-haunts-this-house-routes"}, "error": null}, "url": {"AuthType": "NONE", "Cors": {"AllowCredentials": false, "AllowHeaders": ["content-type"], "AllowMethods": ["POST"], "AllowOrigins": ["https://usv240.github.io"], "MaxAge": 600}, "error": null}, "logGroup": {"found": true, "retentionInDays": 1, "error": null}, "budget": {"found": true, "BudgetName": "what-haunts-this-house-10usd", "BudgetLimit": {"Amount": "10.0", "Unit": "USD"}, "TimeUnit": "MONTHLY", "BudgetType": "COST", "error": null}}, "warning": null, "api_calls": [{"service": "lambda", "operation": "GetFunctionConcurrency", "status": "success"}, {"service": "lambda", "operation": "GetFunctionConfiguration", "status": "success", "n_items": {"Architectures": 1}}, {"service": "lambda", "operation": "GetFunctionUrlConfig", "status": "success"}, {"service": "logs", "operation": "DescribeLogGroups", "status": "success", "n_items": {"logGroups": 1}}, {"service": "sts", "operation": "GetCallerIdentity", "status": "success"}, {"service": "budgets", "operation": "DescribeBudget", "status": "success"}]}
```

## Final answer

All values match what you expected. I made one read-only script run in us-east-1 and changed nothing. The script also called STS GetCallerIdentity, only to supply the account id that DescribeBudget needs. That id was not printed.

| Setting | Value found | Expected | Match |
|---|---|---|---|
| Reserved concurrency | 2 | 2 | Yes |
| Timeout | 15 seconds | 15 | Yes |
| Memory | 512 MB | 512 | Yes |
| Log group retention | 1 day | 1 day | Yes |
| LogFormat | JSON | JSON | Yes |
| SystemLogLevel | WARN | WARN | Yes |
| CORS allowed origins | `https://usv240.github.io` only | that origin only | Yes |
| Budget `what-haunts-this-house-10usd` | exists, 10.0 USD, monthly, cost type | 10 USD | Yes |

Other values returned:
- **Runtime and architecture:** nodejs24.x on arm64.
- **ApplicationLogLevel:** INFO.
- **Function URL:** AuthType is NONE. CORS allows only POST and the `content-type` header, with no credentials and a max age of 600 seconds.
